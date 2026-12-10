Yohai Is a Dev — auth page fix

Upload these files to the matching paths in your GitHub repository:
- auth.html                  -> repository root (replace existing)
- js/auth-page.js            -> js/ (replace existing)
- css/auth-page.css          -> css/ (new file)

Then commit the changes. Do not replace auth.js, app.js, config.js, supabase-client.js, or supabase-setup.sql.

The new auth page adds:
- Dedicated responsive styling for the account page.
- Show/hide password eye button.
- Continue as guest link to index.html.

The main app code currently only protects the profile/admin routes; public pages remain browsable. If the site itself redirects guests, that behavior must be checked separately in the browser console and current page URL.
