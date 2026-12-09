// ==========================================================================
// YOHAI IS A DEV — MAIN APPLICATION ENTRY POINT
// ==========================================================================

import { getSupabase, isSupabaseConfigured, checkDatabaseConnection } from './js/supabase-client.js';
import { initAuth, onAuthStateChanged } from './js/auth.js';
import { initNavigation, onViewChange } from './js/navigation.js';
import {
  initProjectsModule,
  loadProjects,
  updateProjectActionButtons,
  renderProjectsDirectory
} from './js/projects.js';
import {
  initCommunityModule,
  loadCommunityPosts,
  updateCommunityComposerUI,
  renderCommunityFeed
} from './js/community.js';
import {
  initAdminModule,
  loadGlobalSiteSettings,
  loadAllProfiles,
  refreshAdminDashboard
} from './js/admin.js';
import { initGamesModule } from './js/games.js';
import { initSettingsModule } from './js/settings.js';

async function bootstrap() {
  // 1. Initialize local visual settings & SPA navigation
  initSettingsModule();
  initNavigation();

  // 2. Initialize feature modules
  initProjectsModule(async () => {
    await refreshAdminDashboard();
  });

  initCommunityModule(async () => {
    await refreshAdminDashboard();
  });

  initAdminModule();
  initGamesModule();

  // 3. React to authentication & role changes across all views
  onAuthStateChanged(async () => {
    updateProjectActionButtons();
    updateCommunityComposerUI();
    renderProjectsDirectory();
    renderCommunityFeed();
    await refreshAdminDashboard();
  });

  // 4. Refresh Admin dashboard whenever user navigates to Admin view
  onViewChange(async (viewName) => {
    if (viewName === 'admin') {
      await refreshAdminDashboard();
    }
  });

  // 5. Verify Supabase connection & load initial data
  await checkDatabaseConnection();
  await initAuth();
  await Promise.all([
    loadGlobalSiteSettings(),
    loadProjects(),
    loadCommunityPosts(),
    loadAllProfiles()
  ]);

  // 6. Subscribe to Realtime database updates for live Projects & Posts
  setupRealtimeSubscriptions();
}

function setupRealtimeSubscriptions() {
  const supabase = getSupabase();
  if (!isSupabaseConfigured() || !supabase) return;

  try {
    supabase
      .channel('public-platform-feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        async () => {
          await loadProjects();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'community_posts' },
        async () => {
          await loadCommunityPosts();
        }
      )
      .subscribe();
  } catch (err) {
    console.warn('Realtime subscription skipped:', err.message);
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
