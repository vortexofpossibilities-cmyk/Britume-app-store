# BRITUME APP STORE — Step 2 Account Starter

This ZIP contains the customer account screens and a Supabase Auth integration starter.

## Included
- Sign-in screen
- Create-account screen with name, email, password confirmation and terms checkbox
- Password-reset email request
- Customer profile screen
- Sign-out
- Responsive styling

## Important status
This is a front-end starter, not a deployed or production-ready authentication service. Real registration and login are disabled until you connect your own Supabase project. The profile's downloads and purchase history are placeholders for later roadmap steps.

## Connect Supabase
1. Create a project at https://supabase.com/.
2. In the Supabase dashboard, open Project Settings → API (or API Keys).
3. Copy the Project URL and the anon/public key.
4. Open `src/config.js` and replace the two placeholder values.
5. In Supabase Authentication settings, enable email sign-ups and configure the site URL and redirect URLs for where you host this site.
6. For local testing, serve this folder through a local web server rather than opening the HTML as a file. For example, with Python installed, run `python -m http.server 8000` inside the folder and visit `http://localhost:8000`.
7. Test email confirmation and password reset using an email address you control.

## Security notes
- Only the Supabase anon/public key belongs in browser code.
- Never paste a service_role or secret key into `src/config.js`.
- Configure Supabase email confirmation, redirect URLs, rate limits and any required policies before launch.
- Add a privacy policy and terms page before accepting real users.
- Do not collect payments or store APKs in this Step 2 starter.

## Files
- `index.html` — account screens
- `src/styles.css` — responsive UI
- `src/config.js` — Supabase public configuration placeholders
- `src/app.js` — auth actions and screen switching
