// ==========================================================================
// SPA ROUTER & NAVIGATION CONTROLLER
// ==========================================================================

const VALID_VIEWS = [
  'home',
  'projects',
  'games',
  'community',
  'profile',
  'admin',
  'settings',
  'about'
];

const viewChangeCallbacks = new Set();

export function onViewChange(cb) {
  viewChangeCallbacks.add(cb);
}

export function navigateTo(viewName, updateHash = true) {
  const target = VALID_VIEWS.includes(viewName) ? viewName : 'home';

  // Toggle page sections
  document.querySelectorAll('.page-view').forEach((section) => {
    section.classList.add('hidden');
    section.classList.remove('active');
  });

  const activeSection = document.getElementById(`view-${target}`);
  if (activeSection) {
    activeSection.classList.remove('hidden');
    activeSection.classList.add('active');
  }

  // Update sidebar active state
  document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === target);
  });

  // Update breadcrumb
  const breadcrumb = document.getElementById('current-page-title');
  if (breadcrumb) breadcrumb.textContent = target;

  // Close mobile sidebar if open
  closeMobileSidebar();

  if (updateHash && window.location.hash !== `#${target}`) {
    history.pushState({ view: target }, '', `#${target}`);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });

  viewChangeCallbacks.forEach((cb) => {
    try {
      cb(target);
    } catch (err) {
      console.error('View change listener error:', err);
    }
  });
}

function openMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.add('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('hidden');
}

function closeMobileSidebar() {
  document.getElementById('app-sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.add('hidden');
}

export function initNavigation() {
  // Bind all elements with data-nav attribute
  document.addEventListener('click', (e) => {
    const navTrigger = e.target.closest('[data-nav]');
    if (navTrigger) {
      e.preventDefault();
      navigateTo(navTrigger.dataset.nav);
    }

    const closeModalTrigger = e.target.closest('[data-close-modal]');
    if (closeModalTrigger) {
      const modalId = closeModalTrigger.dataset.closeModal;
      document.getElementById(modalId)?.classList.add('hidden');
    }
  });

  // Quick search button jumps to Projects search bar
  document.getElementById('quick-search-btn')?.addEventListener('click', () => {
    navigateTo('projects');
    setTimeout(() => {
      document.getElementById('projects-search-input')?.focus();
    }, 100);
  });

  // Mobile sidebar controls
  document.getElementById('sidebar-toggle-btn')?.addEventListener('click', openMobileSidebar);
  document.getElementById('sidebar-close-btn')?.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

  // Browser back/forward hash navigation
  window.addEventListener('hashchange', () => {
    const hashView = window.location.hash.replace('#', '').trim();
    if (VALID_VIEWS.includes(hashView)) {
      navigateTo(hashView, false);
    }
  });

  // Initial route resolution
  const initialHash = window.location.hash.replace('#', '').trim();
  navigateTo(VALID_VIEWS.includes(initialHash) ? initialHash : 'home', false);
}
