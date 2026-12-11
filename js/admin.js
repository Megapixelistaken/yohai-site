
/**
 * Yohai Is a Dev
 * Admin Dashboard
 *
 * Database columns used here match supabase-setup.sql:
 * - projects: id, title, description, url, created_by, created_at
 * - community_posts: id, body, author_id, created_at
 * - site_links: id, title, description, url, created_by, created_at
 * - profiles: id, username, role, is_banned, created_at
 */

import { getSupabase } from './supabase-client.js';
import { getAuthState } from './auth.js';
import { showToast } from './notifications.js';
import { loadProjects } from './projects.js';
import { loadCommunityPosts } from './community.js';

let adminInitialized = false;
let activeRequests = new Set();

function element(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const target = element(id);
  if (target) target.textContent = String(value ?? '');
}

function showLoading(container, message = 'Loading...') {
  if (!container) return;
  container.replaceChildren();
  const status = document.createElement('p');
  status.className = 'empty-state';
  status.textContent = message;
  container.appendChild(status);
}

function showEmpty(container, message) {
  if (!container) return;
  container.replaceChildren();
  const empty = document.createElement('p');
  empty.className = 'empty-state';
  empty.textContent = message;
  container.appendChild(empty);
}

function makeText(tag, value, className = '') {
  const node = document.createElement(tag);
  node.textContent = String(value ?? '');
  if (className) node.className = className;
  return node;
}

function makeButton(label, onClick, className = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (className) button.className = className;
  button.addEventListener('click', onClick);
  return button;
}

function requireStaff() {
  const auth = getAuthState();

  if (!auth?.isStaff) {
    showToast('Admin access required.', 'error');
    return false;
  }

  return true;
}

function setBusy(key, busy) {
  if (busy) activeRequests.add(key);
  else activeRequests.delete(key);
}

function isBusy(key) {
  return activeRequests.has(key);
}

export function switchAdminTab(tabName) {
  if (!requireStaff()) return;

  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    const active = button.dataset.adminTab === tabName;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.admin-tab-panel').forEach((panel) => {
    const active = panel.id === `admin-tab-${tabName}`;
    panel.hidden = !active;
    panel.classList.toggle('active', active);
  });

  if (tabName === 'overview') refreshAdminDashboard();
  if (tabName === 'projects') loadAdminProjects();
  if (tabName === 'users') loadAdminUsers();
  if (tabName === 'posts') loadAdminPosts();
  if (tabName === 'messages') loadContactMessages();
  if (tabName === 'settings') loadGlobalSiteSettings();
}

export async function refreshAdminDashboard() {
  if (!requireStaff()) return;

  try {
    const supabase = getSupabase();
    const [users, projects, posts] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('community_posts').select('id', { count: 'exact', head: true })
    ]);

    const firstError = users.error || projects.error || posts.error;
    if (firstError) throw firstError;

    setText('admin-total-users', users.count ?? 0);
    setText('admin-total-projects', projects.count ?? 0);
    setText('admin-total-posts', posts.count ?? 0);
  } catch (error) {
    console.error('Admin dashboard error:', error);
    showToast(error.message || 'Could not load dashboard statistics.', 'error');
  }
}

export async function loadAdminProjects() {
  if (!requireStaff()) return;

  const container = element('admin-projects-list');
  if (!container) return;

  showLoading(container);

  try {
    const { data, error } = await getSupabase()
      .from('projects')
      .select('id, title, description, url, created_by, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data?.length) {
      showEmpty(container, 'No projects have been published yet.');
      return;
    }

    container.replaceChildren();

    data.forEach((project) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      details.append(
        makeText('strong', project.title || 'Untitled project'),
        makeText('span', project.description || 'No description provided.')
      );

      if (project.url) {
        const link = document.createElement('a');
        link.href = project.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Open project';
        details.appendChild(link);
      }

      const deleteButton = makeButton('Delete', async () => {
        const confirmed = window.confirm(
          `Delete "${project.title || 'this project'}"? This cannot be undone.`
        );
        if (!confirmed) return;

        deleteButton.disabled = true;
        try {
          const { error: deleteError } = await getSupabase()
            .from('projects')
            .delete()
            .eq('id', project.id);

          if (deleteError) throw deleteError;

          showToast('Project deleted.', 'success');
          await Promise.all([
            loadAdminProjects(),
            loadProjects(),
            refreshAdminDashboard()
          ]);
        } catch (error) {
          console.error('Project deletion failed:', error);
          showToast(error.message || 'Could not delete project.', 'error');
          deleteButton.disabled = false;
        }
      });

      row.append(details, deleteButton);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin projects error:', error);
    showEmpty(container, error.message || 'Could not load admin projects.');
    showToast(error.message || 'Could not load admin projects.', 'error');
  }
}

export async function loadAdminUsers() {
  if (!requireStaff()) return;

  const container = element('admin-users-list');
  if (!container) return;

  showLoading(container);

  try {
    const { data, error } = await getSupabase()
      .from('profiles')
      .select('id, username, role, is_banned, created_at')
      .order('username', { ascending: true });

    if (error) throw error;

    if (!data?.length) {
      showEmpty(container, 'No users found.');
      return;
    }

    container.replaceChildren();

    data.forEach((user) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      details.append(
        makeText('strong', user.username || 'Unnamed user'),
        makeText(
          'span',
          `${user.role || 'user'}${user.is_banned ? ' · Banned' : ''}`
        )
      );
      row.appendChild(details);

      const auth = getAuthState();

      if (auth.isOwner && user.role !== 'owner') {
        const roleButton = makeButton(
          user.role === 'admin' ? 'Remove admin' : 'Make admin',
          async () => {
            const changed = await callManageAdmin(
              user.id,
              user.role !== 'admin'
            );
            if (changed) await loadAdminUsers();
          }
        );
        row.appendChild(roleButton);

        const banButton = makeButton(
          user.is_banned ? 'Unban user' : 'Ban user',
          async () => {
            const action = user.is_banned ? 'unban' : 'ban';
            const confirmed = window.confirm(
              `${action === 'ban' ? 'Ban' : 'Unban'} ${user.username || 'this user'}?`
            );
            if (!confirmed) return;

            const changed = await callManageBan(user.id, !user.is_banned);
            if (changed) await loadAdminUsers();
          }
        );
        row.appendChild(banButton);
      }

      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin users error:', error);
    showEmpty(container, error.message || 'Could not load users.');
    showToast(error.message || 'Could not load users.', 'error');
  }
}

export async function callManageAdmin(targetUserId, makeAdmin) {
  if (!getAuthState()?.isOwner) {
    showToast('Only the owner can manage administrators.', 'error');
    return false;
  }

  if (isBusy(`role:${targetUserId}`)) return false;
  setBusy(`role:${targetUserId}`, true);

  try {
    const { error } = await getSupabase().rpc('manage_admin', {
      target_user: targetUserId,
      make_admin: Boolean(makeAdmin)
    });

    if (error) throw error;

    showToast(
      makeAdmin ? 'Administrator added.' : 'Administrator removed.',
      'success'
    );
    return true;
  } catch (error) {
    console.error('Admin role update failed:', error);
    showToast(error.message || 'Could not update user role.', 'error');
    return false;
  } finally {
    setBusy(`role:${targetUserId}`, false);
  }
}

export async function callManageBan(targetUserId, ban) {
  if (!getAuthState()?.isOwner) {
    showToast('Only the owner can manage user bans.', 'error');
    return false;
  }

  if (isBusy(`ban:${targetUserId}`)) return false;
  setBusy(`ban:${targetUserId}`, true);

  try {
    const { error } = await getSupabase().rpc('manage_ban', {
      target_user: targetUserId,
      ban: Boolean(ban)
    });

    if (error) throw error;

    showToast(ban ? 'User banned.' : 'User unbanned.', 'success');
    return true;
  } catch (error) {
    console.error('User ban update failed:', error);
    showToast(error.message || 'Could not update user status.', 'error');
    return false;
  } finally {
    setBusy(`ban:${targetUserId}`, false);
  }
}

export async function loadAdminPosts() {
  if (!requireStaff()) return;

  const container = element('admin-posts-list');
  if (!container) return;

  showLoading(container);

  try {
    const { data, error } = await getSupabase()
      .from('community_posts')
      .select('id, body, author_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data?.length) {
      showEmpty(container, 'No community posts yet.');
      return;
    }

    container.replaceChildren();

    data.forEach((post) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      details.append(
        makeText('p', post.body || ''),
        makeText(
          'small',
          post.created_at
            ? new Date(post.created_at).toLocaleString()
            : ''
        )
      );

      const deleteButton = makeButton('Delete', async () => {
        if (!window.confirm('Delete this community post?')) return;

        deleteButton.disabled = true;
        try {
          const { error: deleteError } = await getSupabase()
            .from('community_posts')
            .delete()
            .eq('id', post.id);

          if (deleteError) throw deleteError;

          showToast('Post deleted.', 'success');
          await Promise.all([
            loadAdminPosts(),
            loadCommunityPosts(),
            refreshAdminDashboard()
          ]);
        } catch (error) {
          console.error('Post deletion failed:', error);
          showToast(error.message || 'Could not delete post.', 'error');
          deleteButton.disabled = false;
        }
      });

      row.append(details, deleteButton);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin posts error:', error);
    showEmpty(container, error.message || 'Could not load admin posts.');
    showToast(error.message || 'Could not load admin posts.', 'error');
  }
}

export async function loadGlobalSiteSettings() {
  if (!requireStaff()) return;

  try {
    const { data, error } = await getSupabase()
      .from('site_links')
      .select('id, title, description')
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    // Keep the existing form IDs, but map them to the real DB column names.
    const titleInput = element('site-title-input');
    const descriptionInput = element('site-description-input');

    if (titleInput) titleInput.value = data?.title || '';
    if (descriptionInput) descriptionInput.value = data?.description || '';
  } catch (error) {
    console.error('Site settings loading failed:', error);
    showToast(error.message || 'Could not load site settings.', 'error');
  }
}

async function saveGlobalSiteSettings(event) {
  event.preventDefault();
  if (!requireStaff()) return;

  const title = element('site-title-input')?.value.trim() || '';
  const description =
    element('site-description-input')?.value.trim() || '';

  if (!title) {
    showToast('Site title cannot be empty.', 'warning');
    return;
  }

  try {
    const supabase = getSupabase();
    const { data: existing, error: readError } = await supabase
      .from('site_links')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (readError) throw readError;

    const values = { title, description };
    const result = existing
      ? await supabase.from('site_links').update(values).eq('id', existing.id)
      : await supabase.from('site_links').insert(values);

    if (result.error) throw result.error;

    showToast('Site settings saved.', 'success');
  } catch (error) {
    console.error('Site settings save failed:', error);
    showToast(error.message || 'Could not save site settings.', 'error');
  }
}

export function initializeAdmin() {
  if (adminInitialized) return;
  adminInitialized = true;

  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      switchAdminTab(button.dataset.adminTab);
    });
  });

  element('site-settings-form')
    ?.addEventListener('submit', saveGlobalSiteSettings);

  element('refresh-contact-messages-btn')
    ?.addEventListener('click', loadContactMessages);

  if (getAuthState()?.isStaff) {
    refreshAdminDashboard();
  }
}


export async function loadContactMessages() {
  if (!requireStaff()) return;

  const container = element('admin-contact-messages-list');
  if (!container) return;
  showLoading(container, 'Loading contact messages...');

  try {
    const { data, error } = await getSupabase()
      .from('contact_messages')
      .select('id, name, email, message, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!data?.length) {
      showEmpty(container, 'No contact messages yet.');
      return;
    }

    container.replaceChildren();
    data.forEach((message) => {
      const row = document.createElement('article');
      row.className = 'admin-list-row contact-message-row';

      const details = document.createElement('div');
      details.className = 'contact-message-details';
      details.append(
        makeText('strong', message.name || 'Anonymous'),
        makeText('a', message.email || '', 'contact-message-email'),
        makeText('p', message.message || ''),
        makeText('small', message.created_at ? new Date(message.created_at).toLocaleString() : '')
      );

      const emailLink = details.querySelector('a');
      if (emailLink) {
        emailLink.href = `mailto:${encodeURIComponent(message.email || '')}`;
      }

      const deleteButton = makeButton('Delete', async () => {
        if (!window.confirm('Delete this contact message?')) return;
        deleteButton.disabled = true;
        try {
          const { error: deleteError } = await getSupabase()
            .from('contact_messages')
            .delete()
            .eq('id', message.id);
          if (deleteError) throw deleteError;
          showToast('Message deleted.', 'success');
          await loadContactMessages();
        } catch (error) {
          console.error('Contact message deletion failed:', error);
          showToast(error.message || 'Could not delete message.', 'error');
          deleteButton.disabled = false;
        }
      }, 'btn btn-danger btn-sm');

      row.append(details, deleteButton);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Contact messages loading failed:', error);
    showEmpty(container, error.message || 'Could not load contact messages.');
    showToast(error.message || 'Could not load contact messages.', 'error');
  }
}
