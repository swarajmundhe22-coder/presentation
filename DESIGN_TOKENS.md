# PCM SYSTEM — Design Tokens & Color System
## Version 1.0 | UI/UX Specification

---

## 1. CORE BRAND COLORS (Theme-Independent)

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `brand-primary` | `#1a1a2e` | `rgb(26,26,46)` | Deep navy — primary brand, authority, engineering |
| `brand-accent` | `#c9a227` | `rgb(201,162,39)` | Gold — highlights, badges, key data, CTAs |
| `brand-accent-hover` | `#d4b03a` | `rgb(212,176,58)` | Gold hover state |
| `brand-accent-pressed` | `#b8921e` | `rgb(184,146,30)` | Gold pressed/active state |

---

## 2. SEMANTIC STATUS COLORS

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `status-success` | `#28a745` | `rgb(40,167,69)` | Green — LOW risk, healthy, operational |
| `status-warning` | `#fd7e14` | `rgb(253,126,20)` | Orange — MODERATE, attention needed |
| `status-danger` | `#dc3545` | `rgb(220,53,69)` | Red — HIGH/CRITICAL risk, deterioration |
| `status-info` | `#007bff` | `rgb(0,123,255)` | Blue — informational, neutral metrics |
| `status-muted` | `#6c757d` | `rgb(108,117,125)` | Gray — captions, secondary, disabled |

---

## 3. DARK THEME (Current Default)

### 3.1 Backgrounds

| Token | Hex | Usage |
|-------|-----|-------|
| `dark-bg-page` | `#0f0f1a` | Page/body background |
| `dark-bg-surface` | `#1a1a2e` | Card/panel surface |
| `dark-bg-surface-elevated` | `#16213e` | Elevated surfaces, header gradient end |
| `dark-bg-input` | `#0f0f1a` | Input fields background |
| `dark-bg-hover` | `#1e1e32` | Hover state on cards/rows |
| `dark-bg-active` | `#252540` | Active/selected state |
| `dark-bg-table-header` | `#16213e` | Table header rows |

### 3.2 Borders

| Token | Hex | Usage |
|-------|-----|-------|
| `dark-border-default` | `#2a2a3e` | Default borders on cards, inputs, tables |
| `dark-border-subtle` | `#1e1e32` | Subtle separators |
| `dark-border-accent` | `#c9a227` | Accent borders (header bottom, active tabs) |

### 3.3 Text

| Token | Hex | Usage |
|-------|-----|-------|
| `dark-text-primary` | `#ffffff` | Primary headings, important data |
| `dark-text-secondary` | `#e0e0e0` | Body text, general content |
| `dark-text-tertiary` | `#aaaaaa` | Secondary labels, table cells |
| `dark-text-muted` | `#6c757d` | Captions, timestamps, placeholders |
| `dark-text-on-accent` | `#1a1a2e` | Text on gold accent background |
| `dark-text-on-danger` | `#ffffff` | Text on red/danger background |

### 3.4 Gradients

| Token | Value | Usage |
|-------|-------|-------|
| `dark-gradient-header` | `linear-gradient(135deg, #1a1a2e, #16213e)` | Header background |
| `dark-gradient-surface` | `linear-gradient(180deg, #1a1a2e, #0f0f1a)` | Optional surface gradient |

---

## 4. LIGHT THEME (To Be Implemented)

### 4.1 Backgrounds

| Token | Hex | Usage |
|-------|-----|-------|
| `light-bg-page` | `#f5f6fa` | Page/body background |
| `light-bg-surface` | `#ffffff` | Card/panel surface |
| `light-bg-surface-elevated` | `#ffffff` | Elevated surfaces |
| `light-bg-input` | `#f0f1f5` | Input fields background |
| `light-bg-hover` | `#f0f1f5` | Hover state |
| `light-bg-active` | `#e8eaf0` | Active/selected state |
| `light-bg-table-header` | `#1a1a2e` | Table headers (keep dark for contrast) |

### 4.2 Borders

| Token | Hex | Usage |
|-------|-----|-------|
| `light-border-default` | `#dde0e6` | Default borders |
| `light-border-subtle` | `#eceef2` | Subtle separators |
| `light-border-accent` | `#c9a227` | Accent borders (same as dark) |

### 4.3 Text

| Token | Hex | Usage |
|-------|-----|-------|
| `light-text-primary` | `#1a1a2e` | Primary headings |
| `light-text-secondary` | `#2d2d3f` | Body text |
| `light-text-tertiary` | `#555566` | Secondary labels |
| `light-text-muted` | `#8c8c9a` | Captions, timestamps |
| `light-text-on-accent` | `#1a1a2e` | Text on gold (same as dark) |
| `light-text-on-danger` | `#ffffff` | Text on red (same as dark) |

---

## 5. SEMANTIC BADGE COLORS

| Classification | BG Dark | BG Light | Text | Border |
|----------------|---------|----------|------|--------|
| CRITICAL | `rgba(220,53,69,0.12)` | `rgba(220,53,69,0.08)` | `#dc3545` | `rgba(220,53,69,0.25)` |
| HIGH | `rgba(253,126,20,0.12)` | `rgba(253,126,20,0.08)` | `#fd7e14` | `rgba(253,126,20,0.25)` |
| MODERATE | `rgba(255,193,7,0.12)` | `rgba(255,193,7,0.08)` | `#e6a817` | `rgba(255,193,7,0.25)` |
| LOW | `rgba(40,167,69,0.12)` | `rgba(40,167,69,0.08)` | `#28a745` | `rgba(40,167,69,0.25)` |

---

## 6. TYPOGRAPHY SCALE

| Element | Font | Size | Weight | Color Dark | Color Light |
|---------|------|------|--------|------------|-------------|
| App Title | Segoe UI | 16px | 700 | `#ffffff` | `#1a1a2e` |
| Section Header (h2) | Segoe UI | 15px | 700 | `#c9a227` | `#c9a227` |
| Sub-Header (h3) | Segoe UI | 14px | 600 | `#ffffff` | `#1a1a2e` |
| Body Text | Segoe UI | 13px | 400 | `#e0e0e0` | `#2d2d3f` |
| Label | Segoe UI | 11-12px | 400 | `#6c757d` | `#8c8c9a` |
| Table Header | Segoe UI | 12px | 700 | `#c9a227` | `#c9a227` |
| Table Cell | Segoe UI | 12px | 400 | `#aaaaaa` | `#2d2d3f` |
| Metric Number | Segoe UI | 28px | 700 | Status-dependent | Status-dependent |

---

## 7. SPACING & RADIUS

### Spacing
| Token | Value |
|-------|-------|
| xs | 4px |
| sm | 8px |
| md | 12px |
| lg | 16px |
| xl | 20-24px |
| 2xl | 32px |

### Border Radius
| Token | Value | Usage |
|-------|-------|-------|
| sm | 6px | Badges, small buttons |
| md | 8px | Cards, inputs, buttons |
| lg | 10-12px | Main card containers |
| full | 50% | Logo circle |

---

## 8. TRANSITIONS

| Token | Value |
|-------|-------|
| fast | 150ms ease |
| normal | 200ms ease |
| slow | 300ms ease |

---

## 9. COMPONENT COLORS

### Header (Both Themes)
- Background: `linear-gradient(135deg, #1a1a2e, #16213e)`
- Bottom border: `2px solid #c9a227`
- Logo circle: `bg: #c9a227, text: #1a1a2e`
- Tab active: `bg: #c9a227, text: #1a1a2e`
- Tab inactive: `bg: transparent, text: #ccc` (dark) / `#666` (light)

### Cards
- Dark: `bg: #1a1a2e, border: 1px solid #2a2a3e`
- Light: `bg: #ffffff, border: 1px solid #dde0e6`

### Inputs
- Dark: `bg: #0f0f1a, border: #2a2a3e, text: #fff`
- Light: `bg: #f0f1f5, border: #dde0e6, text: #1a1a2e`

### Primary Button
- Background: `#c9a227`, Text: `#1a1a2e`
- Hover: `#d4b03a`, Disabled: opacity 0.6

### Scrollbar
- Track: `#1a1a2e` (dark) / `#f0f1f5` (light)
- Thumb: `#c9a227`

---

## 10. CURRENT ISSUES

| # | Issue | Severity |
|---|-------|----------|
| 1 | No theme toggle mechanism exists | HIGH |
| 2 | All colors hardcoded in inline React styles — no CSS variables | HIGH |
| 3 | Light theme not implemented at all | HIGH |
| 4 | No localStorage/system preference detection | MEDIUM |
| 5 | Colors duplicated 20+ times across components | MEDIUM |
| 6 | No hover/active states defined for interactive elements | MEDIUM |
| 7 | Scrollbar not styled for light theme | LOW |
| 8 | No transition/animation for theme switch | LOW |

---

*This file is for review. After approval, all changes will be implemented.*
