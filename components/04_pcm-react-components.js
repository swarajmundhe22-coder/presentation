/* ============================================================
   PCM React Components — 04_pcm-react-components.js
   Drop-in replacements for existing components
   ============================================================ */

// Note: These are plain JS components. For React/TSX, see report-ui/src/App.tsx
// This file provides vanilla JS equivalents for non-React usage.

(function() {
  'use strict';

  // Theme Toggle Button
  window.PCMComponents = window.PCMComponents || {};

  PCMComponents.ThemeToggle = function(container) {
    var el = container || document.body;
    var btn = document.createElement('button');
    btn.className = 'pcm-theme-toggle';
    btn.setAttribute('data-theme-toggle', '');
    btn.setAttribute('aria-label', 'Toggle theme');
    btn.innerHTML = '<span class="theme-icon">\u2600\uFE0F</span>';
    btn.onclick = function() { window.PCMTheme.toggle(); };
    el.appendChild(btn);
    return btn;
  };

  // Card component
  PCMComponents.Card = function(title, content) {
    var card = document.createElement('div');
    card.className = 'pcm-card';
    if (title) {
      var header = document.createElement('div');
      header.className = 'pcm-card-header';
      var titleEl = document.createElement('div');
      titleEl.className = 'pcm-card-title';
      titleEl.textContent = title;
      header.appendChild(titleEl);
      card.appendChild(header);
    }
    if (content) {
      var body = document.createElement('div');
      body.className = 'pcm-card-body';
      if (typeof content === 'string') body.innerHTML = content;
      else if (content instanceof HTMLElement) body.appendChild(content);
      card.appendChild(body);
    }
    return card;
  };

  // Badge component
  PCMComponents.Badge = function(text, level) {
    var span = document.createElement('span');
    var cls = 'pcm-badge pcm-badge-' + (level || 'low').toLowerCase();
    span.className = cls;
    span.textContent = text;
    return span;
  };

  // Button component
  PCMComponents.Button = function(text, variant, onClick) {
    var btn = document.createElement('button');
    btn.className = 'pcm-btn pcm-btn-' + (variant || 'primary');
    btn.textContent = text;
    if (onClick) btn.onclick = onClick;
    return btn;
  };

  // Metric box component
  PCMComponents.Metric = function(value, label, color) {
    var div = document.createElement('div');
    div.className = 'pcm-metric';
    var val = document.createElement('div');
    val.className = 'pcm-metric-value';
    val.textContent = value;
    if (color) val.style.color = color;
    var lbl = document.createElement('div');
    lbl.className = 'pcm-metric-label';
    lbl.textContent = label;
    div.appendChild(val);
    div.appendChild(lbl);
    return div;
  };

  // Progress bar component
  PCMComponents.ProgressBar = function(percent, level) {
    var wrapper = document.createElement('div');
    wrapper.className = 'pcm-progress';
    var bar = document.createElement('div');
    bar.className = 'pcm-progress-bar' + (level ? ' ' + level : '');
    bar.style.width = percent + '%';
    wrapper.appendChild(bar);
    return wrapper;
  };

  // Input component
  PCMComponents.Input = function(label, type, placeholder) {
    var wrapper = document.createElement('div');
    if (label) {
      var lbl = document.createElement('label');
      lbl.className = 'pcm-label';
      lbl.textContent = label;
      wrapper.appendChild(lbl);
    }
    var input = document.createElement('input');
    input.className = 'pcm-input';
    input.type = type || 'text';
    if (placeholder) input.placeholder = placeholder;
    wrapper.appendChild(input);
    return wrapper;
  };

  // Live dot indicator
  PCMComponents.LiveDot = function(status) {
    var dot = document.createElement('span');
    dot.className = 'pcm-live-dot' + (status ? ' ' + status : '');
    return dot;
  };

})();
