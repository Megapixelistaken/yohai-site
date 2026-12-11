
/**
 * Yohai Is a Dev
 * Navigation System — Fixed
 */

import { getAuthState } from './auth.js';

const PAGE_TITLES = {
  home: 'Home',
  projects: 'Projects',
  games: 'Games',
  community: 'Community',
  profile: 'My Profile',
  admin: 'Admin Panel',
  settings: 'Settings',
  about: 'About',
  contact: 'Contact'
};

let currentPage = 'home';

function getPageElement(page) {
  return (
    document.getElementById(`page-${page}`) ||
    document.getElementById(`view-${page}`)
  );
}

function closeSidebar() {
  document.getElementById('app-sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('visible');

  document.getElementById('sidebar-toggle-btn')
    ?.setAttribute('aria-expanded', 'false');
}

function showToast(message, type = 'error') {
  window.dispatchEvent(
    new CustomEvent('toast:show', {
      detail: { message, type }
    })
  );
}

export function navigateTo(page) {
  if (!PAGE_TITLES[page]) {
    console.warn(`Unknown page: ${page}`);
    return false;
  }

  const auth = getAuthState();

  if (page === 'profile' && !auth?.isLoggedIn) {
    window.dispatchEvent(new CustomEvent('auth:required'));
    return false;
  }

  if (page === 'admin' && !auth?.isStaff) {
    window.dispatchEvent(new CustomEvent('auth:forbidden'));
    return false;
  }

  const target = getPageElement(page);

  if (!target) {
    console.error(
      `Page element not found. Tried page-${page} and view-${page}`
    );
    return false;
  }

  document.querySelectorAll(
    '[id^="page-"], [id^="view-"]'
  ).forEach((element) => {
    element.hidden = true;
    element.classList.remove('active');
  });

  target.hidden = false;
  target.classList.add('active');

  document.querySelectorAll('[data-nav]').forEach((button) => {
    const isActive = button.dataset.nav === page;

    button.classList.toggle('active', isActive);

    if (isActive) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });

  const title = document.getElementById('current-page-title');

  if (title) {
    title.textContent = PAGE_TITLES[page];
  }

  currentPage = page;
  closeSidebar();

  window.dispatchEvent(
    new CustomEvent('navigation:changed', {
      detail: { page }
    })
  );

  return true;
}

export function getCurrentPage() {
  return currentPage;
}

export function initializeNavigation() {
  document.querySelectorAll('[data-nav]').forEach((button) => {
    button.addEventListener('click', () => {
      navigateTo(button.dataset.nav);
    });
  });

  document.getElementById('sidebar-toggle-btn')
    ?.addEventListener('click', () => {
      const sidebar = document.getElementById('app-sidebar');
      const backdrop = document.getElementById('sidebar-backdrop');

      const isOpen = sidebar?.classList.toggle('open') || false;

      backdrop?.classList.toggle('visible', isOpen);

      document.getElementById('sidebar-toggle-btn')
        ?.setAttribute('aria-expanded', String(isOpen));
    });

  document.getElementById('sidebar-close-btn')
    ?.addEventListener('click', closeSidebar);

  document.getElementById('sidebar-backdrop')
    ?.addEventListener('click', closeSidebar);

  document.getElementById('sidebar-profile-btn')
    ?.addEventListener('click', () => navigateTo('profile'));

  document.getElementById('quick-search-btn')
    ?.addEventListener('click', () => {
      navigateTo('projects');

      window.setTimeout(() => {
        document.getElementById('project-search')?.focus();
        document.getElementById('projects-search-input')?.focus();
      }, 100);
    });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSidebar();
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === 'k'
    ) {
      event.preventDefault();
      navigateTo('projects');

      document.getElementById('project-search')?.focus();
      document.getElementById('projects-search-input')?.focus();
    }
  });

  window.addEventListener('auth:forbidden', () => {
    showToast('You do not have permission to access this page.');
  });

  navigateTo('home');
}
