
/**
 * Yohai Is a Dev
 * Main Application
 */

import {
  initializeAuth,
  getAuthState,
  signIn,
  signUp,
  signOut
} from './auth.js';

import { initializeNavigation, navigateTo } from './navigation.js';
import { initializeSettings } from './settings.js';
import { initializeProjects, loadProjects } from './projects.js';
import { initializeCommunity, loadCommunityPosts } from './community.js';
import { initializeGames } from './games.js';
import {
  initializeAdmin,
  refreshAdminDashboard
} from './admin.js';

import { showToast } from './notifications.js';
import { checkSupabaseConnection } from './supabase-client.js';

let authMode = 'signin';

function element(id) {
  return document.getElementById(id);
}

function updateAuthInterface() {
  const auth = getAuthState();

  const authButton = element('auth-open-btn');
  const topbarButton = element('topbar-auth-btn');
  const adminItem = element('admin-nav-item');
  const profileButton = element('sidebar-profile-btn');

  if (authButton) {
    authButton.textContent = auth.isLoggedIn
      ? 'My Account'
      : 'Sign In';
  }

  if (topbarButton) {
    topbarButton.textContent = auth.isLoggedIn
      ? 'My Account'
      : 'Sign In';
  }

  if (adminItem) {
    adminItem.hidden = !auth.isStaff;
  }

  if (profileButton) {
    profileButton.hidden = !auth.isLoggedIn;
  }

  const username = auth.profile?.username || 'User';
  const profileUsername = element('profile-username');
  const profileEmail = element('profile-email');

  if (profileUsername) {
    profileUsername.textContent = username;
  }

  if (profileEmail) {
    profileEmail.textContent = auth.user?.email || '';
  }

  const avatar = element('profile-avatar');

  if (avatar) {
    avatar.textContent = username.charAt(0).toUpperCase();
  }

  const profileSection = element('page-profile');

  if (profileSection && auth.isLoggedIn) {
    profileSection.hidden = false;
  }
}

function openAuthModal() {
  const modal = element('auth-modal');

  if (!modal) return;

  modal.hidden = false;
  modal.classList.add('open');
  updateAuthModalText();
}

function closeAuthModal() {
  const modal = element('auth-modal');

  if (modal) {
    modal.hidden = true;
    modal.classList.remove('open');
  }

  const form = element('auth-form');
  form?.reset();

  const error = element('auth-error');

  if (error) error.textContent = '';
}

function updateAuthModalText() {
  const title = element('auth-modal-title');
  const submit = element('auth-submit-btn');
  const switchButton = element('auth-switch-btn');
  const username = element('auth-username');

  if (title) {
    title.textContent = authMode === 'signin'
      ? 'Welcome Back'
      : 'Create Account';
  }

  if (submit) {
    submit.textContent = authMode === 'signin'
      ? 'Sign In'
      : 'Create Account';
  }

  if (switchButton) {
    switchButton.textContent = authMode === 'signin'
      ? 'Need an account? Register'
      : 'Already have an account? Sign In';
  }

  if (username) {
    username.hidden = authMode === 'signin';
    username.required = authMode === 'signup';
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();

  const email = element('auth-email')?.value.trim() || '';
  const password = element('auth-password')?.value || '';
  const username = element('auth-username')?.value.trim() || '';
  const submitButton = element('auth-submit-btn');
  const errorElement = element('auth-error');

  if (submitButton) submitButton.disabled = true;
  if (errorElement) errorElement.textContent = '';

  try {
    if (authMode === 'signin') {
      await signIn({ email, password });
      showToast('Welcome back!', 'success');
    } else {
      await signUp({ username, email, password });

      showToast(
        'Registration successful. Check your email if confirmation is required.',
        'success'
      );
    }

    closeAuthModal();
    updateAuthInterface();

    await Promise.all([
      loadProjects(),
      loadCommunityPosts()
    ]);

    if (getAuthState().isStaff) {
      await refreshAdminDashboard();
    }
  } catch (error) {
    console.error('Authentication error:', error);

    if (errorElement) {
      errorElement.textContent =
        error.message || 'Authentication failed.';
    } else {
      showToast(error.message || 'Authentication failed.', 'error');
    }
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

function initializeAuthInterface() {
  element('auth-open-btn')?.addEventListener('click', () => {
    if (getAuthState().isLoggedIn) {
      navigateTo('profile');
    } else {
      openAuthModal();
    }
  });

  element('topbar-auth-btn')?.addEventListener('click', () => {
    if (getAuthState().isLoggedIn) {
      navigateTo('profile');
    } else {
      openAuthModal();
    }
  });

  element('auth-form')?.addEventListener('submit', handleAuthSubmit);

  element('auth-switch-btn')?.addEventListener('click', () => {
    authMode = authMode === 'signin' ? 'signup' : 'signin';
    updateAuthModalText();
  });

  element('auth-modal')?.addEventListener('click', (event) => {
    if (event.target.id === 'auth-modal') {
      closeAuthModal();
    }
  });

  element('profile-signout-btn')?.addEventListener('click', async () => {
    try {
      await signOut();
      updateAuthInterface();
      navigateTo('home');

      await Promise.all([
        loadProjects(),
        loadCommunityPosts()
      ]);
    } catch (error) {
      showToast(error.message || 'Sign out failed.', 'error');
    }
  });

  window.addEventListener('auth:required', () => {
    authMode = 'signin';
    openAuthModal();
  });
}

function initializeProfile() {
  window.addEventListener('projects:loaded', (event) => {
    const count = element('profile-project-count');

    if (count) {
      count.textContent = String(
        getAuthState().user
          ? event.detail.count
          : 0
      );
    }
  });

  window.addEventListener('community:loaded', (event) => {
    const count = element('profile-post-count');

    if (count) {
      count.textContent = String(event.detail.count);
    }
  });
}

function initializeSearchAndShortcuts() {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document.querySelectorAll('.modal.open').forEach((modal) => {
        modal.classList.remove('open');
        modal.hidden = true;
      });
    }
  });
}

async function initializeApp() {
  console.log('Yohai Is a Dev is starting...');

  if (!checkSupabaseConnection()) {
    showToast(
      'Supabase is not configured. Check config.js.',
      'error',
      7000
    );
    return;
  }

  try {
    await initializeAuth();

    initializeNavigation();
    initializeSettings();
    initializeProjects();
    initializeCommunity();
    initializeGames();
    initializeAdmin();

    initializeAuthInterface();
    initializeProfile();
    initializeSearchAndShortcuts();

    updateAuthInterface();

    console.log('Yohai Is a Dev is ready!');
  } catch (error) {
    console.error('Application initialization failed:', error);

    showToast(
      'The application could not start. Check the browser console.',
      'error',
      7000
    );
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp, {
    once: true
  });
} else {
  initializeApp();
}
