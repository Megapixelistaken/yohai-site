
/**
 * Yohai Is a Dev
 * Authentication System
 */

import { getSupabase } from './supabase-client.js';
import { showToast } from './notifications.js';

let currentUser = null;
let currentProfile = null;
let authInitialized = false;
let authListener = null;

export function getAuthState() {
  return {
    user: currentUser,
    profile: currentProfile,
    isLoggedIn: Boolean(currentUser),
    role: currentProfile?.role || 'user',
    isStaff: ['admin', 'owner'].includes(currentProfile?.role),
    isOwner: currentProfile?.role === 'owner'
  };
}

export function getCurrentUser() {
  return currentUser;
}

export function getCurrentProfile() {
  return currentProfile;
}

export function isStaff() {
  return ['admin', 'owner'].includes(currentProfile?.role);
}

export function isOwner() {
  return currentProfile?.role === 'owner';
}

export async function loadUserProfile(userId) {
  if (!userId) {
    currentProfile = null;
    return null;
  }

  const { data, error } = await getSupabase()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('Profile loading failed:', error);
    currentProfile = null;
    return null;
  }

  currentProfile = data;
  return currentProfile;
}

export async function signUp({ username, email, password }) {
  const cleanUsername = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanUsername.length < 3) {
    throw new Error('Username must contain at least 3 characters.');
  }

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }

  if (String(password || '').length < 8) {
    throw new Error('Password must contain at least 8 characters.');
  }

  const { data, error } = await getSupabase().auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        username: cleanUsername
      }
    }
  });

  if (error) throw error;

  if (data.user) {
    currentUser = data.user;
    await loadUserProfile(data.user.id);
  }

  return data;
}

export async function signIn({ email, password }) {
  const { data, error } = await getSupabase().auth.signInWithPassword({
    email: String(email || '').trim().toLowerCase(),
    password
  });

  if (error) throw error;

  currentUser = data.user;
  await loadUserProfile(data.user.id);

  return data;
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut();

  if (error) throw error;

  currentUser = null;
  currentProfile = null;

  showToast('You have signed out.', 'success');
}

export async function updateUsername(username) {
  if (!currentUser) {
    throw new Error('You must be logged in.');
  }

  const cleanUsername = String(username || '').trim();

  if (cleanUsername.length < 3) {
    throw new Error('Username must contain at least 3 characters.');
  }

  const { error } = await getSupabase()
    .from('profiles')
    .update({ username: cleanUsername })
    .eq('id', currentUser.id);

  if (error) throw error;

  await loadUserProfile(currentUser.id);
  return currentProfile;
}

export async function initializeAuth() {
  if (authInitialized) return getAuthState();

  const supabase = getSupabase();

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error('Session loading failed:', error);
  }

  currentUser = data?.session?.user || null;

  if (currentUser) {
    await loadUserProfile(currentUser.id);
  }

  authListener = supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;

    if (!currentUser) {
      currentProfile = null;
      return;
    }

    // Load profile outside the auth callback to avoid blocking auth events.
    queueMicrotask(() => {
      loadUserProfile(currentUser.id).catch((error) => {
        console.error('Profile refresh failed:', error);
      });
    });
  });

  authInitialized = true;
  return getAuthState();
}

export function cleanupAuthListener() {
  authListener?.data?.subscription?.unsubscribe();
  authListener = null;
  authInitialized = false;
}
