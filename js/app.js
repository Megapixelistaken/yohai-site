/**
 * Yohai Is a Dev
 * Main Application
 */

import { initializeAuth, getAuthState, signOut } from './auth.js';
import { initializeNavigation, navigateTo } from './navigation.js';
import { initializeHome } from './home.js';
import { initializeSettings } from './settings.js';
import { initializeProjects, loadProjects } from './projects.js';
import { initializeCommunity, loadCommunityPosts } from './community.js';
import { initializeGames } from './games.js';
import { initializeAdmin } from './admin.js';
import { initializeContactForm } from './contact.js';
import { showToast } from './notifications.js';
import { checkSupabaseConnection } from './supabase-client.js';

function element(id) { return document.getElementById(id); }

function openAuthPage(mode = 'signin') {
  const url = new URL('./auth.html', window.location.href);
  url.searchParams.set('mode', mode);
  window.location.href = url.href;
}

function updateAuthInterface() {
  const auth = getAuthState();
  const authButton = element('auth-open-btn');
  const topbarButton = element('topbar-auth-btn');
  const adminItem = element('admin-nav-item');
  const profileButton = element('sidebar-profile-btn');

  if (authButton) authButton.textContent = auth.isLoggedIn ? 'My Account' : 'Sign In';
  if (topbarButton) topbarButton.textContent = auth.isLoggedIn ? 'My Account' : 'Sign In';
  if (adminItem) adminItem.hidden = !auth.isStaff;
  if (profileButton) profileButton.hidden = !auth.isLoggedIn;

  const username = auth.profile?.username || 'User';
  const profileUsername = element('profile-username');
  const profileEmail = element('profile-email');
  if (profileUsername) profileUsername.textContent = username;
  if (profileEmail) profileEmail.textContent = auth.user?.email || '';

  const avatar = element('profile-avatar');
  if (avatar) avatar.textContent = username.charAt(0).toUpperCase();

  const profileSection = element('page-profile');
  if (profileSection && auth.isLoggedIn) profileSection.hidden = false;
}

function initializeAuthInterface() {
  const openAccount = () => {
    if (getAuthState().isLoggedIn) navigateTo('profile');
    else openAuthPage('signin');
  };

  element('auth-open-btn')?.addEventListener('click', openAccount);
  element('topbar-auth-btn')?.addEventListener('click', openAccount);

  element('profile-signout-btn')?.addEventListener('click', async () => {
    try {
      await signOut();
      updateAuthInterface();
      navigateTo('home');
      await Promise.all([loadProjects(), loadCommunityPosts()]);
    } catch (error) {
      showToast(error.message || 'Sign out failed.', 'error');
    }
  });

  window.addEventListener('auth:required', () => openAuthPage('signin'));
}

function initializeProfile() {
  window.addEventListener('projects:loaded', (event) => {
    const count = element('profile-project-count');
    if (count) count.textContent = String(getAuthState().user ? event.detail.count : 0);
  });

  window.addEventListener('community:loaded', (event) => {
    const count = element('profile-post-count');
    if (count) count.textContent = String(event.detail.count);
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
    showToast('Supabase is not configured. Check config.js.', 'error', 7000);
    return;
  }

  try {
    await initializeAuth();
    initializeHome();
    initializeNavigation();
    initializeSettings();
    initializeProjects();
    initializeCommunity();
    initializeGames();
    initializeAdmin();
    initializeContactForm();
    initializeAuthInterface();
    initializeProfile();
    initializeSearchAndShortcuts();
    updateAuthInterface();

    console.log('Yohai Is a Dev is ready!');
  } catch (error) {
    console.error('Application initialization failed:', error);
    showToast('The application could not start. Check the browser console.', 'error', 7000);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp, { once: true });
} else {
  initializeApp();
}
