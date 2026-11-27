# BRITUME-APP-STORE — Step 5: App Uploads & Listing Management

This package implements the next build stage: developer listing creation, app media uploads, first Android APK/AAB upload, and later version uploads. It is a frontend integration package for the existing React + Vite app; it does not replace your app or deploy itself.

## Included

- `src/services/appStoreService.js`: create a draft listing, upload icon/banner, upload a private APK/AAB, list the signed-in developer's apps, edit listing metadata, and upload later versions.
- `src/components/AppUploadForm.jsx`: a responsive multi-section React upload form.
- `britume-upload.css`: optional styling.

## Requirements

- Step 4 database migration and Storage buckets must already be installed in the linked Supabase project.
- The app must already have a Supabase JS v2 client configured and authentication working.
- The signed-in user must have permission to create a developer profile. Step 4 RLS controls ownership.
- Install `@supabase/supabase-js` if it is not already in your project. Do not create a second Supabase client if one already exists.

## Add to your existing app

1. Back up the repository and download/extract this ZIP.
2. Merge the `src/` folder into the repository's existing `src/` folder. Do not replace your existing app files.
3. Copy `britume-upload.css` to your frontend source or styles folder.
4. In a React page that is shown only to signed-in users, import the component and your existing Supabase client. Example (adjust the client import to the real file in your repo):

```jsx
import AppUploadForm from './components/AppUploadForm.jsx';
import { supabase } from './supabase.js';
import './britume-upload.css';

export default function DeveloperUploadPage() {
  return <AppUploadForm supabase={supabase} onCreated={({ app }) => console.log('Draft created:', app.id)} />;
}
```

If your client is exported as a default export or stored at another path, adjust only that import. Do not paste keys into this component.

## Available service functions

```js
import { listMyApps, updateMyApp, uploadAppVersion } from './services/appStoreService.js';
const apps = await listMyApps(supabase);
await updateMyApp(supabase, appId, { description: 'Updated description' });
await uploadAppVersion(supabase, { appId, versionName: '1.1.0', versionCode: 2, buildFile, releaseNotes: 'Bug fixes' });
```

## Important safeguards and limitations

- New listings are saved as `draft`; uploaded versions are `pending` review. The browser cannot approve or publish an app.
- APK/AAB files go to the private `app-builds` bucket. Listing images go to the public `app-media` bucket.
- The component does not create public download links. A later trusted backend step must check publication, approval, and purchase entitlement before issuing a short-lived signed download URL.
- The Step 4 schema permits developers to manage their own records. Confirm its migration is installed before using this package.
- The Step 4 bucket limit is 2 GB per build. Actual Supabase project/storage quotas and plan limits may be lower; verify them in your dashboard.
- Browser-side file extension and size checks are convenience checks, not malware scanning. Before public distribution, add server-side APK/AAB validation, malware scanning, package/signature checks, review tooling, rate limits, and resumable uploads for large files.
- This package has not been connected to your live GitHub repository or tested against your live Supabase project. It must be integrated and tested there.

## Test checklist

1. Sign in with a test developer account.
2. Confirm `developer_profiles` has a row for that user's UUID.
3. Create a test draft with a small test APK/AAB and optional icon.
4. Confirm the app row exists with `status = draft`.
5. Confirm the first version exists with `review_status = pending`.
6. Confirm the APK/AAB is in the private `app-builds` bucket and is not publicly accessible.
7. Sign in as a different user and confirm they cannot read or manage the first developer's draft/build.
8. Test duplicate version codes and invalid file types; they should fail without exposing a public file.

Do not apply a new database migration for this step; it uses the Step 4 tables and buckets.
