
/**
 * Yohai Is a Dev
 * Projects Management
 */

import { getSupabase } from './supabase-client.js';
import { getAuthState } from './auth.js';
import { showToast } from './notifications.js';

let projects = [];
let editingProjectId = null;

const PROJECT_CATEGORIES = [
  'Website',
  'Game',
  'App',
  'Tool',
  'Other'
];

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
  const title = escapeHTML(project.title);
  const description = escapeHTML(project.description);
  const category = escapeHTML(project.category || 'Other');
  const url = String(project.url || '').trim();

  const safeUrl = /^https?:\/\//i.test(url) ? url : '';

  const card = document.createElement('article');
  card.className = 'project-card';

  const heading = document.createElement('h3');
  heading.textContent = title;

  const descriptionElement = document.createElement('p');
  descriptionElement.textContent = description;

  const categoryElement = document.createElement('span');
  categoryElement.className = 'badge';
  categoryElement.textContent = category;

  card.append(heading, descriptionElement, categoryElement);

  if (safeUrl) {
    const link = document.createElement('a');
    link.href = safeUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Open Project';
    card.appendChild(link);
  }

  const auth = getAuthState();

  if (
    auth.isStaff ||
    (auth.user && project.user_id === auth.user.id)
  ) {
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

export function renderProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  const search = (
    document.getElementById('project-search')?.value || ''
  ).trim().toLowerCase();

  const category = (
    document.getElementById('project-category-filter')?.value || ''
  );

  const filtered = projects.filter((project) => {
    const matchesSearch =
      String(project.title || '').toLowerCase().includes(search) ||
      String(project.description || '').toLowerCase().includes(search);

    const matchesCategory =
      !category || category === 'all' ||
      project.category === category;

    return matchesSearch && matchesCategory;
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
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    projects = data || [];
    renderProjects();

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

    showToast('Could not load projects.', 'error');
    return [];
  }
}

export function openProjectFormModal(project = null) {
  const modal = document.getElementById('project-modal');
  const form = document.getElementById('project-form');

  if (!modal || !form) {
    showToast('Project form is unavailable.', 'error');
    return;
  }

  editingProjectId = project?.id || null;

  form.reset();

  document.getElementById('project-id').value =
    project?.id || '';

  document.getElementById('project-title').value =
    project?.title || '';

  document.getElementById('project-description').value =
    project?.description || '';

  document.getElementById('project-url').value =
    project?.url || '';

  document.getElementById('project-category').value =
    project?.category || 'Other';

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

  if (!auth.isLoggedIn) {
    showToast('Please sign in first.', 'warning');
    return;
  }

  const title = document.getElementById('project-title').value.trim();
  const description = document
    .getElementById('project-description').value.trim();

  const url = document.getElementById('project-url').value.trim();

  const category = document
    .getElementById('project-category').value;

  if (title.length < 2 || description.length < 5) {
    showToast('Please enter a title and a longer description.', 'warning');
    return;
  }

  if (!PROJECT_CATEGORIES.includes(category)) {
    showToast('Choose a valid project category.', 'warning');
    return;
  }

  if (url && !/^https?:\/\//i.test(url)) {
    showToast('Project links must start with http:// or https://.', 'warning');
    return;
  }

  const projectData = {
    title,
    description,
    url: url || null,
    category
  };

  try {
    let result;

    if (editingProjectId) {
      result = await getSupabase()
        .from('projects')
        .update(projectData)
        .eq('id', editingProjectId)
        .select()
        .single();
    } else {
      result = await getSupabase()
        .from('projects')
        .insert({
          ...projectData,
          user_id: auth.user.id
        })
        .select()
        .single();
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

  const project = projects.find((item) => item.id === projectId);

  if (!project) return;

  if (
    !auth.isStaff &&
    (!auth.user || project.user_id !== auth.user.id)
  ) {
    showToast('You cannot delete this project.', 'error');
    return;
  }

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

  document.getElementById('project-category-filter')
    ?.addEventListener('change', renderProjects);

  document.getElementById('project-modal')
    ?.addEventListener('click', (event) => {
      if (event.target.id === 'project-modal') {
        closeProjectFormModal();
      }
    });

  loadProjects();
}
