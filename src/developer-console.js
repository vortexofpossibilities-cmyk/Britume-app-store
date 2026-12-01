import { createAppListing, listMyApps } from './services/appStoreService.js';

const questions = [
 ['What type of app are you building?',['Game','Education','Business','Entertainment','Tools']],
 ['Who is your app for?',['Everyone','Children','Students','Workers','Businesses']],
 ['What is the main purpose?',['Learning','Entertainment','Communication','Productivity','Other']],
 ['Does your app need internet?',['Yes, always','Sometimes','No, works offline','Not sure','Other']],
 ['Can users create accounts?',['Yes','No','Optional','Guest mode only','Not sure']],
 ['Does your app collect user information?',['Yes','No','Only email','Only basic settings','Not sure']],
 ['Does your app show advertisements?',['Yes','No','Maybe later','Only in free version','Not sure']],
 ['Will your app be free?',['Free','Paid','Free with paid features','Free trial','Not decided']],
 ['Which devices will it support?',['Android phones','Android tablets','Both','Low-end phones','Not sure']],
 ['Does it work on slow internet?',['Yes','No','Partly','Offline','Not tested']],
 ['Does your app need location access?',['Yes','No','Optional','Only while using','Not sure']],
 ['Does your app use a camera or microphone?',['Camera','Microphone','Both','Neither','Not sure']],
 ['Does your app include purchases?',['Yes','No','Maybe later','Subscriptions','Not decided']],
 ['Have you tested the app yourself?',['Yes','No','A little','With friends','Not yet']],
 ['Does the app open without crashing?',['Yes','No','Sometimes','Not tested','Needs fixing']],
 ['Is the app content suitable for its age rating?',['Yes','No','Need to check','Adults only','Not sure']],
 ['Do you have permission for all images and sounds?',['Yes','No','Some are original','Need permission','Not sure']],
 ['Do you have a privacy policy?',['Yes','No','Working on it','Not required','Need help']],
 ['What languages does it support?',['English','Setswana','Multiple languages','No text','Other']],
 ['Are you ready to prepare closed testing?',['Yes','Not yet','Need to finish app','Need testers','Need help']]
];
const postQuestions = [
 ['Did the app work during testing?',['Yes','Mostly','No','Some features failed','Not sure']],
 ['Did testers find problems?',['No problems','A few','Many','No feedback yet','Not sure']],
 ['Have you fixed important problems?',['Yes','Some','No','No problems found','Still working']],
 ['Did the app crash?',['Never','Once','A few times','Often','Not sure']],
 ['Could testers use the main features?',['Yes','Mostly','No','Some features','Not sure']],
 ['Did you improve the app?',['Yes','No','Small changes','Major changes','Not needed']],
 ['Does the app work on different devices?',['Yes','Most devices','Only some','Not tested','Not sure']],
 ['Are your app icon and screenshots correct?',['Yes','Need changes','No screenshots','Updating them','Not sure']],
 ['Does your app follow BRITUME rules?',['Yes','Need to check','No','Need help','Not sure']],
 ['Are you ready to request release?',['Yes','Not yet','Need more testing','Need help','No']]
];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountDeveloperConsole({supabase,user,container}) {
 let step=0,answers={},profile=null;
 const render=()=>{
  container.innerHTML=`<div class="dev-console"><header class="dev-head"><div><span class="eyebrow">BRITUME DEVELOPER</span><h1>Developer Console</h1><p>Prepare, test and release your apps.</p></div><button class="button button-outline" id="devBackStore">Back to store</button></header><nav class="dev-tabs"><button data-tab="overview">Overview</button><button data-tab="setup">App setup</button><button data-tab="testing">Closed testing</button><button data-tab="release">Release</button></nav><div id="devContent"></div></div>`;
  container.querySelector('#devBackStore').onclick=()=>document.querySelector('[data-nav-view="apps"]')?.click();
  container.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));show('overview');
 };
 const show=async tab=>{const out=container.querySelector('#devContent');out.innerHTML='<p>Loading…</p>';
  if(tab==='overview'){let apps=[];try{apps=await listMyApps(supabase)}catch(e){}out.innerHTML=`<section class="dev-panel"><h2>Your developer workspace</h2><p>Manage app details, closed testing and release requests from here.</p><div class="dev-stats"><div><b>${apps.length}</b><small>My apps</small></div><div><b>5</b><small>Testers required</small></div><div><b>7 days</b><small>Testing period</small></div></div><button class="button button-primary" id="devStartSetup">Start app setup</button></section><section class="dev-panel"><h3>My apps</h3>${apps.length?apps.map(a=>`<p><b>${esc(a.name)}</b> · ${esc(a.status||'draft')}</p>`).join(''):'<p>No apps submitted yet.</p>'}</section>`;out.querySelector('#devStartSetup').onclick=()=>show('setup');}
  if(tab==='setup'){
   const {data:p}=await supabase.from('developer_profiles').select('*').eq('user_id',user.id).maybeSingle();profile=p||{};
   const {data:saved}=await supabase.from('developer_onboarding').select('answers').eq('user_id',user.id).maybeSingle();answers=saved?.answers||{};
   out.innerHTML=`<section class="dev-panel"><h2>Developer and app setup</h2><p>Answer these 20 simple questions. Choose one option for each question.</p><form id="devSetup"><div class="dev-fields"><label>Developer / studio name<input name="developerName" required value="${esc(profile.developer_name||'')}"></label><label>Contact email<input name="contactEmail" type="email" required value="${esc(profile.contact_email||user.email||'')}"></label><label>Website (optional)<input name="websiteUrl" type="url" value="${esc(profile.website_url||'')}"></label><label>Developer profile picture<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp"></label><label>App name<input name="name" required></label><label>Category<select name="category"><option>Tools</option><option>Education</option><option>Entertainment</option><option>Games</option><option>Business</option><option>Productivity</option><option>Social</option><option>Other</option></select></label><label>Android package name<input name="packageName" required placeholder="com.studio.app"></label><label>Version name<input name="versionName" value="1.0" required></label><label>Version code<input name="versionCode" type="number" value="1" min="1" required></label><label>Price amount<input name="priceAmount" type="number" value="0" min="0" step="0.01"></label><label>Currency<select name="priceCurrency"><option>USD</option><option>BWP</option></select></label><label>Short description<input name="shortDescription" maxlength="180" required></label><label class="wide-field">Full description<textarea name="description" rows="4"></textarea></label><label>App icon<input name="iconFile" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label><label>Promotional banner<input name="bannerFile" type="file" accept="image/png,image/jpeg,image/webp"></label><label class="wide-field">App screenshots (select multiple)<input name="screenshots" type="file" accept="image/png,image/jpeg,image/webp" multiple></label><label>APK or AAB file<input name="buildFile" type="file" accept=".apk,.aab" required></label><label>Privacy policy URL<input name="privacyPolicyUrl" type="url"></label><label>Release notes<input name="releaseNotes"></label></div><h3>20 quick questions</h3><div class="dev-questions">${questions.map((q,i)=>`<fieldset><legend>${i+1}. ${q[0]}</legend><div class="dev-options">${q[1].map((v,j)=>`<label><input type="radio" name="q${i}" value="${esc(v)}" ${answers['q'+i]===v?'checked':''} required><span>${esc(v)}</span></label>`).join('')}</div></fieldset>`).join('')}</div><p id="devMessage" class="form-message"></p><button class="button button-primary" type="submit">Confirm answers and submit app</button></form></section>`;
   out.querySelector('#devSetup').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,fd=new FormData(f),msg=out.querySelector('#devMessage'),btn=f.querySelector('button[type=submit]');btn.disabled=true;msg.textContent='Saving your answers and uploading files…';try{
    const a={};questions.forEach((q,i)=>a['q'+i]=fd.get('q'+i));
    const {error:qe}=await supabase.from('developer_onboarding').upsert({user_id:user.id,answers:a,completed:true},{onConflict:'user_id'});if(qe)throw qe;
    const result=await createAppListing(supabase,{developerName:fd.get('developerName'),contactEmail:fd.get('contactEmail'),websiteUrl:fd.get('websiteUrl'),name:fd.get('name'),category:fd.get('category'),packageName:fd.get('packageName'),versionName:fd.get('versionName'),versionCode:fd.get('versionCode'),priceAmount:fd.get('priceAmount'),priceCurrency:fd.get('priceCurrency'),shortDescription:fd.get('shortDescription'),description:fd.get('description'),iconFile:f.elements.iconFile.files[0]||null,bannerFile:f.elements.bannerFile.files[0]||null,buildFile:f.elements.buildFile.files[0],privacyPolicyUrl:fd.get('privacyPolicyUrl'),releaseNotes:fd.get('releaseNotes')});
    const files=[...f.elements.screenshots.files];for(let i=0;i<files.length;i++){const file=files[i];if(file.size>10*1024*1024)throw new Error('Each screenshot must be 10 MB or smaller.');const path=`${user.id}/${result.app.id}/screenshots/${Date.now()}-${i}-${file.name.replace(/[^a-z0-9._-]/gi,'-')}`;const {error:up}=await supabase.storage.from('app-media').upload(path,file,{upsert:false});if(up)throw up;const {error:db}=await supabase.from('app_screenshots').insert({app_id:result.app.id,user_id:user.id,storage_path:path,display_order:i});if(db)throw db;}
    msg.textContent=`${result.app.name} saved as a draft. Continue to Closed testing when ready.`;await show('overview');
   }catch(err){msg.textContent=err.message||'Could not save your app.';btn.disabled=false;}
   };
  }
  if(tab==='testing'){
   const {data:apps}=await supabase.from('apps').select('id,name,status').eq('developer_id',user.id).order('created_at',{ascending:false});
   out.innerHTML=`<section class="dev-panel"><h2>Closed testing</h2><p>Each app needs 5 different signed-in testers. The 7-day countdown starts automatically when the fifth tester joins.</p>${(apps||[]).length?(apps||[]).map(a=>`<div class="dev-app-row"><b>${esc(a.name)}</b><span>${esc(a.status)}</span><button class="button button-outline" data-test-app="${esc(a.id)}">Open testing</button></div>`).join(''):'<p>Submit an app first to see it here.</p>'}<p id="testMessage" class="form-message"></p></section>`;
   out.querySelectorAll('[data-test-app]').forEach(b=>b.onclick=async()=>{const {data,error}=await supabase.from('closed_tests').select('*').eq('app_id',b.dataset.testApp).maybeSingle();if(error){out.querySelector('#testMessage').textContent=error.message;return;}if(!data){const {error:ie}=await supabase.from('closed_tests').insert({app_id:b.dataset.testApp,developer_id:user.id,status:'collecting'});if(ie){out.querySelector('#testMessage').textContent=ie.message;return;}out.querySelector('#testMessage').textContent='Testing space created. Share the app testing invitation with 5 signed-in users.';}else{const {count}=await supabase.from('closed_testers').select('*',{count:'exact',head:true}).eq('test_id',data.id);const started=data.started_at?new Date(data.started_at).toLocaleString():'Not started';const ends=data.ends_at?new Date(data.ends_at).toLocaleString():'Waiting for fifth tester';out.querySelector('#testMessage').textContent=`Test ID: ${data.id} · ${count||0}/5 testers · Started: ${started} · Ends: ${ends}. Share this ID with testers; they can join once the join screen is enabled.`;}});
  }
  if(tab==='release'){
   const {data:apps}=await supabase.from('apps').select('id,name').eq('developer_id',user.id);out.innerHTML=`<section class="dev-panel"><h2>Release readiness</h2><p>After the seven-day test is complete, answer these 10 questions and request release review.</p><form id="releaseForm"><label>Choose app<select name="appId" required>${(apps||[]).map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}</select></label>${postQuestions.map((q,i)=>`<fieldset><legend>${i+1}. ${q[0]}</legend><div class="dev-options">${q[1].map(v=>`<label><input type="radio" name="r${i}" value="${esc(v)}" required><span>${esc(v)}</span></label>`).join('')}</div></fieldset>`).join('')}<p id="releaseMessage" class="form-message"></p><button class="button button-primary">Confirm and request release</button></form></section>`;
   out.querySelector('#releaseForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.currentTarget),a={};postQuestions.forEach((q,i)=>a['r'+i]=fd.get('r'+i));const {error}=await supabase.from('release_requests').insert({app_id:fd.get('appId'),developer_id:user.id,answers:a,status:'pending'});out.querySelector('#releaseMessage').textContent=error?error.message:'Release request submitted for BRITUME review.';};
  }
 };
 render();
}
