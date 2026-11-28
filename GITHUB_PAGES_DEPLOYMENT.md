# Publish BRITUME APP STORE with GitHub Pages

This repository includes `.github/workflows/deploy.yml` for GitHub Actions deployment.

## Important: choose one Pages publishing method

Because this project includes a deployment workflow, use **GitHub Actions** as the Pages source. Do not select `Deploy from a branch` at the same time.

1. Push/commit the contents of this ZIP into the root of your GitHub repository's `main` branch.
2. Open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Open **Actions** and check the `Deploy BRITUME APP STORE to GitHub Pages` workflow.
5. When it completes successfully, open **Settings → Pages** to find the published URL.

The current `index.html` is a starter developer workspace. Its profile and app drafts are stored in the current browser only. It does not yet provide real Supabase authentication, real cloud profile persistence, app publishing, or payment processing.

The Supabase project URL and publishable key are not embedded in this deployment workflow. Never put a Supabase service-role key in a public website or GitHub repository.
