
// ==========================================================================
// YOHAl IS A DEV - AUTHENTICATION SYSTEM
// ==========================================================================

import { getSupabase, isSupabaseConfigured } from './supabase-client.js';
import { showToast } from './notifications.js';

const authState = {
  user: null,
  profile: null,
  role: 'guest',
  isBanned: false
};

const listeners = new Set();

export function onAuthStateChanged(callback) {
  listeners.add(callback);
  callback({ ...authState });
  return () => listeners.delete(callback);
}

function notifyAuthListeners() {
  const snapshot = { ...authState };
  listeners.forEach(cb => {
    try { cb(snapshot); }
    catch (err) { console.error('Auth listener error:', err); }
  });
}

export function getAuthState() {
  return { ...authState };
}

export function isStaff() {
  return !authState.isBanned &&
    ['admin', 'owner'].includes(authState.role);
}

export function isOwner() {
  return !authState.isBanned && authState.role === 'owner';
}

// ==========================================================================
// INITIALIZATION
// ==========================================================================

export async function initAuth() {
  bindAuthEvents();

  const supabase = getSupabase();

  if (!supabase || !isSupabaseConfigured()) {
    clearUserState();
    return;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    if (data?.session?.user) {
      await loadUserProfile(data.session.user);
    } else {
      clearUserState();
    }
  } catch (err) {
    console.error('Auth initialization error:', err);
    clearUserState();
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      loadUserProfile(session.user).catch(console.error);
    } else {
      clearUserState();
    }
  });
}

// ==========================================================================
// PROFILE
// ==========================================================================

async function loadUserProfile(user) {
  const supabase = getSupabase();
  if (!supabase) return clearUserState();

  authState.user = user;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, role, is_banned, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) throw error;

    let profile = data;

    if (!profile) {
      const username =
        user.user_metadata?.username ||
        user.email?.split('@')[0] ||
        'developer';

      const { data: inserted, error: insertError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          username
        }, { onConflict: 'id' })
        .select('id, username, role, is_banned, created_at')
        .single();

      if (insertError) throw insertError;
      profile = inserted;
    }

    authState.profile = profile;
    authState.role = profile.role || 'user';
    authState.isBanned = Boolean(profile.is_banned);

  } catch (err) {
    console.error('Profile loading error:', err.message);

    authState.profile = {
      id: user.id,
      username: user.user_metadata?.username ||
        user.email?.split('@')[0] || 'Developer',
      role: 'user',
      is_banned: false,
      created_at: user.created_at
    };

    authState.role = 'user';
    authState.isBanned = false;
  }

  updateAuthUI();
  notifyAuthListeners();
}

function clearUserState() {
  authState.user = null;
  authState.profile = null;
  authState.role = 'guest';
  authState.isBanned = false;
  updateAuthUI();
  notifyAuthListeners();
}

// ==========================================================================
// UI
// ==========================================================================

export function updateAuthUI() {
  const $ = id => document.getElementById(id);

  const guest = $('auth-guest-actions');
  const user = $('auth-user-actions');
  const admin = $('nav-admin-btn');
  const banned = $('banned-screen');

  const loggedIn = Boolean(authState.user && authState.profile);

  if (authState.user && authState.isBanned) {
    banned?.classList.remove('hidden');
  } else {
    banned?.classList.add('hidden');
  }

  guest?.classList.toggle('hidden', loggedIn);
  user?.classList.toggle('hidden', !loggedIn);
  admin?.classList.toggle('hidden', !isStaff());

  if (loggedIn) {
    const username = $('navbar-username');
    const badge = $('navbar-role-badge');

    if (username) username.textContent = authState.profile.username || 'Developer';
    if (badge) {
      badge.textContent = authState.role.toUpperCase();
      badge.className = `role-badge role-${authState.role}`;
    }

    const session = $('diag-session-status');
    const role = $('diag-role-status');

    if (session) session.textContent = `Authenticated (${authState.user.email})`;
    if (role) role.textContent = authState.role;
  } else {
    const session = $('diag-session-status');
    const role = $('diag-role-status');

    if (session) session.textContent = 'Guest (Unauthenticated)';
    if (role) role.textContent = 'guest';
  }

  updateProfilePageUI();
}

function updateProfilePageUI() {
  const $ = id => document.getElementById(id);

  const guest = $('profile-guest-state');
  const panel = $('profile-authenticated-state');

  if (!authState.user || !authState.profile) {
    guest?.classList.remove('hidden');
    panel?.classList.add('hidden');
    return;
  }

  guest?.classList.add('hidden');
  panel?.classList.remove('hidden');

  const profile = authState.profile;
  const user = authState.user;

  if ($('profile-display-username'))
    $('profile-display-username').textContent = profile.username || '';

  if ($('profile-role-badge')) {
    $('profile-role-badge').textContent = authState.role.toUpperCase();
    $('profile-role-badge').className = `role-badge role-${authState.role}`;
  }

  if ($('profile-email-text')) $('profile-email-text').textContent = user.email || '';
  if ($('profile-uuid-text')) $('profile-uuid-text').textContent = user.id;

  if ($('profile-joined-text') && profile.created_at)
    $('profile-joined-text').textContent =
      new Date(profile.created_at).toLocaleDateString();

  if ($('profile-status-text')) {
    $('profile-status-text').textContent = authState.isBanned ? 'BANNED' : 'ACTIVE';
    $('profile-status-text').className =
      authState.isBanned ? 'mono-xs red' : 'mono-xs text-green';
  }

  if ($('profile-username-input'))
    $('profile-username-input').value = profile.username || '';
}

// ==========================================================================
// AUTH MODAL
// ==========================================================================

export function openAuthModal(defaultTab = 'login') {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;

  switchAuthTab(defaultTab);
  modal.classList.remove('hidden');
}

function switchAuthTab(tab) {
  const login = tab !== 'signup';

  document.getElementById('tab-login-btn')?.classList.toggle('active', login);
  document.getElementById('tab-signup-btn')?.classList.toggle('active', !login);

  document.getElementById('login-form')?.classList.toggle('hidden', !login);
  document.getElementById('signup-form')?.classList.toggle('hidden', login);

  document.getElementById('login-error-box')?.classList.add('hidden');
  document.getElementById('signup-error-box')?.classList.add('hidden');

  const title = document.getElementById('auth-modal-title');
  if (title) {
    title.textContent = login
      ? 'Log In to Yohai Is a Dev'
      : 'Create Developer Account';
  }
}

// ==========================================================================
// EVENTS
// ==========================================================================

function bindAuthEvents() {
  const $ = id => document.getElementById(id);

  $('open-login-btn')?.addEventListener('click', () => openAuthModal('login'));
  $('open-signup-btn')?.addEventListener('click', () => openAuthModal('signup'));
  $('profile-login-btn')?.addEventListener('click', () => openAuthModal('login'));
  $('community-login-trigger')?.addEventListener('click', () => openAuthModal('login'));

  $('tab-login-btn')?.addEventListener('click', () => switchAuthTab('login'));
  $('tab-signup-btn')?.addEventListener('click', () => switchAuthTab('signup'));

  // LOGIN
  $('login-form')?.addEventListener('submit', async e => {
    e.preventDefault();

    const supabase = getSupabase();
    const errorBox = $('login-error-box');
    const button = $('login-submit-btn');

    if (!supabase || !isSupabaseConfigured()) {
      showToast('Supabase is not configured.', 'error');
      return;
    }

    const email = $('login-email').value.trim().toLowerCase();
    const username = $('login-username')?.value.trim();
    const password = $('login-password').value;

    errorBox?.classList.add('hidden');

    if (button) {
      button.disabled = true;
      button.textContent = 'Signing in...';
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      if (username) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!profile || profile.username.toLowerCase() !== username.toLowerCase()) {
          await supabase.auth.signOut();
          throw new Error('Username does not match this account.');
        }
      }

      $('auth-modal')?.classList.add('hidden');
      e.target.reset();
      showToast('Welcome back to Yohai Is a Dev!', 'success');

    } catch (err) {
      if (errorBox) {
        errorBox.textContent = err.message || 'Login failed.';
        errorBox.classList.remove('hidden');
      } else {
        showToast(err.message || 'Login failed.', 'error');
      }
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = 'Sign In';
      }
    }
  });

  // SIGNUP
  $('signup-form')?.addEventListener('submit', async e => {
    e.preventDefault();

    const supabase = getSupabase();
    const errorBox = $('signup-error-box');
    const button = $('signup-submit-btn');

    if (!supabase || !isSupabaseConfigured()) {
      showToast('Supabase is not configured.', 'error');
      return;
    }

    const username = $('signup-username').value.trim();
    const email = $('signup-email').value.trim().toLowerCase();
    const password = $('signup-password').value;

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      if (errorBox) {
        errorBox.textContent = 'Username must be 3–30 chars.';
        errorBox.classList.remove('hidden');
      }
      return;
    }

    errorBox?.classList.add('hidden');

    if (button) {
      button.disabled = true;
      button.textContent = 'Creating account...';
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } }
      });

      if (error) throw error;

      $('auth-modal')?.classList.add('hidden');
      e.target.reset();

      showToast(
        data.session
          ? 'Developer account created & signed in!'
          : 'Account created! Check your email for confirmation.',
        'success',
        6000
      );

    } catch (err) {
      if (errorBox) {
        errorBox.textContent = err.message || 'Unable to create account.';
        errorBox.classList.remove('hidden');
      }
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = 'Create Developer Account';
      }
    }
  });

  // LOGOUT
  const logout = async () => {
    const supabase = getSupabase();

    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }

      clearUserState();
      showToast('You have been logged out.', 'info');
    } catch (err) {
      showToast(err.message || 'Logout failed.', 'error');
    }
  };

  $('navbar-logout-btn')?.addEventListener('click', logout);
  $('banned-logout-btn')?.addEventListener('click', logout);

  // UPDATE USERNAME
  $('profile-update-form')?.addEventListener('submit', async e => {
    e.preventDefault();

    const supabase = getSupabase();
    if (!supabase || !authState.user) return;

    const username = $('profile-username-input').value.trim();

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      showToast('Invalid username format.', 'error');
      return;
    }

    const button = $('save-profile-btn');

    if (button) {
      button.disabled = true;
      button.textContent = 'Saving...';
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ username })
        .eq('id', authState.user.id)
        .select('id, username, role, is_banned, created_at')
        .single();

      if (error) throw error;

      authState.profile = data;
      authState.role = data.role || 'user';
      authState.isBanned = Boolean(data.is_banned);

      updateAuthUI();
      notifyAuthListeners();

      showToast('Username updated successfully.', 'success');

    } catch (err) {
      showToast(err.message || 'Could not update username.', 'error');
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = 'Save Username';
      }
    }
  });
}
