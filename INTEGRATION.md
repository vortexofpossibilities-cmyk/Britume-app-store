# BRITUME OWNER CONTROL CENTER — integration package

This package adds the separate dark Owner Control Center to the existing BRITUME APP STORE. It does not replace the marketplace theme or Supabase configuration.

## Files
- `src/owner-control-center.js`
- `src/owner-control-center.css`

## Integrate into the current repository

1. Back up the repository first.
2. Copy both files into the existing `src/` directory.
3. In `index.html`, add this inside `<head>` after the existing `styles.css` link:

   `<link rel="stylesheet" href="./src/owner-control-center.css">`

4. Replace the existing `ownerScreen` section with:

   ```html
   <section id="ownerScreen" class="store-section hidden" data-view-panel="owner">
     <div id="ownerDashboardContent" aria-live="polite"></div>
   </section>
   ```

5. In `src/app.js`, add this import at the top:

   ```js
   import { mountOwnerControlCenter } from "./owner-control-center.js";
   ```

6. Replace the existing `renderOwnerDashboard()` function with:

   ```js
   async function renderOwnerDashboard() {
     const panel = document.getElementById("ownerDashboardContent");
     if (!panel || !currentUser || !isPlatformOwner) return;
     await mountOwnerControlCenter({ supabase, user: currentUser, container: panel });
   }
   ```

7. Commit and push. GitHub Pages should run the existing deployment workflow.

## What is connected now
- Owner role is checked against `platform_roles` before the control center renders.
- Overview metrics query `profiles`, `developer_profiles`, `apps`, `reports`, and `purchases`.
- Registration and app-submission charts use returned `created_at` records from Supabase.
- User, developer, application, advertisement, notification and owner-role tables are read-only views.
- Missing tables or denied queries display an error instead of fabricated figures.

## Deliberate limitations in this first build
- Finance shows purchase counts only. It does not invent revenue totals because the exact purchase amount/currency/payment schema must be confirmed.
- Storage shows the existing bucket names, but does not invent usage totals. Accurate usage and billing need a trusted backend inventory.
- No destructive actions, role changes, approvals, payouts, or settings mutations are exposed yet. Those need dedicated server-side authorization and audit logging.
- The browser must never contain a Supabase service-role or secret key.

The GitHub connector did not grant repository write permission during this session, so these files are supplied for manual integration rather than claiming they were committed or deployed.
