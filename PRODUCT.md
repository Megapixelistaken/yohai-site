# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Existing codebase, kept: static HTML, modular CSS, vanilla JavaScript, Supabase, no build step, GitHub Pages. The site is intended to live as a `.is-a.dev` subdomain.

## Users

The primary audience is the general public. Visitors arrive to discover Yohai's work, projects, experiments, and creative output. The site is a personal showcase owned and curated by Yohai.

## Product Purpose

Yohai Is a Dev is a personal website for presenting Yohai's projects, creations, and development work. Success means visitors can quickly understand what Yohai has made, explore selected work, and find the site's additional interactive content.

## Redesign Brief (confirmed by the owner)
The owner asked for a full redesign of the site so it looks better: a `.is-a.dev` site that shows off their projects. In scope, in the owner's words: redesign it, add features, make the UI/UX designs, redesign the minigames, "anything that will make it better". This extends the earlier Home-only pass to every surface (projects, games, community, about, auth, admin). Specific features to add are not yet chosen; they are open decisions to propose and confirm per surface.

## Positioning

A personal, creator-owned portfolio that brings Yohai's projects and experiments together with optional games and community features.

## Operating Context

Visitors browse the site on desktop and mobile. The owner maintains and curates the showcased projects and site content. The site is hosted as a static web application through GitHub Pages and uses Supabase for backend services.

## Capabilities and Constraints

- The current implementation uses semantic HTML, modular CSS, vanilla JavaScript, Supabase, and GitHub Pages; it has no build step.
- Existing areas include a home page, project directory, mini-games, community, account/profile flows, settings, about page, and an admin/owner command center.
- Project creation and curation are owner-controlled. The site is intended to showcase Yohai's work, not to become a public directory where visitors publish their own projects.
- Existing account roles and moderation features are documented in the repository README. Whether visitor-authored community posts remain part of the product is an open decision and must not be assumed during redesign.
- Preserve truthful project information and existing working functionality unless Yohai explicitly approves changing it.
- The redesign covers all pages and may add features, but new features must serve showing off projects or support it; the owner confirms each before it ships.
- The visual redesign may reorganize or simplify pages and navigation; it must not invent projects, user metrics, testimonials, or product capabilities.

## Brand Commitments

- Product/site name: Yohai Is a Dev.
- The site presents Yohai and Yohai's own work.
- No additional fixed visual identity or style constraints have been confirmed.

## Evidence on Hand

- `README.md` documents the current stack, deployment, projects directory, six original mini-games, community, role-based access, and admin/owner tools.
- `index.html` contains the current navigation and page structure.
- No verified portfolio case studies, testimonials, or external performance claims have been established; do not fabricate them.

## Product Principles

1. Make Yohai's own work the primary reason to visit.
2. Help visitors discover projects quickly.
3. Keep games and other experiments as supporting experiences.
4. Keep ownership and publishing control with Yohai.
5. Preserve working behavior and be honest about what the site can do.
