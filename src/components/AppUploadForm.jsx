import React, { useState } from 'react';
import { createAppListing } from '../services/appStoreService.js';

const initial = {
  name: '', developerName: '', contactEmail: '', websiteUrl: '', packageName: '',
  shortDescription: '', description: '', category: '', priceAmount: '0', priceCurrency: 'USD',
  versionName: '1.0.0', versionCode: '1', releaseNotes: '', ageRating: '', privacyPolicyUrl: '',
};

/** Standalone upload wizard. Supply the configured Supabase JS v2 client as `supabase`. */
export default function AppUploadForm({ supabase, onCreated }) {
  const [form, setForm] = useState(initial);
  const [iconFile, setIconFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [buildFile, setBuildFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm((old) => ({ ...old, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try {
      const result = await createAppListing(supabase, { ...form, iconFile, bannerFile, buildFile });
      setMessage('Draft listing and first Android release uploaded successfully. The release is pending review.');
      setForm(initial); setIconFile(null); setBannerFile(null); setBuildFile(null);
      event.target.reset();
      onCreated?.(result);
    } catch (e) { setError(e?.message || 'Upload failed. Please try again.'); }
    finally { setBusy(false); }
  }

  const field = (label, key, props = {}) => <label className="britume-field">{label}<input value={form[key]} onChange={set(key)} {...props} /></label>;
  return <form className="britume-upload" onSubmit={submit}>
    <h2>Publish an app on BRITUME</h2>
    <p>Create a draft listing and upload its first Android APK/AAB release.</p>
    <fieldset><legend>1. Developer and app details</legend>
      {field('Developer name *', 'developerName', { required: true, maxLength: 100 })}
      {field('Contact email', 'contactEmail', { type: 'email' })}
      {field('Website', 'websiteUrl', { type: 'url' })}
      {field('App name *', 'name', { required: true, maxLength: 80 })}
      {field('Android package name *', 'packageName', { required: true, placeholder: 'com.company.product' })}
      <label className="britume-field">Category<select value={form.category} onChange={set('category')}><option value="">Choose category</option>{['Education','Games','Business','Productivity','Entertainment','Finance','Health & Fitness','Lifestyle','Tools','Other'].map(x => <option key={x}>{x}</option>)}</select></label>
      {field('Short description', 'shortDescription', { maxLength: 160 })}
      <label className="britume-field">Full description<textarea value={form.description} onChange={set('description')} rows={5} maxLength={10000} /></label>
      <div className="britume-two">{field('Price amount', 'priceAmount', { type: 'number', min: '0', step: '0.01' })}{field('Currency', 'priceCurrency', { maxLength: 3 })}</div>
      {field('Privacy policy URL', 'privacyPolicyUrl', { type: 'url' })}
      <label className="britume-field">Age rating<select value={form.ageRating} onChange={set('ageRating')}><option value="">Not selected</option>{['Everyone','3+','7+','12+','16+','18+'].map(x => <option key={x}>{x}</option>)}</select></label>
    </fieldset>
    <fieldset><legend>2. App images</legend>
      <label className="britume-field">App icon (PNG/JPG/WEBP/SVG, max 10 MB)<input type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => setIconFile(e.target.files?.[0] || null)} /></label>
      <label className="britume-field">Banner image (optional, max 10 MB)<input type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml" onChange={e => setBannerFile(e.target.files?.[0] || null)} /></label>
    </fieldset>
    <fieldset><legend>3. First Android release</legend>
      <div className="britume-two">{field('Version name *', 'versionName', { required: true, placeholder: '1.0.0' })}{field('Version code *', 'versionCode', { required: true, type: 'number', min: '1', step: '1' })}</div>
      <label className="britume-field">APK or AAB file * (max 2 GB)<input required type="file" accept=".apk,.aab,application/octet-stream,application/vnd.android.package-archive" onChange={e => setBuildFile(e.target.files?.[0] || null)} /></label>
      <label className="britume-field">Release notes<textarea value={form.releaseNotes} onChange={set('releaseNotes')} rows={3} maxLength={4000} /></label>
    </fieldset>
    {error && <p role="alert" className="britume-error">{error}</p>}
    {message && <p role="status" className="britume-success">{message}</p>}
    <button type="submit" disabled={busy || !supabase}>{busy ? 'Uploading…' : 'Save draft and upload release'}</button>
    <small>Uploads are private where required. This creates a draft; it does not publish the app or approve the release.</small>
  </form>;
}
