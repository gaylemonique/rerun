---
name: Rerun
description: A warm editorial TV diary — log episodes, rate shows, discover what's next
colors:
  bg: "#f9f6f4"
  panel: "#eacfd9"
  card: "#f2cecd"
  rose: "#ce8f9e"
  rose-deep: "#a96e7b"
  olive: "#818455"
  olive-deep: "#656937"
  ink: "#3b2c30"
  muted: "#8f7680"
  rule: "#e6d5d8"
  cream: "#f9f6f4"
  chrome: "#1a1517"
typography:
  display:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(1.875rem, 8.5vw, 2.625rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(1.375rem, 6vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.02em"
  title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "normal"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Space Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  "2xl": "32px"
components:
  button-primary:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.cream}"
    rounded: "{rounded.full}"
    padding: "12px 16px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.olive-deep}"
    textColor: "{colors.cream}"
    rounded: "{rounded.full}"
    padding: "12px 16px"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.full}"
    padding: "14px 16px"
    typography: "{typography.label}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.full}"
    padding: "10px 12px"
  chip-filter:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.xl}"
    padding: "8px 14px"
    typography: "{typography.label}"
  chip-filter-active:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.cream}"
    rounded: "{rounded.xl}"
    padding: "8px 14px"
    typography: "{typography.label}"
  nav-item-active:
    backgroundColor: "{colors.card}"
    textColor: "{colors.rose-deep}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  input-field:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
    height: "32px"
---

# Design System: Rerun

## 1. Overview

**Creative North Star: "The TV Notebook"**

Rerun feels like a well-kept notebook for television — warm paper, quiet ink, and just enough accent to mark what matters. The interface is product-first: chrome stays soft so posters, titles, and progress can lead. Density is calm; every screen should answer one job without homework energy.

The system is refined and restrained. Rose marks selection and sentiment; olive marks the sacred log action. Surfaces layer through blush tones rather than heavy chrome. Motion is short and state-driven — 150–250ms for interactions, never orchestrated page theater.

This system explicitly rejects generic Material bottom bars, loud social-feed chrome, neon dark-mode SaaS aesthetics, and decoration that competes with poster art.

**Key Characteristics:**
- Content first; UI chrome is quiet
- Warm rose + olive restraint (accents for state and action only)
- Editorial type pairing: Anton display, Inter body, Space Mono labels
- Soft tonal layering with light ambient shadows
- Logging always one tap away

## 2. Colors

Default **Rose** palette: warm blush surfaces with dusty rose selection and olive action. Alternate palettes (Ink, Moss, Ember) remint the same semantic roles via `data-palette`.

### Primary
- **Dusty Rose Deep** (`#a96e7b` / `--rose-deep`): Active nav, ratings, selected sentiment, focus accents. The emotional voice of the product.
- **Dusty Rose** (`#ce8f9e` / `--rose`): Lighter rose for hover hints, soft fills, and secondary emphasis.

### Secondary
- **Notebook Olive** (`#818455` / `--olive`): Primary action — log episode, confirm, commit. Sacred and scarce.
- **Olive Deep** (`#656937` / `--olive-deep`): Hover/pressed for olive actions.

### Neutral
- **Warm Paper** (`#f9f6f4` / `--bg`, `--cream`): App canvas and cream-on-olive text.
- **Blush Panel** (`#eacfd9` / `--panel`): Soft secondary surface, idle chip hover, panel washes.
- **Blush Card** (`#f2cecd` / `--card`): Elevated selected surfaces (active nav pills, soft cards).
- **Notebook Ink** (`#3b2c30` / `--ink`): Primary text and ink CTAs.
- **Faded Quill** (`#8f7680` / `--muted`): Secondary text and idle labels.
- **Soft Rule** (`#e6d5d8` / `--rule`): Borders and hairline dividers.
- **Device Chrome** (`#1a1517` / `--chrome`): Outer device/frame background on mobile shell; near-black.

### Named Rules
**The Scarce Accent Rule.** Rose and olive appear for state and action only — never as large decorative fields or gradient washes behind content.

**The Poster Wins Rule.** Interface color must not overpower show artwork. If a chrome treatment fights a poster, remove the chrome.

## 3. Typography

**Display Font:** Anton (Impact, sans-serif fallback)
**Body Font:** Inter (system-ui, sans-serif)
**Label/Mono Font:** Space Mono (ui-monospace)

**Character:** Anton gives condensed editorial titles; Inter carries readable product UI; Space Mono marks system chrome — tabs, filters, buttons, metadata — in quiet uppercase.

### Hierarchy
- **Display** (400, `clamp(30px, 8.5vw, 42px)`, 1.05, tracking ≈ `-0.02em`): Onboarding and rare hero moments. Cap tracking at `-0.04em`.
- **Headline** (400 Anton, `clamp(22px, 6vw, 28px)`, tracking-wide): Screen titles, profile name, section headers.
- **Title** (500 Inter, ~16px): Inline titles and card titles when Anton would shout.
- **Body** (400 Inter, 13–14px, relaxed leading): Descriptions, empty-state copy. Prefer ≤75ch for prose.
- **Label** (400 Space Mono, 10–12px, uppercase, wide tracking): Nav, filters, buttons, stat captions, footers.

### Named Rules
**The Mono Is Chrome Rule.** Space Mono is for controls and metadata, not paragraphs. Body copy stays Inter.

**The Tracking Floor Rule.** Display letter-spacing never tighter than `-0.04em`.

## 4. Elevation

Hybrid: depth comes mainly from **tonal layering** (`bg` → `panel` → `card`) and hairline `rule` borders. Shadows are ambient and scarce — used to lift primary actions and active selection, not to stack card decks.

### Shadow Vocabulary
- **Action lift** (`0 4px 16px rgba(101,105,55,0.25–0.35)`): Olive primary buttons and the mobile Log FAB.
- **Ink lift** (`0 4px 16px rgba(59,44,48,0.25)`): Ink onboarding CTAs.
- **Selection hush** (`0 2px 8px rgba(169,110,123,0.12–0.14)`): Active nav pills and selected filter chips.
- **Focus ring** (`0 0 0 3px rgba(206,143,158,0.15)`): Text-input focus glow (rose-tinted).
- **Header blur**: `color-mix(in srgb, var(--bg) 92%, transparent)` + `backdrop-filter: blur(12px)` for sticky header/nav.

### Named Rules
**The Flat-By-Default Rule.** Surfaces rest flat. Shadows appear for primary action or active selection only — never decorative multi-layer stacks.

## 5. Components

Refined and restrained: familiar product affordances with Rerun's warm materials.

### Buttons
- **Shape:** Full pill (`rounded-full`)
- **Primary (Log / confirm):** Olive bg, cream label (Space Mono uppercase), soft olive shadow; hover → olive-deep
- **Ink CTA:** Ink bg, bg/cream text — used on onboarding/welcome
- **Ghost:** Transparent, muted text, hover → ink
- **Press:** `.pressable` scales to ~0.97 on active; keep transitions ≤250ms
- **Focus:** Visible outline using rose-deep or olive matching the control

### Chips (Filter pills)
- **Style:** Rounded-2xl (`16px`), border `rule`, muted uppercase mono label
- **Active:** Olive fill + cream text + light olive shadow (or rose-deep for rose-variant contexts)
- **Behavior:** Horizontal scroll with edge fades; optional Year dropdown beside All

### Cards / Containers
- **Corner Style:** `12–16px` for panels; posters may use tighter radii from existing poster cards
- **Background:** Prefer tonal `panel/25–40` washes over bordered card stacks
- **Shadow Strategy:** Flat by default; selection hush only when active
- **Border:** `1px rule` when structure is needed
- **Internal Padding:** 16–20px page gutters (`px-5` / `lg:px-6`)

### Inputs / Fields
- **Style:** Border `rule`, bg canvas, rounded-lg (~8px), compact padding
- **Focus:** Border shifts to rose + soft rose focus ring
- **Error:** Rose-deep text, role=alert — do not rely on color alone

### Navigation
- **Desktop sidebar:** Vertical list; active item uses card bg + rose-deep text; Log episode is full-width olive pill at bottom
- **Mobile bottom nav:** Five destinations + center Log FAB; active tab uses card pill behind icon + rose-deep label; Log uses olive circle with bg ring cutout and quiet "Log" caption
- **Labels:** Space Mono uppercase; mobile may use shortLabel (e.g. Shows)

### Signature: Poster Grid
- Posters are the visual center of gravity. Placeholder themes use `.poster-t*` gradients only when artwork is missing.
- Discover/library grids: 2 cols mobile → 4–5 cols desktop; calm gaps (`gap-3` / `lg:gap-4`)

## 6. Do's and Don'ts

### Do:
- **Do** keep Log (olive) one tap away on every main surface.
- **Do** use rose-deep for selection/active state and olive for commit actions.
- **Do** lead with posters and titles; keep chrome quiet.
- **Do** use Space Mono only for labels/controls; Inter for body; Anton for headlines.
- **Do** honor `prefers-reduced-motion` (global reduce already in `globals.css`).
- **Do** keep tap targets comfortable (~40px+) on mobile nav and primary actions.

### Don't:
- **Don't** ship generic Material / stock mobile bottom bars.
- **Don't** use loud social-feed patterns (flashy badges, neon accents, notification theater).
- **Don't** drift into neon dark-mode "crypto/SaaS" aesthetics.
- **Don't** add over-decorated chrome that competes with posters and content.
- **Don't** paint large decorative rose/olive gradients behind content.
- **Don't** stack multi-layer shadows or glow effects on idle UI.
- **Don't** use display fonts for buttons, tabs, or data labels.
- **Don't** invent non-standard nav affordances when a standard tab + primary action will do.
