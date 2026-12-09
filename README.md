# Yohai Is a Dev

A production-ready, Dark Cyber / Neon developer platform built with semantic HTML5, modular CSS3, Vanilla ES6+ JavaScript, and Supabase—engineered for zero-build deployment on **GitHub Pages**.

- **Live URL:** `https://yohai2014c.github.io/yohai-site/`
- **Backend:** Supabase (`https://okkalzqrtusospewbggc.supabase.co`)

## Features

- **Home & Live Deployments Ticker:** Real-time scrolling project bar, hero terminal, platform statistics, featured builds, and recent community activity.
- **Projects Directory:** Search, filter, sort, inspect details, external links, and full CRUD for Admins/Owner (plus optional user suggestions via `site_links`).
- **Cyber Arcade (6 Mini Games):** Neon Snake, Tic Tac Toe AI, Memory Match, Reaction Test, Number Guessing, and Click Speed Test with keyboard & touch support and local high scores.
- **Developer Community:** Authenticated posting with character limits, author role badges, and author/staff moderation.
- **Role-Based Access Control (`user`, `admin`, `owner`):** Enforced both in the UI and at the PostgreSQL Row-Level Security & RPC layer.
- **Admin & Owner Command Center:** Multi-tab dashboard for Overview, Projects, Users, Admin Roles, Ban Management, Community Moderation, Site Settings, and Security Posture.

## Setup & Deployment

1. **Configure Supabase Key:**
   Open `config.js` and replace `PASTE_YOUR_PUBLISHABLE_KEY_HERE` with your Supabase **Publishable / Anon Public Key** (never use the `service_role` key).
2. **Run SQL Migrations:**
   Follow the instructions in `supabase/README.md` in order (`01_schema.sql` → `03_functions.sql` → `02_security.sql` → `04_storage.sql`).
3. **Deploy to GitHub Pages:**
   Push all files in `yohai-site/` to your `yohai-site` repository, go to **Settings → Pages**, select `Deploy from a branch` (`main` / `/root`), and save.
