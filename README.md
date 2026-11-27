# BRITUME APP STORE — Step 3 Developer Centre Starter

## Included
- Developer profile registration form (individual or business)
- Developer overview dashboard
- Application draft creation, listing and deletion
- Developer profile view and editing
- Basic account settings page
- Responsive desktop and mobile layout

## Important limitations
This is a front-end prototype. Developer profile and app drafts are stored in the browser's localStorage on this device only. They are not cloud accounts and are not protected by authentication. The sign-out button clears the local developer profile; it does not sign out of Supabase. Do not use this prototype to collect sensitive identity or business verification documents.

This ZIP is a separate Step 3 starter, not a merged replacement for the Step 1/Step 2 project. The developer screens can later be integrated into the shared BRITUME app and Supabase backend.

## Not included yet
- Real developer authentication or cloud profiles
- Identity/business verification
- APK/AAB uploads or private file storage
- App security scanning or moderation
- Publishing, app signing or distribution
- Sales, payments, commissions or payouts
- Analytics and customer reviews

These are planned for later roadmap steps.

## Run locally
Open `index.html` in a modern browser for the prototype. For best results, serve the folder using a local web server, such as `python -m http.server 8000`, then visit `http://localhost:8000`.

## Files
- `index.html` — developer centre screens
- `src/styles.css` — responsive styling
- `src/app.js` — local prototype interactions and draft storage
