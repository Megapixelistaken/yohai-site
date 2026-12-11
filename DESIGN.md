# Design system

## Surface
The home page is an experience-led personal portfolio. The work itself is the primary content; games and other site areas remain secondary destinations.

## Visual direction
A dark, technical workspace with a restrained acid-lime signal accent. The home page uses precise mono labels, oversized compact display typography, thin technical rules, and authored geometric linework rather than generic glass cards or stock imagery.

## Palette
- Canvas: `#070a12` and `#0b111b`
- Primary text: `#f1f5fb`
- Supporting text: `#a9b6c9`
- Signal accent: `#c5f36b`
- Secondary signals: muted blue and warm orange, used sparingly
- Borders: low-contrast cool grey-blue

## Typography
- Display: Space Grotesk
- Interface: Inter
- Technical labels: JetBrains Mono

## Home composition
1. Portfolio introduction with one primary action to Projects and a secondary action to Games.
2. Compact metadata strip for focus, toolkit, and live project count.
3. Selected work, populated from the existing Supabase projects collection.
4. Secondary exploration links for Games and About.

## Interaction and accessibility
- Existing data-nav navigation is reused.
- Featured projects are rendered from the existing project records; no sample projects or fabricated metrics are introduced.
- Project text is inserted with DOM text APIs, not HTML interpolation.
- Native buttons and links remain keyboard-operable; visible focus styling is inherited from the global system.
- The layout collapses to a single column on narrow screens.
- Respect the existing reduced-motion preference.

## Scope and preservation
This pass changes the Home surface only. Existing authentication, admin, projects CRUD, games, community, settings, contact form, and admin message inbox behavior are left intact.
