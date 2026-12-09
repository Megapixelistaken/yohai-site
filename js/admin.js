// ==========================================================================
// ADMIN & OWNER COMMAND CENTER
// ==========================================================================

import { getSupabase, isSupabaseConfigured } from './supabase-client.js';
import { getAuthState, isStaff, isOwner } from './auth.js';
import {
  getCachedProjects,
  loadProjects,
  openProjectFormModal,
  handleDeleteProject,
  setAllowUserSuggestions
} from './projects.js';
import { getCachedPosts, loadCommunityPosts, handleDeletePost } from './community.js';
import { showToast, showConfirmDialog, escapeHtml, formatRelativeDate } from './notifications.js';

let allProfiles = [];
let siteLinks = [];

export async function loadGlobalSiteSettings() {
  const supabase = getSupabase();
  const cfg = window.APP_CONFIG || {};

  let title = cfg.DEFAULT_SITE_TITLE || 'Yohai Is a Dev';
  let description =
    cfg.DEFAULT_SITE_DESCRIPTION ||
    'A place for projects, experiments, games and things worth sharing.';
  let allowSuggestions = false;
  let maintenanceMode = false;

  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_links')
        .select('id, title, description, url, created_by, created_at')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        siteLinks = data;

        const configRow = data.find((row) => row.url === 'config://site-settings');
        if (configRow) {
          title = configRow.title || title;
          try {
            const parsed = JSON.parse(configRow.description || '{}');
            if (parsed.description) description = parsed.description;
            allowSuggestions = Boolean(parsed.allowSuggestions);
            maintenanceMode = Boolean(parsed.maintenanceMode);
          } catch {
            description = configRow.description || description;
          }
        }
      }
    } catch (err) {
      console.warn('Could not load site_links config:', err.message);
    }
  }

  // Apply to DOM
  document.title = `${title} — Developer Platform`;
  const heroTitle = document.getElementById('hero-site-title');
  const heroDesc = document.getElementById('hero-site-description');
  if (heroTitle) heroTitle.textContent = title;
  if (heroDesc) heroDesc.textContent = description;

  const maintBanner = document.getElementById('maintenance-banner');
  if (maintenanceMode) {
    maintBanner?.classList.remove('hidden');
  } else {
    maintBanner?.classList.add('hidden');
  }

  setAllowUserSuggestions(allowSuggestions);

  // Populate Admin Form inputs if present
  const titleInput = document.getElementById('setting-site-title');
  const descInput = document.getElementById('setting-site-desc');
  const suggCheckbox = document.getElementById('setting-allow-suggestions');
  const maintCheckbox = document.getElementById('setting-maintenance-mode');

  if (titleInput) titleInput.value = title;
  if (descInput) descInput.value = description;
  if (suggCheckbox) suggCheckbox.checked = allowSuggestions;
  if (maintCheckbox) maintCheckbox.checked = maintenanceMode;
}

export async function refreshAdminDashboard() {
  const unauthBox = document.getElementById('admin-unauthorized-state');
  const workspace = document.getElementById('admin-workspace');
  const rolePill = document.getElementById('admin-panel-role-pill');
  const auth = getAuthState();

  if (!isStaff()) {
    unauthBox?.classList.remove('hidden');
    workspace?.classList.add('hidden');
    return;
  }

  unauthBox?.classList.add('hidden');
  workspace?.classList.remove('hidden');

  if (rolePill) {
    rolePill.textContent = auth.role.toUpperCase();
    rolePill.className = `role-badge role-${auth.role}`;
  }

  // Show/hide Owner-only tabs
  document.querySelectorAll('.owner-only-tab').forEach((btn) => {
    btn.classList.toggle('hidden', !isOwner());
  });

  await loadAllProfiles();
  await loadGlobalSiteSettings();
  renderAdminOverview();
  renderAdminProjectsTable();
  renderAdminUsersTable();
  renderAdminRolesTable();
  renderAdminBansTable();
  renderAdminPostsTable();
  renderAdminSuggestionsList();
}

export async function loadAllProfiles() {
  const supabase = getSupabase();
  if (!isSupabaseConfigured() || !supabase) return [];

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, role, is_banned, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    allProfiles = data || [];

    const homeUsersStat = document.getElementById('home-stat-users');
    if (homeUsersStat) homeUsersStat.textContent = allProfiles.length;

    return allProfiles;
  } catch (err) {
    console.error('Error loading profiles:', err.message);
    return [];
  }
}

function renderAdminOverview() {
  const projects = getCachedProjects();
  const posts = getCachedPosts();
  const bannedCount = allProfiles.filter((u) => u.is_banned).length;

  document.getElementById('admin-stat-users').textContent = allProfiles.length;
  document.getElementById('admin-stat-projects').textContent = projects.length;
  document.getElementById('admin-stat-posts').textContent = posts.length;
  document.getElementById('admin-stat-banned').textContent = bannedCount;

  const activityBox = document.getElementById('admin-recent-activity');
  if (!activityBox) return;

  const events = [
    ...projects.slice(0, 3).map((p) => ({
      type: 'PROJECT',
      text: `Project "${p.title}" deployed`,
      time: p.created_at
    })),
    ...posts.slice(0, 3).map((post) => ({
      type: 'POST',
      text: `Community post: "${(post.body || '').slice(0, 50)}..."`,
      time: post.created_at
    })),
    ...allProfiles.slice(0, 3).map((u) => ({
      type: 'USER',
      text: `Developer "${u.username}" joined (${u.role})`,
      time: u.created_at
    }))
  ]
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 6);

  if (events.length === 0) {
    activityBox.innerHTML = `<p class="text-muted">No recent activity records found.</p>`;
    return;
  }

  activityBox.innerHTML = events
    .map(
      (ev) => `
      <div class="compact-row-card">
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="project-tag">${ev.type}</span>
          <span>${escapeHtml(ev.text)}</span>
        </div>
        <span class="mono-xs text-muted">${formatRelativeDate(ev.time)}</span>
      </div>`
    )
    .join('');
}

function renderAdminProjectsTable() {
  const tbody = document.getElementById('admin-projects-tbody');
  if (!tbody) return;

  const projects = getCachedProjects();
  if (projects.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-muted">No projects in database.</td></tr>`;
    return;
  }

  tbody.innerHTML = projects
    .map((p) => {
      const creator = allProfiles.find((u) => u.id === p.created_by)?.username || 'Staff';
      return `
        <tr>
          <td><strong>${escapeHtml(p.title)}</strong></td>
          <td><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="neon-link mono-xs">${escapeHtml(p.url.slice(0, 34))}...</a></td>
          <td>${escapeHtml(creator)}</td>
          <td class="mono-xs text-muted">${formatRelativeDate(p.created_at)}</td>
          <td>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-sm" data-admin-edit-proj="${escapeHtml(p.id)}">Edit</button>
              <button class="btn btn-danger btn-sm" data-admin-del-proj="${escapeHtml(p.id)}">Delete</button>
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

function renderAdminUsersTable() {
  const tbody = document.getElementById('admin-users-tbody');
  if (!tbody) return;

  const query = (document.getElementById('admin-users-search')?.value || '').trim().toLowerCase();
  const filtered = allProfiles.filter(
    (u) =>
      !query ||
      (u.username || '').toLowerCase().includes(query) ||
      (u.role || '').toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-muted">No users found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (u) => `
      <tr>
        <td><strong>${escapeHtml(u.username || 'Unnamed')}</strong></td>
        <td><span class="role-badge role-${escapeHtml(u.role)}">${escapeHtml(u.role)}</span></td>
        <td>${u.is_banned ? '<span class="mono-xs red">BANNED</span>' : '<span class="mono-xs text-green">ACTIVE</span>'}</td>
        <td class="mono-xs text-muted">${formatRelativeDate(u.created_at)}</td>
        <td class="mono-xs text-muted">${escapeHtml(u.id.slice(0, 8))}...</td>
      </tr>`
    )
    .join('');
}

function renderAdminRolesTable() {
  const tbody = document.getElementById('admin-roles-tbody');
  if (!tbody) return;

  if (!isOwner()) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-muted">Owner access required.</td></tr>`;
    return;
  }

  tbody.innerHTML = allProfiles
    .map((u) => {
      const isTargetOwner = u.role === 'owner';
      const isTargetAdmin = u.role === 'admin';

      let actionHtml = `<span class="mono-xs text-muted">Immutable Owner</span>`;
      if (!isTargetOwner) {
        actionHtml = isTargetAdmin
          ? `<button class="btn btn-danger btn-sm" data-toggle-admin="${escapeHtml(u.id)}" data-make-admin="false">Remove Admin</button>`
          : `<button class="btn btn-primary btn-sm" data-toggle-admin="${escapeHtml(u.id)}" data-make-admin="true">Promote to Admin</button>`;
      }

      return `
        <tr>
          <td><strong>${escapeHtml(u.username)}</strong></td>
          <td><span class="role-badge role-${escapeHtml(u.role)}">${escapeHtml(u.role)}</span></td>
          <td class="mono-xs text-muted">${escapeHtml(u.id)}</td>
          <td>${actionHtml}</td>
        </tr>`;
    })
    .join('');
}

function renderAdminBansTable() {
  const tbody = document.getElementById('admin-bans-tbody');
  if (!tbody) return;

  const currentAuth = getAuthState();
  const owner = isOwner();

  tbody.innerHTML = allProfiles
    .map((u) => {
      const isSelf = currentAuth.user && currentAuth.user.id === u.id;
      const isTargetOwner = u.role === 'owner';
      const isTargetAdmin = u.role === 'admin';

      // Admins can only ban/unban regular users; Owner can ban/unban anyone except self/owner
      const canModifyBan = !isSelf && !isTargetOwner && (owner || !isTargetAdmin);

      let actionBtn = `<span class="mono-xs text-muted">Protected</span>`;
      if (canModifyBan) {
        actionBtn = u.is_banned
          ? `<button class="btn btn-secondary btn-sm" data-toggle-ban="${escapeHtml(u.id)}" data-ban-state="false">Unban User</button>`
          : `<button class="btn btn-danger btn-sm" data-toggle-ban="${escapeHtml(u.id)}" data-ban-state="true">Ban User</button>`;
      }

      return `
        <tr>
          <td><strong>${escapeHtml(u.username)}</strong></td>
          <td><span class="role-badge role-${escapeHtml(u.role)}">${escapeHtml(u.role)}</span></td>
          <td>${u.is_banned ? '<span class="mono-xs red">BANNED</span>' : '<span class="mono-xs text-green">CLEAN</span>'}</td>
          <td>${actionBtn}</td>
        </tr>`;
    })
    .join('');
}

function renderAdminPostsTable() {
  const tbody = document.getElementById('admin-posts-tbody');
  if (!tbody) return;

  const posts = getCachedPosts();
  if (posts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-muted">No community posts.</td></tr>`;
    return;
  }

  tbody.innerHTML = posts
    .map((post) => {
      const author = allProfiles.find((u) => u.id === post.author_id)?.username || 'Developer';
      return `
        <tr>
          <td><strong>${escapeHtml(author)}</strong></td>
          <td>${escapeHtml((post.body || '').slice(0, 70))}${(post.body || '').length > 70 ? '...' : ''}</td>
          <td class="mono-xs text-muted">${formatRelativeDate(post.created_at)}</td>
          <td>
            <button class="btn btn-danger btn-sm" data-admin-del-post="${escapeHtml(post.id)}">Delete</button>
          </td>
        </tr>`;
    })
    .join('');
}

function renderAdminSuggestionsList() {
  const container = document.getElementById('admin-suggestions-list');
  if (!container) return;

  const suggestions = siteLinks.filter((item) => item.url !== 'config://site-settings');
  if (suggestions.length === 0) {
    container.innerHTML = `<p class="text-muted">No user project suggestions submitted yet.</p>`;
    return;
  }

  container.innerHTML = suggestions
    .map(
      (s) => `
      <div class="compact-row-card">
        <div>
          <strong>${escapeHtml(s.title)}</strong>
          <p class="text-muted" style="font-size:0.84rem;">${escapeHtml(s.description || '')}</p>
          <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="mono-xs neon-link">${escapeHtml(s.url)}</a>
        </div>
        <button class="btn btn-danger btn-sm" data-del-suggestion="${escapeHtml(s.id)}">Remove</button>
      </div>`
    )
    .join('');
}

export function initAdminModule() {
  // Internal Admin Tab Navigation
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.adminTab;
      document.querySelectorAll('.admin-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      document.querySelectorAll('.admin-tab-panel').forEach((panel) => {
        panel.classList.add('hidden');
        panel.classList.remove('active');
      });

      const activePanel = document.getElementById(`admin-tab-${targetTab}`);
      activePanel?.classList.remove('hidden');
      activePanel?.classList.add('active');
    });
  });

  document.getElementById('admin-new-project-btn')?.addEventListener('click', () => {
    openProjectFormModal('project');
  });

  document.getElementById('admin-users-search')?.addEventListener('input', renderAdminUsersTable);

  // Save Site Settings (Owner Only -> stored in site_links with url='config://site-settings')
  document.getElementById('admin-site-settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isOwner()) {
      showToast('Only the Owner can update global site settings.', 'error');
      return;
    }

    const supabase = getSupabase();
    const auth = getAuthState();
    const title = document.getElementById('setting-site-title').value.trim();
    const description = document.getElementById('setting-site-desc').value.trim();
    const allowSuggestions = document.getElementById('setting-allow-suggestions').checked;
    const maintenanceMode = document.getElementById('setting-maintenance-mode').checked;

    const payloadDesc = JSON.stringify({
      description,
      allowSuggestions,
      maintenanceMode
    });

    try {
      const existing = siteLinks.find((row) => row.url === 'config://site-settings');
      if (existing) {
        const { error } = await supabase
          .from('site_links')
          .update({ title, description: payloadDesc })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('site_links').insert({
          title,
          description: payloadDesc,
          url: 'config://site-settings',
          created_by: auth.user.id
        });
        if (error) throw error;
      }

      await loadGlobalSiteSettings();
      showToast('Global site settings updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save site settings.', 'error');
    }
  });

  // Delegated Admin Actions
  document.addEventListener('click', async (e) => {
    const supabase = getSupabase();

    // Edit Project
    const editProjBtn = e.target.closest('[data-admin-edit-proj]');
    if (editProjBtn) {
      const proj = getCachedProjects().find((p) => p.id === editProjBtn.dataset.adminEditProj);
      if (proj) openProjectFormModal('project', proj);
      return;
    }

    // Delete Project
    const delProjBtn = e.target.closest('[data-admin-del-proj]');
    if (delProjBtn) {
      const ok = await handleDeleteProject(delProjBtn.dataset.adminDelProj);
      if (ok) await refreshAdminDashboard();
      return;
    }

    // Delete Post
    const delPostBtn = e.target.closest('[data-admin-del-post]');
    if (delPostBtn) {
      const ok = await handleDeletePost(delPostBtn.dataset.adminDelPost);
      if (ok) await refreshAdminDashboard();
      return;
    }

    // Delete Suggestion
    const delSuggBtn = e.target.closest('[data-del-suggestion]');
    if (delSuggBtn) {
      try {
        const { error } = await supabase
          .from('site_links')
          .delete()
          .eq('id', delSuggBtn.dataset.delSuggestion);
        if (error) throw error;
        showToast('Suggestion removed.', 'success');
        await refreshAdminDashboard();
      } catch (err) {
        showToast(err.message || 'Failed to remove suggestion.', 'error');
      }
      return;
    }

    // Promote / Demote Admin (Owner Only RPC: manage_admin)
    const toggleAdminBtn = e.target.closest('[data-toggle-admin]');
    if (toggleAdminBtn) {
      if (!isOwner()) {
        showToast('Only the Owner can change Admin roles.', 'error');
        return;
      }

      const targetUserId = toggleAdminBtn.dataset.toggleAdmin;
      const makeAdmin = toggleAdminBtn.dataset.makeAdmin === 'true';

      const confirmed = await showConfirmDialog({
        title: makeAdmin ? 'Promote to Admin' : 'Revoke Admin Role',
        message: makeAdmin
          ? 'Grant Admin privileges to this developer?'
          : 'Remove Admin privileges and revert this user to standard User?',
        confirmText: makeAdmin ? 'Promote' : 'Revoke'
      });

      if (!confirmed) return;

      try {
        const { error } = await supabase.rpc('manage_admin', {
          target_user: targetUserId,
          make_admin: makeAdmin
        });
        if (error) throw error;

        showToast(makeAdmin ? 'User promoted to Admin!' : 'Admin privileges revoked.', 'success');
        await refreshAdminDashboard();
      } catch (err) {
        showToast(err.message || 'RPC manage_admin failed.', 'error');
      }
      return;
    }

    // Ban / Unban User (Staff RPC: manage_ban)
    const toggleBanBtn = e.target.closest('[data-toggle-ban]');
    if (toggleBanBtn) {
      if (!isStaff()) {
        showToast('Unauthorized action.', 'error');
        return;
      }

      const targetUserId = toggleBanBtn.dataset.toggleBan;
      const banState = toggleBanBtn.dataset.banState === 'true';

      const confirmed = await showConfirmDialog({
        title: banState ? 'Ban User Account' : 'Unban User Account',
        message: banState
          ? 'Restrict this user from accessing or posting on the platform?'
          : 'Restore platform access for this user?',
        confirmText: banState ? 'Ban User' : 'Unban User'
      });

      if (!confirmed) return;

      try {
        const { error } = await supabase.rpc('manage_ban', {
          target_user: targetUserId,
          ban: banState
        });
        if (error) throw error;

        showToast(banState ? 'User has been banned.' : 'User ban lifted.', 'success');
        await refreshAdminDashboard();
      } catch (err) {
        showToast(err.message || 'RPC manage_ban failed.', 'error');
      }
    }
  });
}
