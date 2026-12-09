
/**
 * Yohai Is a Dev
 * User Settings System
 */

import { showToast } from './notifications.js';

const STORAGE_KEY = 'yohai_dev_preferences';

const DEFAULT_SETTINGS = {
  neonGlow: true,
  liveTicker: true,
  compactCards: false
};

let currentSettings = { ...DEFAULT_SETTINGS };

function loadSettings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      currentSettings = {
        ...DEFAULT_SETTINGS,
        ...parsed
      };
    }
  } catch (error) {
    console.error('Could not load settings:', error);
    currentSettings = { ...DEFAULT_SETTINGS };
  }

  return currentSettings;
}

function saveSettings() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(currentSettings)
    );
  } catch (error) {
    console.error('Could not save settings:', error);
    showToast('Could not save your settings.', 'error');
  }
}

export function getSettings() {
  return { ...currentSettings };
}

export function applyPreferences(settings = currentSettings) {
  document.body.classList.toggle(
    'no-glow',
    !settings.neonGlow
  );

  document.body.classList.toggle(
    'hide-ticker',
    !settings.liveTicker
  );

  document.body.classList.toggle(
    'compact-cards',
    settings.compactCards
  );
}

export function updateSetting(key, value) {
  if (!Object.prototype.hasOwnProperty.call(
    DEFAULT_SETTINGS,
    key
  )) {
    console.warn(`Unknown setting: ${key}`);
    return;
  }

  currentSettings[key] = Boolean(value);

  saveSettings();
  applyPreferences();

  window.dispatchEvent(
    new CustomEvent('settings:changed', {
      detail: getSettings()
    })
  );
}

export function resetSettings() {
  currentSettings = { ...DEFAULT_SETTINGS };

  saveSettings();
  applyPreferences();
  updateControls();

  showToast('Settings restored to default.', 'success');
}

function updateControls() {
  const controls = {
    neonGlow: 'setting-neon-glow',
    liveTicker: 'setting-live-ticker',
    compactCards: 'setting-compact-cards'
  };

  Object.entries(controls).forEach(([key, id]) => {
    const element = document.getElementById(id);

    if (element) {
      element.checked = currentSettings[key];
    }
  });
}

export function initializeSettings() {
  loadSettings();
  applyPreferences();
  updateControls();

  const controls = {
    neonGlow: 'setting-neon-glow',
    liveTicker: 'setting-live-ticker',
    compactCards: 'setting-compact-cards'
  };

  Object.entries(controls).forEach(([key, id]) => {
    const element = document.getElementById(id);

    element?.addEventListener('change', () => {
      updateSetting(key, element.checked);
    });
  });
}
