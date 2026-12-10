# Yohai Is a Dev — Authentication + UI update

## Files in this package
- `style.css` — refreshed site styling and global `[hidden]` fix.
- `index.html` — removes the embedded authentication modal and the requested hero subtitle; removes duplicate stylesheet links.
- `js/app.js` — routes Sign In / auth-required events to the separate `auth.html` page.
- `auth.html` — standalone sign-in / sign-up page.
- `js/auth-page.js` — connects that page to the existing `js/auth.js` Supabase functions.

## Apply to your repository
Copy these files into the matching paths in your GitHub repository, replacing the existing files:
1. `style.css`
2. `index.html`
3. `js/app.js`
4. Add `auth.html`
5. Add `js/auth-page.js`

Do not replace `js/auth.js`, `js/supabase-client.js`, `config.js`, or your Supabase database. This update expects the existing files and Supabase setup to remain in place.

## Supabase dashboard settings
In Supabase Dashboard → Authentication → URL Configuration:
- Set Site URL to `https://yohai2014c.github.io/yohai-site/`
- Add `https://yohai2014c.github.io/yohai-site/**` to Redirect URLs (or the exact auth/index URLs if you prefer).

Keep email confirmation enabled if that is how your project is currently configured. When confirmation is required, the new page tells the user to check their email. The confirmation destination is controlled by your Supabase URL configuration.

## Important
- Never put a Supabase `service_role` key in browser code. The site should only use its existing publishable/anon key.
- The CSS `[hidden] { display: none !important; }` rule fixes overlays such as `#banned-screen` being visible while the HTML `hidden` attribute is set. It does not disable the ban system: removing `hidden` still allows the overlay to display.
- This package has not been deployed to your GitHub repository. Test it on your own repo after copying the files.
