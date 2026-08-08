/* ============================================================
   PCM Theme Engine — 02_pcm-theme-engine.js
   Auto-detects OS preference, saves to localStorage,
   applies smooth CSS transitions between themes
   ============================================================ */

(function() {
  'use strict';

  const STORAGE_KEY = 'pcm-theme';
  const THEME_ATTR = 'data-theme';
  const BODY_CLASS_LIGHT = 'theme-light';
  const BODY_CLASS_DARK = 'theme-dark';

  // Detect system preference
  function getSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }

  // Get saved theme or fallback to system
  function getSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) || getSystemTheme();
    } catch (e) {
      return getSystemTheme();
    }
  }

  // Apply theme to document
  function applyTheme(theme) {
    const root = document.documentElement;
    const body = document.body;

    // Set data attribute on html
    root.setAttribute(THEME_ATTR, theme);

    // Update body classes
    body.classList.remove(BODY_CLASS_LIGHT, BODY_CLASS_DARK);
    body.classList.add(theme === 'light' ? BODY_CLASS_LIGHT : BODY_CLASS_DARK);

    // Update toggle button icons
    document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {
      var icon = btn.querySelector('.theme-icon');
      if (icon) icon.textContent = theme === 'dark' ? '\u2600\uFE0F' : '\uD83C\uDF19';
      btn.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme');
    });

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('pcm-themechange', { detail: { theme: theme } }));
  }

  // Save theme preference
  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) { /* localStorage unavailable */ }
  }

  // Toggle between dark and light
  function toggleTheme() {
    var current = document.documentElement.getAttribute(THEME_ATTR) || 'dark';
    var next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    saveTheme(next);
  }

  // Set specific theme
  function setTheme(theme) {
    applyTheme(theme);
    saveTheme(theme);
  }

  // Get current theme
  function getCurrentTheme() {
    return document.documentElement.getAttribute(THEME_ATTR) || 'dark';
  }

  // Listen for system preference changes
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
      // Only auto-switch if user hasn't manually set a preference
      try {
        if (!localStorage.getItem(STORAGE_KEY)) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      } catch (err) { /* ignore */ }
    });
  }

  // Apply theme immediately (before DOM ready for flash prevention)
  var initialTheme = getSavedTheme();
  applyTheme(initialTheme);

  // Expose API globally
  window.PCMTheme = {
    toggle: toggleTheme,
    set: setTheme,
    get: getCurrentTheme,
    system: getSystemTheme
  };

  // Re-apply after DOM ready (for dynamically added toggle buttons)
  document.addEventListener('DOMContentLoaded', function() {
    applyTheme(getCurrentTheme());
  });
})();
