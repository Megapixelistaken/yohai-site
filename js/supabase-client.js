// ==========================================================================
// SUPABASE CLIENT INITIALIZATION & DIAGNOSTICS
// ==========================================================================

const config = window.APP_CONFIG || {};
const SUPABASE_URL = config.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = config.SUPABASE_ANON_KEY || '';

let supabaseClient = null;
let isConfigured = false;

if (
  window.supabase &&
  SUPABASE_URL &&
  SUPABASE_ANON_KEY &&
  SUPABASE_ANON_KEY !== 'PASTE_YOUR_PUBLISHABLE_KEY_HERE'
) {
  try {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    isConfigured = true;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
}

export function getSupabase() {
  return supabaseClient;
}

export function isSupabaseConfigured() {
  return isConfigured && supabaseClient !== null;
}

export async function checkDatabaseConnection() {
  const dot = document.getElementById('db-status-dot');
  const text = document.getElementById('db-status-text');
  const diagKey = document.getElementById('diag-key-status');
  const diagUrl = document.getElementById('diag-supabase-url');

  if (diagUrl) diagUrl.textContent = SUPABASE_URL || 'Not set';

  if (!isSupabaseConfigured()) {
    if (dot) dot.className = 'pulse-dot warning';
    if (text) text.textContent = 'Set Anon Key in config.js';
    if (diagKey) diagKey.textContent = 'Missing Publishable Key';
    return false;
  }

  try {
    const { error } = await supabaseClient.from('projects').select('id', { count: 'exact', head: true });
    if (error) throw error;

    if (dot) dot.className = 'pulse-dot green';
    if (text) text.textContent = 'Supabase Connected';
    if (diagKey) diagKey.textContent = 'Verified (Public Anon)';
    return true;
  } catch (err) {
    console.warn('Supabase connectivity check warning:', err.message);
    if (dot) dot.className = 'pulse-dot danger';
    if (text) text.textContent = 'DB Connection Issue';
    if (diagKey) diagKey.textContent = `Error: ${err.message}`;
    return false;
  }
}
