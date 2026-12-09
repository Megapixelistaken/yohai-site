// ==========================================================================
// PROJECTS MANAGEMENT, SEARCH, FILTER, LIVE TICKER & SUGGESTIONS
// ==========================================================================

import { getSupabase, isSupabaseConfigured } from './supabase-client.js';
import { getAuthState, isStaff } from './auth.js';
import { showToast, showConfirmDialog, escapeHtml, formatRelativeDate } from './notifications.js';

let allProjects = [];
let creatorMap = new Map();
let allowUserSuggestions = false;

export function getCachedProjects() {
  return [...allProjects];
}

export function setAllowUserSuggestions(allowed) {
  allowUserSuggestions = Boolean(allowed);
  updateProjectActionButtons();
}

export function updateProjectActionButtons() {
  const addBtn = document.getElementById('open-add-project-btn');
  const suggestBtn = document.getElementById('open-suggest-project-btn');
  const auth = getAuthState();

  if (isStaff()) {
    addBtn?.classList.remove('hidden');
    suggestBtn?.classList.add('hidden');
  } else if (auth.user && !auth.isBanned && allowUserSuggestions) {
    addBtn?.classList.add('hidden');
    suggestBtn?.classList.remove('hidden');
  } else {
    addBtn?.classList.add('hidden');
    suggestBtn?.classList.add('hidden');
  }
}

export async function loadProjects() {
  const supabase = getSupabase();
  if (!isSupabaseConfigured() || !supabase) {
    renderEmptyProjects('Connect Supabase in config.js to load live projects.');
    return [];
  }

  try {
    const { data: projects, error } = await supabase
      .from('projects')
      .select('id, title, description, url, created_by, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    allProjects = projects || [];

    // Fetch creator usernames from profiles
    const creatorIds = [...new Set(allProjects.map((p) => p.created_by).filter(Boolean))];
    if (creatorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username')
        .in('id', creatorIds);

      creatorMap.clear();
      (profiles || []).forEach((prof) => {
        creatorMap.set(prof.id, prof.username || 'Staff');
      });
    }

    updateProjectCounters();
    renderLiveTicker();
    renderHomeProjects();
    renderProjectsDirectory();
    updateProfileProjectCount();

    return allProjects;
  } catch (err) {
    console.error('Error loading projects:', err.message);
    renderEmptyProjects(`Failed to load projects: ${err.message}`);
    return [];
  }
}

function getCreatorName(userId) {
  if (!userId) return 'Yohai';
  return creatorMap.get(userId) || 'Developer';
}

function updateProjectCounters() {
  const navCount = document.getElementById('nav-projects-count');
  const homeStat = document.getElementById('home-stat-projects');
  if (navCount) navCount.textContent = allProjects.length;
  if (homeStat) homeStat.textContent = allProjects.length;
}

function updateProfileProjectCount() {
  const auth = getAuthState();
  const el = document.getElementById('profile-projects-count');
  if (!el) return;
  if (!auth.user) {
    el.textContent = '0';
    return;
  }
  const count = allProjects.filter((p) => p.created_by === auth.user.id).length;
  el.textContent = count;
}

function renderLiveTicker() {
  const track = document.getElementById('live-projects-track');
  if (!track) return;

  if (allProjects.length === 0) {
    track.innerHTML = `<span class="ticker-item">No projects deployed yet — check back soon.</span>`;
    return;
  }

  const itemsHtml = allProjects
    .slice(0, 12)
    .map(
      (p) => `
      <span class="ticker-item" data-inspect-project="${escapeHtml(p.id)}">
        <span class="pulse-dot cyan"></span>
        <strong>${escapeHtml(p.title)}</strong>
        <span>— ${escapeHtml((p.description || '').slice(0, 55))}${(p.description || '').length > 55 ? '...' : ''}</span>
      </span>`
    )
    .join('');

  // Duplicate items for seamless infinite marquee
  track.innerHTML = itemsHtml + itemsHtml;
}

function renderHomeProjects() {
  const featuredContainer = document.getElementById('home-featured-projects');
  const latestContainer = document.getElementById('home-latest-projects');

  if (featuredContainer) {
    const featured = allProjects.slice(0, 3);
    if (featured.length === 0) {
      featuredContainer.innerHTML = `
        <div class="empty-state glass-panel" style="grid-column: 1 / -1;">
          <p class="text-muted">No featured projects available yet.</p>
        </div>`;
    } else {
      featuredContainer.innerHTML = featured.map((p, idx) => buildProjectCardHTML(p, idx < 3)).join('');
    }
  }

  if (latestContainer) {
    const latest = allProjects.slice(0, 5);
    if (latest.length === 0) {
      latestContainer.innerHTML = `<p class="text-muted">No recent deployments.</p>`;
    } else {
      latestContainer.innerHTML = latest
        .map(
          (p) => `
        <div class="compact-row-card">
          <div>
            <strong>${escapeHtml(p.title)}</strong>
            <div class="mono-xs text-muted">by ${escapeHtml(getCreatorName(p.created_by))} • ${formatRelativeDate(p.created_at)}</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-ghost btn-sm" data-inspect-project="${escapeHtml(p.id)}">Details</button>
            <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open ↗</a>
          </div>
        </div>`
        )
        .join('');
    }
  }
}

export function renderProjectsDirectory() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  const query = (document.getElementById('projects-search-input')?.value || '').trim().toLowerCase();
  const filter = document.getElementById('projects-filter-select')?.value || 'all';
  const sort = document.getElementById('projects-sort-select')?.value || 'newest';
  const auth = getAuthState();

  let filtered = allProjects.filter((p, index) => {
    const creator = getCreatorName(p.created_by).toLowerCase();
    const matchesSearch =
      !query ||
      (p.title || '').toLowerCase().includes(query) ||
      (p.description || '').toLowerCase().includes(query) ||
      (p.url || '').toLowerCase().includes(query) ||
      creator.includes(query);

    if (!matchesSearch) return false;

    if (filter === 'featured') return index < 3;
    if (filter === 'github') return (p.url || '').toLowerCase().includes('github.com');
    if (filter === 'live') return !(p.url || '').toLowerCase().includes('github.com');
    if (filter === 'mine') return auth.user && p.created_by === auth.user.id;
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
    if (sort === 'az') return (a.title || '').localeCompare(b.title || '');
    if (sort === 'za') return (b.title || '').localeCompare(a.title || '');
    return new Date(b.created_at) - new Date(a.created_at);
  });

  if (filtered.length === 0) {
    renderEmptyProjects('No projects match your current search or filter criteria.');
    return;
  }

  grid.innerHTML = filtered.map((p) => buildProjectCardHTML(p, false)).join('');
}

function buildProjectCardHTML(project, isFeaturedBadge = false) {
  const staff = isStaff();
  const creator = getCreatorName(project.created_by);
  const isGithub = (project.url || '').toLowerCase().includes('github.com');
  const tagText = isFeaturedBadge ? 'FEATURED' : isGithub ? 'GITHUB' : 'LIVE APP';

  return `
    <article class="project-card glass-panel">
      <div>
        <div class="project-card-top">
          <h3 class="project-title">${escapeHtml(project.title)}</h3>
          <span class="project-tag">${tagText}</span>
        </div>
        <p class="project-desc" style="margin-top: 10px;">${escapeHtml(project.description)}</p>
      </div>

      <div>
        <div class="project-meta">
          <span>By ${escapeHtml(creator)}</span>
          <span>${formatRelativeDate(project.created_at)}</span>
        </div>
        <div class="project-actions" style="margin-top: 12px;">
          <button class="btn btn-ghost btn-sm" data-inspect-project="${escapeHtml(project.id)}">Inspect</button>
          <a href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Launch ↗</a>
          ${
            staff
              ? `<button class="btn btn-secondary btn-sm" data-edit-project="${escapeHtml(project.id)}">Edit</button>
                 <button class="btn btn-danger btn-sm" data-delete-project="${escapeHtml(project.id)}">Delete</button>`
              : ''
          }
        </div>
      </div>
    </article>
  `;
}

function renderEmptyProjects(message) {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;
  grid.innerHTML = `
    <div class="empty-state glass-panel" style="grid-column: 1 / -1;">
      <div class="empty-icon">◈</div>
      <h3>No Projects Found</h3>
      <p class="text-muted">${escapeHtml(message)}</p>
    </div>
  `;
}

export function openProjectFormModal(mode = 'project', project = null) {
  const modal = document.getElementById('project-modal');
  const titleEl = document.getElementById('project-modal-title');
  const editIdEl = document.getElementById('project-edit-id');
  const modeEl = document.getElementById('project-form-mode');
  const titleInput = document.getElementById('project-title-input');
  const urlInput = document.getElementById('project-url-input');
  const descInput = document.getElementById('project-desc-input');
  const submitBtn = document.getElementById('project-submit-btn');
  const errorBox = document.getElementById('project-form-error');

  if (!modal) return;
  errorBox?.classList.add('hidden');
  modeEl.value = mode;

  if (project) {
    titleEl.textContent = 'Edit Project';
    editIdEl.value = project.id;
    titleInput.value = project.title || '';
    urlInput.value = project.url || '';
    descInput.value = project.description || '';
    submitBtn.textContent = 'Update Project';
  } else if (mode === 'suggestion') {
    titleEl.textContent = 'Suggest a Project';
    editIdEl.value = '';
    titleInput.value = '';
    urlInput.value = '';
    descInput.value = '';
    submitBtn.textContent = 'Submit Suggestion';
  } else {
    titleEl.textContent = 'Publish New Project';
    editIdEl.value = '';
    titleInput.value = '';
    urlInput.value = '';
    descInput.value = '';
    submitBtn.textContent = 'Publish Project';
  }

  modal.classList.remove('hidden');
}

export function openProjectInspector(projectId) {
  const project = allProjects.find((p) => p.id === projectId);
  if (!project) return;

  const modal = document.getElementById('project-detail-modal');
  document.getElementById('detail-project-title').textContent = project.title;
  document.getElementById('detail-project-creator').textContent = getCreatorName(project.created_by);
  document.getElementById('detail-project-date').textContent = new Date(project.created_at).toLocaleString();
  document.getElementById('detail-project-description').textContent = project.description;

  const urlLink = document.getElementById('detail-project-url-link');
  const launchBtn = document.getElementById('detail-launch-btn');
  urlLink.textContent = project.url;
  urlLink.href = project.url;
  launchBtn.href = project.url;

  const staffActions = document.getElementById('detail-staff-actions');
  if (isStaff()) {
    staffActions.classList.remove('hidden');
    document.getElementById('detail-edit-btn').onclick = () => {
      modal.classList.add('hidden');
      openProjectFormModal('project', project);
    };
    document.getElementById('detail-delete-btn').onclick = async () => {
      modal.classList.add('hidden');
      await handleDeleteProject(project.id);
    };
  } else {
    staffActions.classList.add('hidden');
  }

  modal.classList.remove('hidden');
}

export async function handleDeleteProject(projectId) {
  if (!isStaff()) {
    showToast('Only staff members can delete projects.', 'error');
    return false;
  }

  const project = allProjects.find((p) => p.id === projectId);
  const confirmed = await showConfirmDialog({
    title: 'Delete Project',
    message: `Are you sure you want to permanently delete "${project?.title || 'this project'}"?`,
    confirmText: 'Delete Project'
  });

  if (!confirmed) return false;

  const supabase = getSupabase();
  try {
    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    if (error) throw error;

    showToast('Project deleted successfully.', 'success');
    await loadProjects();
    return true;
  } catch (err) {
    showToast(err.message || 'Failed to delete project.', 'error');
    return false;
  }
}

export function initProjectsModule(onProjectSavedCallback) {
  document.getElementById('projects-search-input')?.addEventListener('input', renderProjectsDirectory);
  document.getElementById('projects-filter-select')?.addEventListener('change', renderProjectsDirectory);
  document.getElementById('projects-sort-select')?.addEventListener('change', renderProjectsDirectory);

  document.getElementById('open-add-project-btn')?.addEventListener('click', () => {
    openProjectFormModal('project');
  });

  document.getElementById('open-suggest-project-btn')?.addEventListener('click', () => {
    openProjectFormModal('suggestion');
  });

  // Delegated clicks for inspect, edit, delete
  document.addEventListener('click', async (e) => {
    const inspectBtn = e.target.closest('[data-inspect-project]');
    if (inspectBtn) {
      openProjectInspector(inspectBtn.dataset.inspectProject);
      return;
    }

    const editBtn = e.target.closest('[data-edit-project]');
    if (editBtn) {
      const proj = allProjects.find((p) => p.id === editBtn.dataset.editProject);
      if (proj) openProjectFormModal('project', proj);
      return;
    }

    const deleteBtn = e.target.closest('[data-delete-project]');
    if (deleteBtn) {
      const deleted = await handleDeleteProject(deleteBtn.dataset.deleteProject);
      if (deleted && typeof onProjectSavedCallback === 'function') {
        onProjectSavedCallback();
      }
    }
  });

  // Form Submission (Create / Edit Project OR User Suggestion to site_links)
  document.getElementById('project-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const supabase = getSupabase();
    const auth = getAuthState();
    if (!supabase || !auth.user) {
      showToast('You must be signed in.', 'error');
      return;
    }

    const editId = document.getElementById('project-edit-id').value;
    const mode = document.getElementById('project-form-mode').value;
    const title = document.getElementById('project-title-input').value.trim();
    const url = document.getElementById('project-url-input').value.trim();
    const description = document.getElementById('project-desc-input').value.trim();
    const errorBox = document.getElementById('project-form-error');
    const submitBtn = document.getElementById('project-submit-btn');

    try {
      new URL(url);
    } catch {
      errorBox.textContent = 'Please enter a valid URL starting with https:// or http://';
      errorBox.classList.remove('hidden');
      return;
    }

    errorBox.classList.add('hidden');
    submitBtn.disabled = true;

    try {
      if (mode === 'suggestion' && !isStaff()) {
        if (!allowUserSuggestions) {
          throw new Error('Project suggestions are currently disabled by site administrators.');
        }
        const { error } = await supabase.from('site_links').insert({
          title: `[SUGGESTION] ${title}`,
          description,
          url,
          created_by: auth.user.id
        });
        if (error) throw error;
        showToast('Project suggestion submitted for staff review!', 'success');
      } else {
        if (!isStaff()) {
          throw new Error('Only Admin or Owner can publish or edit projects.');
        }

        if (editId) {
          const { error } = await supabase
            .from('projects')
            .update({ title, description, url })
            .eq('id', editId);
          if (error) throw error;
          showToast('Project updated successfully.', 'success');
        } else {
          const { error } = await supabase.from('projects').insert({
            title,
            description,
            url,
            created_by: auth.user.id
          });
          if (error) throw error;
          showToast('New project published live!', 'success');
        }
      }

      document.getElementById('project-modal')?.classList.add('hidden');
      await loadProjects();
      if (typeof onProjectSavedCallback === 'function') {
        onProjectSavedCallback();
      }
    } catch (err) {
      errorBox.textContent = err.message || 'Operation failed.';
      errorBox.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
    }
  });
}
