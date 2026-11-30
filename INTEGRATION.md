# BRITUME Owner Control Center — integrated files

This package contains five files:
- `index.html`
- `src/app.js`
- `src/owner-control-center.js`
- `src/owner-control-center.css`
- `INTEGRATION.md`

## Install
Replace the matching files in your repository with these files, preserving your existing `src/styles.css` and `src/config.js`. Do not upload any Supabase secret/service-role key to the browser.

The Owner Dashboard checks `platform_roles.role` for the signed-in user's `user_id` and only mounts for the `owner` role.

## Important compatibility note
This replacement keeps the public app browsing, auth, saved apps, reviews, ads, downloads and profile flows represented in the supplied code. The developer registration/upload workflow from the supplied `app.js` is not reproduced in this package; the developer button reports that the workflow is not included. Do not replace your live app until you are comfortable with that limitation or provide the developer service workflow for integration.

Some owner sections are read-only. Tables/columns not present in your Supabase schema will show a Supabase error rather than fabricated data.
