// ==========================================================================
// COMMUNITY FEED, POST CREATION & MODERATION
// ==========================================================================

import { getSupabase, isSupabaseConfigured } from './supabase-client.js';
import { getAuthState, isStaff } from './auth.js';
import { showToast, showConfirmDialog, escapeHtml, formatRelativeDate } from './notifications.js';

let allPosts = [];
let authorProfiles = new Map();

export function getCachedPosts() {
  return [...allPosts];
}

export function updateCommunityComposerUI() {
  const auth = getAuthState();
  const guestNotice = document.getElementById('community-guest-notice');
  const postForm = document.getElementById('community-post-form');

  if (auth.user && !auth.isBanned) {
    guestNotice?.classList.add('hidden');
    postForm?.classList.remove('hidden');
  } else {
    guestNotice?.classList.remove('hidden');
    postForm?.classList.add('hidden');
  }
}

export async function loadCommunityPosts() {
  const supabase = getSupabase();
  if (!isSupabaseConfigured() || !supabase) {
    renderEmptyFeed('Connect Supabase in config.js to view community discussions.');
    return [];
  }

  try {
    const { data: posts, error } = await supabase
      .from('community_posts')
      .select('id, body, author_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    allPosts = posts || [];

    const authorIds = [...new Set(allPosts.map((p) => p.author_id).filter(Boolean))];
    if (authorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, role')
        .in('id', authorIds);

      authorProfiles.clear();
      (profiles || []).forEach((prof) => {
        authorProfiles.set(prof.id, {
          username: prof.username || 'Developer',
          role: prof.role || 'user'
        });
      });
    }

    const homeStat = document.getElementById('home-stat-posts');
    if (homeStat) homeStat.textContent = allPosts.length;

    updateProfilePostCount();
    renderHomeRecentPosts();
    renderCommunityFeed();

    return allPosts;
  } catch (err) {
    console.error('Failed to load community posts:', err.message);
    renderEmptyFeed(`Unable to load posts: ${err.message}`);
    return [];
  }
}

function getAuthorInfo(authorId) {
  return authorProfiles.get(authorId) || { username: 'Developer', role: 'user' };
}

function updateProfilePostCount() {
  const auth = getAuthState();
  const el = document.getElementById('profile-posts-count');
  if (!el) return;
  if (!auth.user) {
    el.textContent = '0';
    return;
  }
  const count = allPosts.filter((p) => p.author_id === auth.user.id).length;
  el.textContent = count;
}

function renderHomeRecentPosts() {
  const container = document.getElementById('home-recent-posts');
  if (!container) return;

  const recent = allPosts.slice(0, 5);
  if (recent.length === 0) {
    container.innerHTML = `<p class="text-muted">No community posts yet. Be the first to post!</p>`;
    return;
  }

  container.innerHTML = recent
    .map((post) => {
      const author = getAuthorInfo(post.author_id);
      const snippet = (post.body || '').slice(0, 95) + ((post.body || '').length > 95 ? '...' : '');
      return `
        <div class="compact-row-card">
          <div style="min-width: 0; flex: 1;">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
              <strong>${escapeHtml(author.username)}</strong>
              <span class="role-badge role-${escapeHtml(author.role)}">${escapeHtml(author.role)}</span>
              <span class="mono-xs text-muted">• ${formatRelativeDate(post.created_at)}</span>
            </div>
            <p class="text-muted" style="font-size:0.86rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              ${escapeHtml(snippet)}
            </p>
          </div>
        </div>
      `;
    })
    .join('');
}

export function renderCommunityFeed() {
  const feedEl = document.getElementById('community-feed-list');
  if (!feedEl) return;

  if (allPosts.length === 0) {
    renderEmptyFeed('No transmissions yet. Start the conversation above!');
    return;
  }

  const auth = getAuthState();
  const staff = isStaff();

  feedEl.innerHTML = allPosts
    .map((post) => {
      const author = getAuthorInfo(post.author_id);
      const canDelete = (auth.user && auth.user.id === post.author_id) || staff;

      return `
        <article class="post-card glass-panel">
          <div class="post-header">
            <div class="post-author-box">
              <img src="./assets/default-avatar.svg" alt="" class="user-avatar-sm" />
              <div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <strong>${escapeHtml(author.username)}</strong>
                  <span class="role-badge role-${escapeHtml(author.role)}">${escapeHtml(author.role)}</span>
                </div>
                <span class="mono-xs text-muted">${formatRelativeDate(post.created_at)}</span>
              </div>
            </div>
            ${
              canDelete
                ? `<button class="btn btn-danger btn-sm" data-delete-post="${escapeHtml(post.id)}">Delete</button>`
                : ''
            }
          </div>
          <div class="post-body">${escapeHtml(post.body)}</div>
        </article>
      `;
    })
    .join('');
}

function renderEmptyFeed(message) {
  const feedEl = document.getElementById('community-feed-list');
  if (!feedEl) return;
  feedEl.innerHTML = `
    <div class="empty-state glass-panel">
      <div class="empty-icon">⌘</div>
      <h3>Community Feed Empty</h3>
      <p class="text-muted">${escapeHtml(message)}</p>
    </div>
  `;
}

export async function handleDeletePost(postId) {
  const confirmed = await showConfirmDialog({
    title: 'Delete Post',
    message: 'Are you sure you want to delete this community post?',
    confirmText: 'Delete Post'
  });

  if (!confirmed) return false;

  const supabase = getSupabase();
  try {
    const { error } = await supabase.from('community_posts').delete().eq('id', postId);
    if (error) throw error;

    showToast('Post deleted.', 'success');
    await loadCommunityPosts();
    return true;
  } catch (err) {
    showToast(err.message || 'Unable to delete post.', 'error');
    return false;
  }
}

export function initCommunityModule(onPostChangedCallback) {
  const input = document.getElementById('community-post-input');
  const counter = document.getElementById('post-char-counter');

  input?.addEventListener('input', () => {
    if (counter) {
      counter.textContent = `${input.value.length} / 1000`;
    }
  });

  document.getElementById('community-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const supabase = getSupabase();
    const auth = getAuthState();

    if (!supabase || !auth.user) {
      showToast('Please log in to publish a post.', 'error');
      return;
    }

    if (auth.isBanned) {
      showToast('Banned accounts cannot publish posts.', 'error');
      return;
    }

    const body = input.value.trim();
    if (!body) {
      showToast('Post cannot be empty.', 'warning');
      return;
    }

    if (body.length > 1000) {
      showToast('Post exceeds the 1,000-character limit.', 'error');
      return;
    }

    const submitBtn = document.getElementById('submit-post-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Publishing...';

    try {
      const { error } = await supabase.from('community_posts').insert({
        body,
        author_id: auth.user.id
      });

      if (error) throw error;

      input.value = '';
      if (counter) counter.textContent = '0 / 1000';
      showToast('Post published to community!', 'success');
      await loadCommunityPosts();

      if (typeof onPostChangedCallback === 'function') {
        onPostChangedCallback();
      }
    } catch (err) {
      showToast(err.message || 'Failed to publish post.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Publish Post';
    }
  });

  document.addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('[data-delete-post]');
    if (deleteBtn) {
      const deleted = await handleDeletePost(deleteBtn.dataset.deletePost);
      if (deleted && typeof onPostChangedCallback === 'function') {
        onPostChangedCallback();
      }
    }
  });
}
