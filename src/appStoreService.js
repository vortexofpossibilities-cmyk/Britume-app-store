/**
 * BRITUME-APP-STORE Step 5: app listing and release uploads.
 * Pass the already-configured Supabase JS v2 client from your application.
 * Never put a service-role key in browser code.
 */

const MEDIA_BUCKET = 'app-media';
const BUILDS_BUCKET = 'app-builds';
const MAX_BUILD_BYTES = 2 * 1024 * 1024 * 1024; // Must match Step 4 bucket limit.
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function safeFileName(name) {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
}

function makeSlug(name) {
  return name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function assertImage(file, label) {
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)) {
    throw new Error(`${label} must be PNG, JPG, WEBP, or SVG.`);
  }
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`${label} must be 10 MB or smaller.`);
}

function assertBuild(file) {
  if (!file) throw new Error('Choose an APK or AAB file.');
  if (!/\.(apk|aab)$/i.test(file.name)) throw new Error('The release file must end in .apk or .aab.');
  if (file.size > MAX_BUILD_BYTES) throw new Error('The release file exceeds the 2 GB storage limit.');
}

async function upload(supabase, bucket, path, file, contentType) {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600', upsert: false, contentType: contentType || file.type || 'application/octet-stream',
  });
  if (error) throw error;
  return path;
}

/** Create a draft listing, upload its media and first Android release. */
export async function createAppListing(supabase, input) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const user = auth?.user;
  if (!user) throw new Error('Sign in before uploading an app.');

  const name = input.name?.trim();
  const developerName = input.developerName?.trim();
  const versionName = input.versionName?.trim();
  const versionCode = Number(input.versionCode);
  if (!name || !developerName || !versionName || !Number.isSafeInteger(versionCode) || versionCode < 1) {
    throw new Error('Complete the app name, developer name, version name and positive version code.');
  }
  if (!input.packageName?.trim() || !/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(input.packageName.trim())) {
    throw new Error('Enter a valid Android package name, for example com.company.product.');
  }
  assertImage(input.iconFile, 'App icon');
  assertImage(input.bannerFile, 'Banner');
  assertBuild(input.buildFile);

  const { error: developerError } = await supabase.from('developer_profiles').upsert({
    user_id: user.id,
    developer_name: developerName,
    contact_email: input.contactEmail?.trim() || user.email || null,
    website_url: input.websiteUrl?.trim() || null,
  }, { onConflict: 'user_id' });
  if (developerError) throw developerError;

  const baseSlug = makeSlug(name) || 'app';
  const slug = `${baseSlug}-${user.id.slice(0, 8)}`;
  const { data: app, error: appError } = await supabase.from('apps').insert({
    developer_id: user.id,
    name,
    slug,
    short_description: input.shortDescription?.trim() || null,
    description: input.description?.trim() || null,
    category: input.category || null,
    package_name: input.packageName.trim(),
    price_amount: Number(input.priceAmount || 0),
    price_currency: (input.priceCurrency || 'USD').toUpperCase(),
    age_rating: input.ageRating || null,
    privacy_policy_url: input.privacyPolicyUrl?.trim() || null,
    status: 'draft',
  }).select('*').single();
  if (appError) throw appError;

  const uploadedPaths = [];
  try {
    let iconPath = null;
    let bannerPath = null;
    if (input.iconFile) {
      iconPath = `${user.id}/${app.id}/icon-${Date.now()}-${safeFileName(input.iconFile.name)}`;
      await upload(supabase, MEDIA_BUCKET, iconPath, input.iconFile, input.iconFile.type);
      uploadedPaths.push([MEDIA_BUCKET, iconPath]);
    }
    if (input.bannerFile) {
      bannerPath = `${user.id}/${app.id}/banner-${Date.now()}-${safeFileName(input.bannerFile.name)}`;
      await upload(supabase, MEDIA_BUCKET, bannerPath, input.bannerFile, input.bannerFile.type);
      uploadedPaths.push([MEDIA_BUCKET, bannerPath]);
    }
    if (iconPath || bannerPath) {
      const { error } = await supabase.from('apps').update({ icon_path: iconPath, banner_path: bannerPath }).eq('id', app.id);
      if (error) throw error;
    }

    const buildPath = `${user.id}/${app.id}/${versionCode}/${Date.now()}-${safeFileName(input.buildFile.name)}`;
    await upload(supabase, BUILDS_BUCKET, buildPath, input.buildFile, 'application/octet-stream');
    uploadedPaths.push([BUILDS_BUCKET, buildPath]);

    const { data: version, error: versionError } = await supabase.from('app_versions').insert({
      app_id: app.id,
      version_name: versionName,
      version_code: versionCode,
      platform: 'android',
      artifact_path: buildPath,
      file_size_bytes: input.buildFile.size,
      release_notes: input.releaseNotes?.trim() || null,
      review_status: 'pending',
      is_current: true,
    }).select('*').single();
    if (versionError) throw versionError;

    return { app: { ...app, icon_path: iconPath, banner_path: bannerPath }, version };
  } catch (error) {
    // Remove uploaded objects on failure; retain the draft app for diagnosis/retry.
    for (const [bucket, path] of uploadedPaths) {
      await supabase.storage.from(bucket).remove([path]).catch(() => {});
    }
    throw error;
  }
}

export async function listMyApps(supabase) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth?.user) throw new Error('Sign in to view your apps.');
  const { data, error } = await supabase.from('apps').select('*, app_versions(*)')
    .eq('developer_id', auth.user.id).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Update editable listing metadata. Publication/review status is intentionally not client-editable. */
export async function updateMyApp(supabase, appId, changes) {
  const allowed = ['name', 'short_description', 'description', 'category', 'price_amount', 'price_currency', 'age_rating', 'privacy_policy_url'];
  const patch = Object.fromEntries(Object.entries(changes).filter(([key, value]) => allowed.includes(key) && value !== undefined));
  const { data, error } = await supabase.from('apps').update(patch).eq('id', appId).select('*').single();
  if (error) throw error;
  return data;
}

/** Add a later Android release to an app owned by the signed-in developer. */
export async function uploadAppVersion(supabase, input) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth?.user) throw new Error('Sign in before uploading a release.');
  assertBuild(input.buildFile);
  const versionCode = Number(input.versionCode);
  if (!input.appId || !input.versionName?.trim() || !Number.isSafeInteger(versionCode) || versionCode < 1) {
    throw new Error('Choose an app and enter a version name and positive version code.');
  }
  const { data: app, error: appError } = await supabase.from('apps').select('id,developer_id').eq('id', input.appId).eq('developer_id', auth.user.id).single();
  if (appError) throw appError;
  const path = `${auth.user.id}/${app.id}/${versionCode}/${Date.now()}-${safeFileName(input.buildFile.name)}`;
  await upload(supabase, BUILDS_BUCKET, path, input.buildFile, 'application/octet-stream');
  const { data, error } = await supabase.from('app_versions').insert({
    app_id: app.id, version_name: input.versionName.trim(), version_code: versionCode,
    platform: 'android', artifact_path: path, file_size_bytes: input.buildFile.size,
    release_notes: input.releaseNotes?.trim() || null, review_status: 'pending', is_current: false,
  }).select('*').single();
  if (error) {
    await supabase.storage.from(BUILDS_BUCKET).remove([path]);
    throw error;
  }
  return data;
}
