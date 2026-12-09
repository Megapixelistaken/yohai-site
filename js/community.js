
/**
 * Yohai Is a Dev
 * Community System
 */

import { getSupabase } from './supabase-client.js';
import { getAuthState } from './auth.js';
import { showToast } from './notifications.js';

let communityPosts = [];

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[char]);
}

export function getCommunityPosts() {
  return [...communityPosts];
}

function formatDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString();
}

function createPostElement(post) {
  const auth = getAuthState();

  const article = document.createElement('article');
  article.className = 'community-post';

  const header = document.createElement('div');
  header.className = 'post-header';

  const username = document.createElement('strong');
  username.textContent =
    post.profiles?.username ||
    post.username ||
    'Community Member';

  const date = document.createElement('time');
  date.textContent = formatDate(post.created_at);

  header.append(username, date);

  const content = document.createElement('p');
  content.className = 'post-content';
  content.textContent = post.content || '';

  article.append(header, content);

  const canDelete =
    auth.isStaff ||
    (auth.user && post.user_id === auth.user.id);

  if (canDelete) {
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'post-delete-btn';
    deleteButton.textContent = 'Delete';

    deleteButton.addEventListener('click', () => {
      handleDeletePost(post.id);
    });

    article.appendChild(deleteButton);
  }

  return article;
}

export function renderCommunityPosts() {
  const container = document.getElementById('community-posts');

  if (!container) return;

  container.replaceChildren();

  if (!communityPosts.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No posts yet. Be the first to share something!';
    container.appendChild(empty);
    return;
  }

  communityPosts.forEach((post) => {
    container.appendChild(createPostElement(post));
  });
}

export async function loadCommunityPosts() {
  const container = document.getElementById('community-posts');

  try {
    const { data, error } = await getSupabase()
      .from('community_posts')
      .select(`
        id,
        user_id,
        content,
        created_at,
        profiles (
          username
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    communityPosts = data || [];

    renderCommunityPosts();

    const count = document.getElementById('home-post-count');

    if (count) {
      count.textContent = String(communityPosts.length);
    }

    window.dispatchEvent(
      new CustomEvent('community:loaded', {
        detail: { count: communityPosts.length }
      })
    );

    return communityPosts;
  } catch (error) {
    console.error('Community loading failed:', error);

    if (container) {
      container.textContent = 'Could not load community posts.';
    }

    showToast('Could not load community posts.', 'error');
    return [];
  }
}

export async function publishPost() {
  const auth = getAuthState();

  if (!auth.isLoggedIn) {
    showToast('Please sign in to publish a post.', 'warning');
    window.dispatchEvent(new CustomEvent('auth:required'));
    return;
  }

  const input = document.getElementById('community-post-content');

  if (!input) return;

  const content = input.value.trim();

  if (content.length < 2) {
    showToast('Your post is too short.', 'warning');
    return;
  }

  if (content.length > 1000) {
    showToast('Posts cannot exceed 1000 characters.', 'warning');
    return;
  }

  try {
    const { error } = await getSupabase()
      .from('community_posts')
      .insert({
        user_id: auth.user.id,
        content
      });

    if (error) throw error;

    input.value = '';

    showToast('Your post has been published!', 'success');

    await loadCommunityPosts();
  } catch (error) {
    console.error('Post publishing failed:', error);
    showToast(error.message || 'Could not publish your post.', 'error');
  }
}

export async function handleDeletePost(postId) {
  const auth = getAuthState();

  const post = communityPosts.find((item) => item.id === postId);

  if (!post) return;

  const canDelete =
    auth.isStaff ||
    (auth.user && post.user_id === auth.user.id);

  if (!canDelete) {
    showToast('You cannot delete this post.', 'error');
    return;
  }

  if (!window.confirm('Are you sure you want to delete this post?')) {
    return;
  }

  try {
    const { error } = await getSupabase()
      .from('community_posts')
      .delete()
      .eq('id', postId);

    if (error) throw error;

    showToast('Post deleted.', 'success');

    await loadCommunityPosts();
  } catch (error) {
    console.error('Post deletion failed:', error);
    showToast(error.message || 'Could not delete post.', 'error');
  }
}

export function initializeCommunity() {
  document.getElementById('publish-post-btn')
    ?.addEventListener('click', publishPost);

  loadCommunityPosts();
}
