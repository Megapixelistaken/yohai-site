// ==========================================================================
// AUTHENTICATION, PROFILE & ROLE-BASED ACCESS CONTROL
// ==========================================================================

import { getSupabase, isSupabaseConfigured } from './supabase-client.js';
import { showToast } from './notifications.js';

const authState = {
  user: null,
  profile: null,
  role: 'guest', // 'guest' | 'user' | 'admin' | 'owner'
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
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch (err) {
      console.error('Auth listener error:', err);
    }
  });
}

export function getAuthState() {
  return { ...authState };
}

export function isStaff() {
  return !authState.isBanned && (authState.role === 'admin' || authState.role === 'owner');
}

export function isOwner() {
  return !authState.isBanned && authState.role === 'owner';
}

export async function initAuth() {
  const supabase = getSupabase();
  if (!isSupabaseConfigured() || !supabase) {
    updateAuthUI();
    notifyAuthListeners();
    return;
  }

  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) {
    console.error('Session restore error:', error.message);
  }

  if (session?.user) {
    await loadUserProfile(session.user);
  } else {
    clearUserState();
  }

  supabase.auth.onAuthStateChange(async (_event, newSession) => {
    if (newSession?.user) {
      await loadUserProfile(newSession.user);
    } else {
      clearUserState();
    }
  });

  bindAuthEvents();
}

async function loadUserProfile(user) {
  const supabase = getSupabase();
  authState.user = user;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, role, is_banned, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) throw error;

    if (data) {
      authState.profile = data;
      authState.role = data.role || 'user';
      authState.isBanned = Boolean(data.is_banned);
    } else {
      const fallbackUsername =
        user.user_metadata?.username ||
        (user.email ? user.email.split('@')[0] : 'developer');

      const { data: inserted, error: insertErr } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          username: fallbackUsername
        }, { onConflict: 'id' })
        .select('id, username, role, is_banned, created_at')
        .single();

      if (insertErr) throw insertErr;
      authState.profile = inserted;
      authState.role = inserted.role || 'user';
      authState.isBanned = Boolean(inserted.is_banned);
    }
  } catch (err) {
    console.error('Failed to load profile:', err.message);
    authState.profile = {
      id: user.id,
      username: user.email?.split('@')[0] || 'Developer',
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

export function updateAuthUI() {
  const guestActions = document.getElementById('auth-guest-actions');
  const userActions = document.getElementById('auth-user-actions');
  const navAdminBtn = document.getElementById('nav-admin-btn');
  const bannedScreen = document.getElementById('banned-screen');

  const navUsername = document.getElementById('navbar-username');
  const navRoleBadge = document.getElementById('navbar-role-badge');

  const diagSession = document.getElementById('diag-session-status');
  const diagRole = document.getElementById('diag-role-status');

  // Banned Lockout Enforcement
  if (authState.user && authState.isBanned) {
    bannedScreen?.classList.remove('hidden');
  } else {
    bannedScreen?.classList.add('hidden');
  }

  if (authState.user && authState.profile) {
    guestActions?.classList.add('hidden');
    userActions?.classList.remove('hidden');

    if (navUsername) navUsername.textContent = authState.profile.username || 'Developer';
    if (navRoleBadge) {
      navRoleBadge.textContent = authState.role.toUpperCase();
      navRoleBadge.className = `role-badge role-${authState.role}`;
    }

    if (isStaff()) {
      navAdminBtn?.classList.remove('hidden');
    } else {
      navAdminBtn?.classList.add('hidden');
    }

    if (diagSession) diagSession.textContent = `Authenticated (${authState.user.email})`;
    if (diagRole) diagRole.textContent = authState.role;
  } else {
    guestActions?.classList.remove('hidden');
    userActions?.classList.add('hidden');
    navAdminBtn?.classList.add('hidden');

    if (diagSession) diagSession.textContent = 'Guest (Unauthenticated)';
    if (diagRole) diagRole.textContent = 'guest';
  }

  updateProfilePageUI();
}

function updateProfilePageUI() {
  const guestState = document.getElementById('profile-guest-state');
  const authPanel = document.getElementById('profile-authenticated-state');

  if (!authState.user || !authState.profile) {
    guestState?.classList.remove('hidden');
    authPanel?.classList.add('hidden');
    return;
  }

  guestState?.classList.add('hidden');
  authPanel?.classList.remove('hidden');

  const displayUsername = document.getElementById('profile-display-username');
  const roleBadge = document.getElementById('profile-role-badge');
  const emailText = document.getElementById('profile-email-text');
  const uuidText = document.getElementById('profile-uuid-text');
  const joinedText = document.getElementById('profile-joined-text');
  const statusText = document.getElementById('profile-status-text');
  const usernameInput = document.getElementById('profile-username-input');

  if (displayUsername) displayUsername.textContent = authState.profile.username;
  if (roleBadge) {
    roleBadge.textContent = authState.role.toUpperCase();
    roleBadge.className = `role-badge role-${authState.role}`;
  }
  if (emailText) emailText.textContent = authState.user.email || '';
  if (uuidText) uuidText.textContent = authState.user.id;
  if (joinedText && authState.profile.created_at) {
    joinedText.textContent = new Date(authState.profile.created_at).toLocaleDateString();
  }
  if (statusText) {
    statusText.textContent = authState.isBanned ? 'BANNED' : 'ACTIVE';
    statusText.className = authState.isBanned ? 'mono-xs red' : 'mono-xs text-green';
  }
  if (usernameInput) {
    usernameInput.value = authState.profile.username || '';
  }
}

export function openAuthModal(defaultTab = 'login') {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  switchAuthTab(defaultTab);
  modal.classList.remove('hidden');
}

function switchAuthTab(tab) {
  const loginTab = document.getElementById('tab-login-btn');
  const signupTab = document.getElementById('tab-signup-btn');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const title = document.getElementById('auth-modal-title');

  document.getElementById('login-error-box')?.classList.add('hidden');
  document.getElementById('signup-error-box')?.classList.add('hidden');

  if (tab === 'signup') {
    loginTab?.classList.remove('active');
    signupTab?.classList.add('active');
    loginForm?.classList.add('hidden');
    signupForm?.classList.remove('hidden');
    if (title) title.textContent = 'Create Developer Account';
  } else {
    signupTab?.classList.remove('active');
    loginTab?.classList.add('active');
    signupForm?.classList.add('hidden');
    loginForm?.classList.remove('hidden');
    if (title) title.textContent = 'Log In to Yohai Is a Dev';
  }
}

function bindAuthEvents() {
  document.getElementById('open-login-btn')?.addEventListener('click', () => openAuthModal('login'));
  document.getElementById('open-signup-btn')?.addEventListener('click', () => openAuthModal('signup'));
  document.getElementById('profile-login-btn')?.addEventListener('click', () => openAuthModal('login'));
  document.getElementById('community-login-trigger')?.addEventListener('click', () => openAuthModal('login'));

  document.getElementById('tab-login-btn')?.addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tab-signup-btn')?.addEventListener('click', () => switchAuthTab('signup'));

  // Login Submit
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!isSupabaseConfigured() || !supabase) {
      showToast('Configure SUPABASE_ANON_KEY in config.js first.', 'error');
      return;
    }

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorBox = document.getElementById('login-error-box');
    const submitBtn = document.getElementById('login-submit-btn');

    errorBox.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      document.getElementById('auth-modal')?.classList.add('hidden');
      e.target.reset();
      showToast('Welcome back to Yohai Is a Dev!', 'success');
    } catch (err) {
      errorBox.textContent = err.message || 'Invalid login credentials.';
      errorBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });

  // Sign Up Submit
  document.getElementById('signup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!isSupabaseConfigured() || !supabase) {
      showToast('Configure SUPABASE_ANON_KEY in config.js first.', 'error');
      return;
    }

    const username = document.getElementById('signup-username').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const errorBox = document.getElementById('signup-error-box');
    const submitBtn = document.getElementById('signup-submit-btn');

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      errorBox.textContent = 'Username must be 3–30 chars (letters, numbers, _, ., -).';
      errorBox.classList.remove('hidden');
      return;
    }

    errorBox.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username }
        }
      });
      if (error) throw error;

      document.getElementById('auth-modal')?.classList.add('hidden');
      e.target.reset();

      if (data.session) {
        showToast('Developer account created & signed in!', 'success');
      } else {
        showToast('Account created! Check your email if confirmation is required.', 'success', 6000);
      }
    } catch (err) {
      errorBox.textContent = err.message || 'Unable to create account.';
      errorBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Developer Account';
    }
  });

  // Logout
  const handleLogout = async () => {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearUserState();
    showToast('You have been logged out.', 'info');
  };

  document.getElementById('navbar-logout-btn')?.addEventListener('click', handleLogout);
  document.getElementById('banned-logout-btn')?.addEventListener('click', handleLogout);

  // Update Profile Username
  document.getElementById('profile-update-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase || !authState.user) return;

    const newUsername = document.getElementById('profile-username-input').value.trim();
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(newUsername)) {
      showToast('Invalid username format.', 'error');
      return;
    }

    const btn = document.getElementById('save-profile-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ username: newUsername })
        .eq('id', authState.user.id)
        .select('id, username, role, is_banned, created_at')
        .single();

      if (error) throw error;

      authState.profile = data;
      updateAuthUI();
      notifyAuthListeners();
      showToast('Username updated successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update username.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Username';
    }
  });
}
