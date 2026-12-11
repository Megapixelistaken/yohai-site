
/**
 * Yohai Is a Dev
 * Projects Management
 * Matches the actual Supabase projects schema.
 */

import { getSupabase } from './supabase-client.js';
import { getAuthState } from './auth.js';
import { showToast } from './notifications.js';

let projects = [];
let editingProjectId = null;

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}

export function getCachedProjects() {
  return [...projects];
}

function renderProject(project) {
  const card = document.createElement('article');
  card.className = 'project-card';

  const heading = document.createElement('h3');
  heading.textContent = project.title || 'Untitled project';

  const description = document.createElement('p');
  description.textContent = project.description || '';

  const category = document.createElement('span');
  category.className = 'badge';
  category.textContent = 'Project';

  card.append(heading, description, category);

  const url = String(project.url || '').trim();

  if (/^https?:\/\//i.test(url)) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open Project';
    card.appendChild(link);
  }

  const auth = getAuthState();

  if (auth.isStaff) {
    const actions = document.createElement('div');
    actions.className = 'project-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.textContent = 'Edit';
    editButton.addEventListener('click', () => {
      openProjectFormModal(project);
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => {
      handleDeleteProject(project.id);
    });

    actions.append(editButton, deleteButton);
    card.appendChild(actions);
  }

  return card;
}

function renderFeaturedProjects() {
  const container = document.getElementById('home-featured-projects');
  if (!container) return;

  container.replaceChildren();
  const featured = projects.slice(0, 3);

  if (!featured.length) {
    const empty = document.createElement('div');
    empty.className = 'portfolio-empty-state';
    const title = document.createElement('strong');
    title.textContent = 'The workshop is getting ready.';
    const description = document.createElement('p');
    description.textContent = 'New projects will appear here when they are added.';
    empty.append(title, description);
    container.appendChild(empty);
    return;
  }

  featured.forEach((project, index) => {
    const card = renderProject(project);
    card.classList.add('portfolio-featured-card');

    const badge = card.querySelector('.badge');
    if (badge) badge.textContent = 'SELECTED WORK';

    const number = document.createElement('span');
    number.className = 'portfolio-card-index';
    number.textContent = String(index + 1).padStart(2, '0');
    card.prepend(number);

    container.appendChild(card);
  });
}

export function renderProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  const search = (
    document.getElementById('project-search')?.value || ''
  ).trim().toLowerCase();

  const filtered = projects.filter((project) => {
    return (
      String(project.title || '').toLowerCase().includes(search) ||
      String(project.description || '').toLowerCase().includes(search)
    );
  });

  container.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No projects found.';
    container.appendChild(empty);
    return;
  }

  filtered.forEach((project) => {
    container.appendChild(renderProject(project));
  });
}

export async function loadProjects() {
  const container = document.getElementById('projects-container');

  try {
    const { data, error } = await getSupabase()
      .from('projects')
      .select('id, title, description, url, created_by, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    projects = data || [];
    renderProjects();
    renderFeaturedProjects();

    const count = document.getElementById('home-project-count');

    if (count) {
      count.textContent = String(projects.length);
    }

    window.dispatchEvent(
      new CustomEvent('projects:loaded', {
        detail: { count: projects.length }
      })
    );

    return projects;
  } catch (error) {
    console.error('Project loading failed:', error);

    if (container) {
      container.textContent = 'Could not load projects.';
    }

    showToast(error.message || 'Could not load projects.', 'error');
    return [];
  }
}

export function openProjectFormModal(project = null) {
  const auth = getAuthState();

  if (!auth.isStaff) {
    showToast('Only administrators can manage projects.', 'error');
    return;
  }

  const modal = document.getElementById('project-modal');
  const form = document.getElementById('project-form');

  if (!modal || !form) {
    showToast('Project form is unavailable.', 'error');
    return;
  }

  editingProjectId = project?.id || null;

  form.reset();

  const idInput = document.getElementById('project-id');
  const titleInput = document.getElementById('project-title');
  const descriptionInput = document.getElementById('project-description');
  const urlInput = document.getElementById('project-url');

  if (idInput) idInput.value = project?.id || '';
  if (titleInput) titleInput.value = project?.title || '';
  if (descriptionInput) {
    descriptionInput.value = project?.description || '';
  }
  if (urlInput) urlInput.value = project?.url || '';

  modal.hidden = false;
  modal.classList.add('open');
}

function closeProjectFormModal() {
  const modal = document.getElementById('project-modal');

  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }

  editingProjectId = null;
}

async function saveProject(event) {
  event.preventDefault();

  const auth = getAuthState();

  if (!auth.isStaff) {
    showToast('Only administrators can manage projects.', 'error');
    return;
  }

  const titleInput = document.getElementById('project-title');
  const descriptionInput = document.getElementById('project-description');
  const urlInput = document.getElementById('project-url');

  const title = titleInput?.value.trim() || '';
  const description = descriptionInput?.value.trim() || '';
  const url = urlInput?.value.trim() || '';

  if (title.length < 2 || description.length < 5) {
    showToast('Please enter a title and a longer description.', 'warning');
    return;
  }

  if (url && !/^https?:\/\//i.test(url)) {
    showToast('Project links must start with http:// or https://.', 'warning');
    return;
  }

  // Only columns that actually exist in the projects table.
  const projectData = {
    title,
    description,
    url: url || null
  };

  try {
    let result;

    if (editingProjectId) {
      result = await getSupabase()
        .from('projects')
        .update(projectData)
        .eq('id', editingProjectId);
    } else {
      result = await getSupabase()
        .from('projects')
        .insert({
          ...projectData,
          created_by: auth.user.id
        });
    }

    if (result.error) throw result.error;

    showToast(
      editingProjectId ? 'Project updated!' : 'Project created!',
      'success'
    );

    closeProjectFormModal();
    await loadProjects();
  } catch (error) {
    console.error('Project save failed:', error);
    showToast(error.message || 'Could not save project.', 'error');
  }
}

export async function handleDeleteProject(projectId) {
  const auth = getAuthState();

  if (!auth.isStaff) {
    showToast('Only administrators can delete projects.', 'error');
    return;
  }

  const project = projects.find((item) => item.id === projectId);
  if (!project) return;

  const confirmed = window.confirm(
    `Delete "${project.title}"? This cannot be undone.`
  );

  if (!confirmed) return;

  try {
    const { error } = await getSupabase()
      .from('projects')
      .delete()
      .eq('id', projectId);

    if (error) throw error;

    showToast('Project deleted.', 'success');
    await loadProjects();
  } catch (error) {
    console.error('Project deletion failed:', error);
    showToast(error.message || 'Could not delete project.', 'error');
  }
}

export function initializeProjects() {
  document.getElementById('add-project-btn')
    ?.addEventListener('click', () => openProjectFormModal());

  document.getElementById('project-form')
    ?.addEventListener('submit', saveProject);

  document.getElementById('project-search')
    ?.addEventListener('input', renderProjects);

  document.getElementById('project-modal')
    ?.addEventListener('click', (event) => {
      if (event.target.id === 'project-modal') {
        closeProjectFormModal();
      }
    });

  loadProjects();
}
