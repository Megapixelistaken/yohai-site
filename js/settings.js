// ==========================================================================
// USER LOCAL PREFERENCES & VISUAL SETTINGS
// ==========================================================================

import { showToast } from './notifications.js';

const STORAGE_KEY = 'yohai_dev_preferences';

const defaultPrefs = {
  neonGlow: true,
  liveTicker: true,
  compactCards: false
};

export function applyPreferences(prefs) {
  document.body.classList.toggle('no-glow', !prefs.neonGlow);
  document.body.classList.toggle('hide-ticker', !prefs.liveTicker);
  document.body.classList.toggle('compact-cards', Boolean(prefs.compactCards));

  const glowEl = document.getElementById('pref-neon-glow');
  const tickerEl = document.getElementById('pref-live-ticker');
  const compactEl = document.getElementById('pref-compact-mode');

  if (glowEl) glowEl.checked = Boolean(prefs.neonGlow);
  if (tickerEl) tickerEl.checked = Boolean(prefs.liveTicker);
  if (compactEl) compactEl.checked = Boolean(prefs.compactCards);
}

export function initSettingsModule() {
  let prefs = { ...defaultPrefs };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved) prefs = { ...prefs, ...saved };
  } catch {
    // ignore malformed localStorage
  }

  applyPreferences(prefs);

  const saveAndApply = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    applyPreferences(prefs);
  };

  document.getElementById('pref-neon-glow')?.addEventListener('change', (e) => {
    prefs.neonGlow = e.target.checked;
    saveAndApply();
  });

  document.getElementById('pref-live-ticker')?.addEventListener('change', (e) => {
    prefs.liveTicker = e.target.checked;
    saveAndApply();
  });

  document.getElementById('pref-compact-mode')?.addEventListener('change', (e) => {
    prefs.compactCards = e.target.checked;
    saveAndApply();
  });

  document.getElementById('reset-local-prefs-btn')?.addEventListener('click', () => {
    prefs = { ...defaultPrefs };
    saveAndApply();
    showToast('Local visual preferences reset to defaults.', 'info');
  });
}
