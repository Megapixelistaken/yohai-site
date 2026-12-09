
/**
 * Yohai Is a Dev
 * Admin Dashboard
 */

import { getSupabase } from './supabase-client.js';
import { getAuthState } from './auth.js';
import { showToast } from './notifications.js';
import { loadProjects } from './projects.js';
import { loadCommunityPosts } from './community.js';

let adminInitialized = false;

function element(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const target = element(id);
  if (target) target.textContent = String(value);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}

function requireStaff() {
  const auth = getAuthState();

  if (!auth.isStaff) {
    showToast('Admin access required.', 'error');
    return false;
  }

  return true;
}

export function switchAdminTab(tabName) {
  if (!requireStaff()) return;

  document.querySelectorAll('[data-admin-tab]').forEach((button) => {
    const active = button.dataset.adminTab === tabName;
    button.classList.toggle('active', active);
  });

  document.querySelectorAll('.admin-tab-panel').forEach((panel) => {
    panel.hidden = panel.id !== `admin-tab-${tabName}`;
    panel.classList.toggle(
      'active',
      panel.id === `admin-tab-${tabName}`
    );
  });

  if (tabName === 'overview') refreshAdminDashboard();
  if (tabName === 'projects') loadAdminProjects();
  if (tabName === 'users') loadAdminUsers();
  if (tabName === 'posts') loadAdminPosts();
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

    if (users.error) throw users.error;
    if (projects.error) throw projects.error;
    if (posts.error) throw posts.error;

    setText('admin-total-users', users.count ?? 0);
    setText('admin-total-projects', projects.count ?? 0);
    setText('admin-total-posts', posts.count ?? 0);
  } catch (error) {
    console.error('Admin dashboard error:', error);
    showToast('Could not load dashboard statistics.', 'error');
  }
}

export async function loadAdminProjects() {
  if (!requireStaff()) return;

  const container = element('admin-projects-list');
  if (!container) return;

  try {
    const { data, error } = await getSupabase()
      .from('projects')
      .select('id, title, category, user_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    container.replaceChildren();

    (data || []).forEach((project) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = project.title || 'Untitled';

      const category = document.createElement('span');
      category.textContent = project.category || 'Other';

      details.append(title, category);

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';

      deleteButton.addEventListener('click', async () => {
        if (!window.confirm(`Delete "${project.title}"?`)) return;

        const { error: deleteError } = await getSupabase()
          .from('projects')
          .delete()
          .eq('id', project.id);

        if (deleteError) {
          showToast(deleteError.message, 'error');
          return;
        }

        showToast('Project deleted.', 'success');
        await loadAdminProjects();
        await loadProjects();
        await refreshAdminDashboard();
      });

      row.append(details, deleteButton);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin projects error:', error);
    showToast('Could not load admin projects.', 'error');
  }
}

export async function loadAdminUsers() {
  if (!requireStaff()) return;

  const container = element('admin-users-list');
  if (!container) return;

  try {
    const { data, error } = await getSupabase()
      .from('profiles')
      .select('id, username, role')
      .order('username');

    if (error) throw error;

    container.replaceChildren();

    (data || []).forEach((user) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const details = document.createElement('div');
      const username = document.createElement('strong');
      username.textContent = user.username || 'Unnamed User';

      const role = document.createElement('span');
      role.textContent = user.role || 'user';

      details.append(username, role);
      row.appendChild(details);

      if (getAuthState().isOwner && user.role !== 'owner') {
        const roleButton = document.createElement('button');
        roleButton.type = 'button';
        roleButton.textContent =
          user.role === 'admin' ? 'Remove Admin' : 'Make Admin';

        roleButton.addEventListener('click', async () => {
          await callManageAdmin(
            user.id,
            user.role !== 'admin'
          );

          await loadAdminUsers();
        });

        row.appendChild(roleButton);
      }

      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin users error:', error);
    showToast('Could not load users.', 'error');
  }
}

export async function callManageAdmin(targetUserId, makeAdmin) {
  if (!getAuthState().isOwner) {
    showToast('Only the owner can manage administrators.', 'error');
    return false;
  }

  try {
    const { error } = await getSupabase().rpc('manage_admin', {
      target_user: targetUserId,
      make_admin: makeAdmin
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
  }
}

export async function callManageBan(targetUserId, ban) {
  if (!getAuthState().isOwner) {
    showToast('Only the owner can manage bans.', 'error');
    return false;
  }

  try {
    const { error } = await getSupabase().rpc('manage_ban', {
      target_user: targetUserId,
      ban
    });

    if (error) throw error;

    showToast(
      ban ? 'User banned.' : 'User unbanned.',
      'success'
    );

    return true;
  } catch (error) {
    console.error('User ban update failed:', error);
    showToast(error.message || 'Could not update user status.', 'error');
    return false;
  }
}

export async function loadAdminPosts() {
  if (!requireStaff()) return;

  const container = element('admin-posts-list');
  if (!container) return;

  try {
    const { data, error } = await getSupabase()
      .from('community_posts')
      .select('id, content, user_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    container.replaceChildren();

    (data || []).forEach((post) => {
      const row = document.createElement('div');
      row.className = 'admin-list-row';

      const content = document.createElement('p');
      content.textContent = post.content || '';

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.textContent = 'Delete';

      deleteButton.addEventListener('click', async () => {
        if (!window.confirm('Delete this post?')) return;

        const { error: deleteError } = await getSupabase()
          .from('community_posts')
          .delete()
          .eq('id', post.id);

        if (deleteError) {
          showToast(deleteError.message, 'error');
          return;
        }

        showToast('Post deleted.', 'success');
        await loadAdminPosts();
        await loadCommunityPosts();
        await refreshAdminDashboard();
      });

      row.append(content, deleteButton);
      container.appendChild(row);
    });
  } catch (error) {
    console.error('Admin posts error:', error);
    showToast('Could not load admin posts.', 'error');
  }
}

export async function loadGlobalSiteSettings() {
  if (!requireStaff()) return;

  try {
    const { data, error } = await getSupabase()
      .from('site_links')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (data) {
      if (element('site-title-input')) {
        element('site-title-input').value = data.site_title || '';
      }

      if (element('site-description-input')) {
        element('site-description-input').value =
          data.site_description || '';
      }
    }
  } catch (error) {
    console.error('Site settings loading failed:', error);
    showToast('Could not load site settings.', 'error');
  }
}

async function saveGlobalSiteSettings(event) {
  event.preventDefault();

  if (!requireStaff()) return;

  const siteTitle = element('site-title-input')?.value.trim() || '';
  const siteDescription =
    element('site-description-input')?.value.trim() || '';

  if (!siteTitle) {
    showToast('Site title cannot be empty.', 'warning');
    return;
  }

  try {
    const { data: existing, error: readError } = await getSupabase()
      .from('site_links')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (readError) throw readError;

    const settings = {
      site_title: siteTitle,
      site_description: siteDescription
    };

    const result = existing
      ? await getSupabase()
          .from('site_links')
          .update(settings)
          .eq('id', existing.id)
      : await getSupabase()
          .from('site_links')
          .insert(settings);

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

  if (getAuthState().isStaff) {
    refreshAdminDashboard();
  }
}
