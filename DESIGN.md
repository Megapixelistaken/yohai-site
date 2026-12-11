---
name: Yohai Is a Dev
description: A mixtape world on a cobalt wall. Projects are cassettes, games are collectables, every surface is black lacquer with tape-yellow as the one action colour.
colors:
  wall: "#1c2fe8"
  wall-deep: "#1424b8"
  wall-light: "#3347ff"
  lacquer: "#0c0d16"
  lacquer-2: "#171827"
  lacquer-3: "#232538"
  ink: "#14141c"
  paper: "#f4f1ea"
  white: "#ffffff"
  grey-blue: "#d6d9ff"
  grey-blue-soft: "#b9bdf2"
  placeholder: "#9fa4e8"
  nav-text: "#e4e6ff"
  yellow: "#ffd400"
  yellow-hi: "#ffe34d"
  orange: "#ff5a1f"
  pink: "#ff4fa3"
  pink-hover: "#ff7fbb"
  green: "#18c08a"
  sky: "#7cc7ff"
  danger: "#ff6b6b"
  danger-hover: "#ff8e8e"
typography:
  display:
    fontFamily: "'Bricolage Grotesque', 'Heebo', 'Inter', sans-serif"
    fontSize: "clamp(38px, 6vw, 76px)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "'Bricolage Grotesque', 'Heebo', 'Inter', sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Bricolage Grotesque', 'Heebo', 'Inter', sans-serif"
    fontSize: "15px"
    fontWeight: 800
  marker:
    fontFamily: "'Permanent Marker', 'Heebo', cursive"
    fontSize: "14px"
    fontWeight: 400
  body:
    fontFamily: "'Atkinson Hyperlegible', 'Heebo', 'Inter', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  body-lg:
    fontFamily: "'Atkinson Hyperlegible', 'Heebo', 'Inter', sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Atkinson Hyperlegible', 'Heebo', 'Inter', sans-serif"
    fontSize: "15px"
    fontWeight: 700
  caption:
    fontFamily: "'Atkinson Hyperlegible', 'Heebo', 'Inter', sans-serif"
    fontSize: "13px"
    fontWeight: 400
rounded:
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  modal: "26px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "22px"
  xl: "30px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.white}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    padding: "10px 22px"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.white}"
    textColor: "{colors.wall-deep}"
  button-primary:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  button-primary-hover:
    backgroundColor: "{colors.yellow-hi}"
  button-secondary:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  button-secondary-hover:
    backgroundColor: "{colors.pink-hover}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  button-danger-hover:
    backgroundColor: "{colors.danger-hover}"
  button-ghost:
    backgroundColor: "{colors.lacquer-3}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
  button-ghost-hover:
    backgroundColor: "{colors.white}"
    textColor: "{colors.wall-deep}"
  button-sm:
    typography: "{typography.title}"
    padding: "7px 16px"
    height: "38px"
  button-lg:
    padding: "12px 28px"
    height: "52px"
  nav-bar:
    backgroundColor: "{colors.lacquer}"
    rounded: "{rounded.pill}"
    padding: "8px 10px 8px 18px"
  nav-item:
    textColor: "{colors.nav-text}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "42px"
  nav-item-active:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.lacquer-2}"
    textColor: "{colors.white}"
    typography: "{typography.body}"
    rounded: "14px"
    padding: "11px 16px"
    height: "46px"
  input-focus:
    backgroundColor: "{colors.lacquer}"
  project-card:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.white}"
    rounded: "22px"
    padding: "22px"
  game-card:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.white}"
    rounded: "{rounded.xl}"
  game-frame:
    backgroundColor: "{colors.lacquer}"
    rounded: "{rounded.xl}"
    padding: "14px"
  game-card-best:
    backgroundColor: "{colors.lacquer-3}"
    typography: "{typography.marker}"
    rounded: "{rounded.pill}"
    padding: "3px 12px"
  badge:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    typography: "{typography.marker}"
    rounded: "{rounded.pill}"
    padding: "3px 12px"
  modal-card:
    backgroundColor: "{colors.lacquer}"
    rounded: "{rounded.modal}"
  toast:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.white}"
    rounded: "{rounded.md}"
  stat-card:
    backgroundColor: "{colors.lacquer}"
    rounded: "{rounded.lg}"
  caption-text:
    textColor: "{colors.grey-blue}"
    typography: "{typography.caption}"
---

# Design System: Yohai Is a Dev

Scope: the Mixtape world is the whole site. `css/world.css` is loaded after the older `style.css`, `css/components.css`, `css/animations.css` and `css/responsive.css` and re-points their token names (`--bg`, `--surface`, `--text-secondary`, `--radius` and the rest) at the world, so every page that loads it inherits wall, lacquer, yellow, type and radii. `css/home.css` adds the Home rack (cassette player, spines, side switch), `css/games.css` the arcade hub and game stage; `js/games.js` ships six games (Snake, Breakout, Stack, Memory Match, Reaction Test, Tic Tac Toe) and `js/home.js` the rack behaviour.

Not yet reviewed or restyled: the admin and profile pages only inherit the tokens and the generic `.btn`, `.form-*`, `.stat-card`, `.profile-card`, `.admin-tab-btn` overrides in `world.css`; they were not individually checked. `auth.html` loads `world.css` but then `css/auth-page.css`, which still paints a dark neon look (radial teal and violet glows, a grid overlay, #070b14 background, Inter); it is outside this system and must not be copied.

## Overview

**Creative North Star: "The Mixtape Rack"**

The site is a mixtape world. Home is a rack of cassettes with one tape in a tilted player; the arcade is a shelf of collectable game cards; everything else is a lacquer-black object sitting on a flat cobalt wall. Shell colours (orange, pink, green, sky, yellow, paper) belong to collected things, and yellow is the single action colour.

The voice is loud, hand-made and friendly: marker-pen labels, sheared display titles, saturated plastic colour, physical motion (tapes eject and insert, cards tilt and lift, cards flip). It refuses the dark neon dashboard, glass, glow and gradient surfaces.

**Key Characteristics:**
- Flat cobalt wall (#1c2fe8) with lacquer (#0c0d16) for every panel, bar, card and modal.
- Top deck navigation: a lacquer pill bar with SVG icons, which becomes a bottom tape bar under 760px.
- Yellow (#ffd400) is the one action and "current" colour; shell colours never mean state.
- Display titles in Bricolage Grotesque 800, sheared skewX(-6deg); Permanent Marker for scores and small labels.
- Every button is a 999px pill; surfaces use 12, 16, 20, 24 and 26px corners.
- Motion is physical and easing is one curve; reduced motion collapses everything.

## Colors

A committed cobalt wall, black lacquer, cassette-plastic accents, and a cool grey-blue for secondary text.

### Primary
- **Cobalt Wall** (#1c2fe8): page background. **Cobalt Deep** (#1424b8): reaction pad rest state, skeleton shimmer base, and the text colour on a white-filled button hover. **Cobalt Light** (#3347ff): reaction result pad, tic tac toe winning cell, skeleton shimmer highlight.

### Secondary
- **Tape Yellow** (#ffd400): primary buttons, active nav item, active tab and mode, badges, stat values, links, selection, focus ring, input focus border. Hover is #ffe34d.
- **Shell colours** (orange #ff5a1f, pink #ff4fa3, green #18c08a, sky #7cc7ff, paper #f4f1ea, yellow): tape shells, project card top strips, game card art, game pieces. Pink is also the secondary button (hover #ff7fbb).
- **Danger Coral** (#ff6b6b): `--danger`, the danger button; hover #ff8e8e.

### Neutral
- **Lacquer** (#0c0d16), **Lacquer Raised** (#171827, inputs and Tic Tac Toe cells), **Lacquer Hover** (#232538).
- **Ink** (#14141c): text on yellow, pink, coral and shell colours. **Paper** (#f4f1ea): label strips, memory card faces, reaction chips. **White**: text on cobalt.
- **Grey Blue** (#d6d9ff): `--text-secondary`, `--muted`, captions (13px) and stat labels. **Soft Grey Blue** (#b9bdf2): `--subtle`. **Nav Text** (#e4e6ff): nav items and card body text. **Placeholder Lilac** (#9fa4e8): input placeholders.
- Hairlines are white at 16% (`--line`), 25% (input border) and 40% (`--line-strong`).

### Named Rules
**The One Play Colour Rule.** Yellow means "act here" or "this is current". Shell colours mark things you collect, never state.
**The Wall Stays Flat Rule.** The cobalt wall carries no gradient, glow, grid or orb; `world.css` hides the legacy overlays.

## Typography

**Display Font:** Bricolage Grotesque (then Heebo, Inter, sans-serif), weight 800.
**Marker Font:** Permanent Marker (then Heebo, cursive).
**Body Font:** Atkinson Hyperlegible (then Heebo, Inter, sans-serif). Heebo covers Hebrew.

### Hierarchy
- **Display** (800, clamp(38px, 6vw, 76px), 0.98, -0.035em, skewX(-6deg), balanced): page titles. Home project names run to clamp(40px, 6vw, 88px); game stage titles clamp(32px, 5vw, 56px); overlay titles clamp(34px, 6vw, 56px).
- **Headline** (800, 26px, 1.05, -0.02em): project card titles; game card titles are 28px/1.
- **Title** (800, 15px Bricolage): buttons (14px small, 17px large); play button on Home 19px.
- **Marker** (400, 14px badges and best chips; 16 to 24px scores, tallies and chips): never body text.
- **Body** (400, 16px, 1.55): default; descriptions 17 to 20px. **Body large** (18px, 1.5): page subtitle, empty state, greeting.
- **Label** (700, 15px): nav items and form labels. **Caption** (400, 13px, #d6d9ff): `.mono-xs`.

## Layout

The page is a centred shell, max 1360px, padded clamp(14px, 3vw, 32px), with the sticky deck bar on top and 28px before content. Cards use `repeat(auto-fill, minmax(290px, 1fr))` (projects) and `minmax(340px, 1fr)` (games) with a 22px gap. Home stacks blocks 30px apart (22px under 860px). Game stage content is centred at max 680px. Breakpoints: 900px (nav labels hide), 860px (Home stacks), 760px (nav becomes the bottom tape bar, cards go single column, toolbar stacks), 560px (game frame padding 14 to 8px). Spacing in use: 6, 8, 10, 12, 14, 16, 18, 22, 30px.

## Elevation & Depth

Colour does the layering: wall, lacquer, shell. Chrome, buttons and cards carry no shadow. Shadows are reserved for things that float or are grounded as objects, always in cobalt-tinted rgba(5, 8, 70, *), never black.

**Shadow Vocabulary:**
- `drop-shadow(0 22px 22px rgba(5, 8, 70, 0.55))`: Home cassette.
- `0 10px 30px rgba(5, 8, 70, 0.5)`: toasts and the mobile bottom tape bar.
- `0 30px 70px rgba(5, 8, 70, 0.6)`: modal card; backdrop is `rgba(5, 8, 70, 0.7)` with no blur.

### Named Rules
**The Cobalt Shadow Rule.** Where a shadow is needed it is blurred and tinted rgba(5, 8, 70, *); no black, no hard offset, no glow.

## Shapes

Buttons, nav, tabs, chips, badges and the deck bar are pills (999px). Surfaces: 12px (`--radius-sm`), 16px (`--radius-md`, toasts, memory cards, Tic Tac Toe cells), 20px (`--radius`, panels and stat cards), 24px (`--radius-lg`, game cards and frames, profile and composer cards), 26px (modal and banned cards). Inputs use 14px, project cards 22px, canvases 14px, the reaction pad 18px. Objects are tilted a hair: Home tape -3deg, game cards alternate -0.5deg and 0.5deg, project cards tilt -0.6deg on hover. Memory Match card backs use two radial hub holes to draw a cassette.

## Components

### Buttons
One family, all pills, 2px border, Bricolage 800. Base `.btn` is a white outline, transparent, 44px, 10px 22px; hover lifts 2px and fills white with cobalt-deep text; active drops 1px and scales 0.98; disabled is 55% opacity. Variants: **primary** (yellow, ink, hover #ffe34d), **secondary** (pink, hover #ff7fbb), **ghost** (white 10% wash, borderless; hover fills white), **danger** (#ff6b6b, hover #ff8e8e), sizes **sm** (38px, 14px) and **lg** (52px, 17px), **block**. The round **icon button** is 42px on a white 12% wash. Focus ring is 3px yellow with 3px offset.

### Navigation
The deck bar is a sticky lacquer pill (8px 10px 8px 18px) with the brand cassette mark, centred nav items, and action buttons at the end. Each item is a pill, 42px, 15px/700, an inline 19px outline SVG icon (2px stroke, round caps) and a label. Hover is a white 12% wash; active is yellow with ink text; press scales 0.95. Under 900px labels hide; under 760px the nav is a fixed bottom lacquer pill bar with 22px icons and a cobalt shadow.

### Cards
**Project card**: lacquer, 22px radius, a 14px strip in its shell colour (`--shell`) across the top, 26px title, yellow pill link; hover holds the card still and grows the strip to full height. **Game card**: borderless lacquer button, 24px radius, a 170px shell-coloured art block holding a flat SVG, a 28px title, 16px text, and a marker "best" chip. **Stat and setting cards**: lacquer, 20px, yellow Bricolage value over a grey-blue label.

### Inputs
Lacquer-raised (#171827) fields, 46px, 14px radius, 2px white 25% border (50% on hover), 16px text, #9fa4e8 placeholder. Focus turns the border yellow and the fill lacquer. Checkboxes and radios are 20px with a yellow accent.

### Game stage
A top bar with the sheared title and back button, a marker HUD (score 24px, best 20px in yellow), then a lacquer 24px frame (14px padding) holding a canvas (14px radius, touch-action none) or DOM board. The **overlay** sits inset 14px over the canvas at 88% lacquer with a sheared title, 17px text and a yellow button, entering with world-in. Memory Match is a grid of flip cards (yellow cassette backs, paper fronts); Reaction is a full-width 18px pad whose colour is the state (cobalt-deep rest, orange wait, green go, pink early); Tic Tac Toe has yellow X, pink O, drawn on with a stroke animation and pill mode toggles.

### Modals, toasts, badges
Modal card: lacquer, 26px, cobalt shadow. Toast: lacquer, 16px radius, 700 weight. Badge: yellow pill with marker 14px.

### Motion
Every motion uses `cubic-bezier(0.16, 1, 0.3, 1)` unless noted. `.page-view` enters with `world-in` (0.35s, 14px rise). Home tape ejects up 38px with a 7-degree tilt in 120ms on an ease-in, then drops in from 46px above over 340ms, clunks 7px past home and settles; reels spin up over 800ms, then turn 5s linear. The active nav pill glides between items (0.38s). Cards and tapes never move under the pointer: the hovered element holds still and a child (strip, art, spine) carries the motion. The score pops 1.22x when it changes. Memory cards flip with rotateY 0.4s after a deal-in; matches pop. The **sound toggle** is a small ghost button ("Sound on" / "Sound off", `aria-pressed`) stored in localStorage `yd-sound`; game audio is Web Audio and on by default. Under `prefers-reduced-motion`, `world.css` sets all animation and transition durations to 0.01ms, `home.css` stops reels and swaps tapes instantly, and `games.js` skips particles and screen shake.

## Do's and Don'ts

### Do:
- **Do** use cobalt #1c2fe8 flat as the wall and lacquer #0c0d16 for every panel, bar, card and modal.
- **Do** keep yellow #ffd400 as the single action and current-state colour, with hover #ffe34d.
- **Do** make every button, tab, chip and nav item a 999px pill, at least 38px high (44px by default).
- **Do** use Bricolage Grotesque 800 skewX(-6deg) for titles and Permanent Marker only for small labels, scores and tallies.
- **Do** use #d6d9ff for secondary text, #9fa4e8 for placeholders and #ff6b6b for danger (hover #ff8e8e).
- **Do** tint every real shadow rgba(5, 8, 70, *) and keep chrome shadow-free.
- **Do** ease with cubic-bezier(0.16, 1, 0.3, 1) and honour prefers-reduced-motion.
- **Do** keep a 3px yellow focus outline with 3px offset on every interactive element.

### Don't:
- **Don't** add gradients, glow, grid overlays, glass blur or neon to wall, chrome or cards.
- **Don't** use shell colours (orange, pink, green, sky) for UI state; they belong to collected objects, and pink only as the secondary button.
- **Don't** shadow buttons, nav or cards; only the cassette, toasts, the mobile tape bar and modals.
- **Don't** invent projects, scores or screenshots; content comes from real records.
- **Don't** copy `css/auth-page.css` or the pre-world rules in `style.css` and `css/components.css` into new work.
- **Don't** set body text below 13px or in Permanent Marker.
