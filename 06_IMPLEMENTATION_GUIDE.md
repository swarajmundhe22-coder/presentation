# PCM Theme System — Implementation Guide
## Step-by-Step Instructions

---

## 1. File Structure

```
your-project/
├── css/
│   ├── 01_pcm-variables.css      ← LOAD FIRST
│   └── 03_pcm-components.css     ← LOAD SECOND
├── js/
│   └── 02_pcm-theme-engine.js    ← LOAD IN HEAD OR BEFORE </BODY>
├── components/
│   └── 04_pcm-react-components.js ← IF USING REACT
├── 05_pcm-dashboard.html          ← DEMO PAGE
└── 06_IMPLEMENTATION_GUIDE.md     ← THIS FILE
```

## 2. HTML Integration

### Add to `<head>`:
```html
<link rel="stylesheet" href="css/01_pcm-variables.css">
<link rel="stylesheet" href="css/03_pcm-components.css">
<script src="js/02_pcm-theme-engine.js"></script>
```

### Add to `<body>`:
```html
<body class="pcm-app theme-dark">
```

### Add toggle button anywhere:
```html
<button class="pcm-theme-toggle" data-theme-toggle onclick="window.PCMTheme.toggle()">
  <span class="theme-icon">\u2600\uFE0F</span>
</button>
```

## 3. Theme API

```javascript
// Toggle between dark and light
window.PCMTheme.toggle();

// Set specific theme
window.PCMTheme.set('light');
window.PCMTheme.set('dark');

// Get current theme
const theme = window.PCMTheme.get(); // 'dark' or 'light'

// Get system preference
const sys = window.PCMTheme.system();

// Listen for changes
window.addEventListener('pcm-themechange', (e) => {
  console.log('Theme changed to:', e.detail.theme);
});
```

## 4. CSS Variables Reference

All variables use `--pcm-` prefix. Key ones:

| Variable | Description |
|----------|-------------|
| `--pcm-bg-page` | Page background |
| `--pcm-bg-surface` | Card/panel background |
| `--pcm-text-primary` | Main text color |
| `--pcm-text-secondary` | Body text color |
| `--pcm-brand-accent` | Gold accent color |
| `--pcm-border-default` | Default border color |
| `--pcm-color-success/warning/danger` | Status colors |

## 5. React Integration

### In `App.tsx`:
```tsx
import { useEffect } from 'react';

export default function App() {
  useEffect(() => {
    // Sync React state with theme engine
    const handler = (e: CustomEvent) => {
      document.documentElement.setAttribute('data-theme', e.detail.theme);
    };
    window.addEventListener('pcm-themechange', handler as any);
    return () => window.removeEventListener('pcm-themechange', handler as any);
  }, []);

  return (
    <div className="pcm-app" data-theme={window.PCMTheme?.get() || 'dark'}>
      {/* Your app */}
    </div>
  );
}
```

## 6. WCAG 2.1 AA Compliance

- **Contrast ratios**: All text meets 4.5:1 minimum
- **Focus rings**: All interactive elements have visible focus states
- **Keyboard navigation**: Full keyboard support via `tabindex` and focus management
- **Screen readers**: `aria-label`, `aria-current`, `role` attributes included
- **Skip links**: `.pcm-skip-link` class available for skip navigation

## 7. Customization

### Change brand colors:
```css
:root {
  --pcm-brand-primary: #your-navy;
  --pcm-brand-accent: #your-gold;
}
```

### Add new theme:
```css
[data-theme="custom"] {
  --pcm-bg-page: #your-bg;
  /* ... */
}
```

## 8. Troubleshooting

| Issue | Fix |
|-------|-----|
| Theme doesn't persist | Check localStorage is enabled |
| Flash of wrong theme | Add theme engine script in `<head>`, not body |
| Variables not working | Ensure `01_pcm-variables.css` loads first |
| Toggle not responding | Check `data-theme-toggle` attribute is present |
