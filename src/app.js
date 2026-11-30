import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { mountOwnerControlCenter } from "./owner-control-center.js";
import { createAppListing } from "./services/appStoreService.js";

const supabaseUrl=window.BRITUME_SUPABASE_URL;
const supabaseKey=window.BRITUME_SUPABASE_ANON_KEY;
const $=id=>document.getElementById(id);
const grid=$("appsGrid"),statusMessage=$("statusMessage"),searchInput=$("searchInput");
const loginButton=$("loginButton"),signupButton=$("signupButton"),logoutButton=$("logoutButton");
const authDialog=$("authDialog"),authForm=$("authForm"),authTitle=$("authTitle"),authDescription=$("authDescription");
const authEmail=$("authEmail"),authPassword=$("authPassword"),authError=$("authError"),authSubmit=$("authSubmit"),switchAuth=$("switchAuth");
let supabase=null,allApps=[],currentUser=null,isPlatformOwner=false,authMode="login",savedAppIds=new Set(),reviewsByApp=new Map(),activeView="apps";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
const setStatus=m=>{if(statusMessage)statusMessage.textContent=m;};
const formatPrice=(a,c)=>Number(a||0)<=0?"Free":`${esc(c||"USD")} ${Number(a).toFixed(2)}`;
function getPublicImageUrl(path){return path?supabase.storage.from("app-media").getPublicUrl(path).data?.publicUrl||"":"";}
function averageRating(id){const r=reviewsByApp.get(id)||[];return r.length?r.reduce((s,x)=>s+Number(x.rating),0)/r.length:null;}
function renderApps(apps){
  grid.innerHTML="";
  if(!apps.length){grid.innerHTML='<div class="empty-state"><h3>No apps yet</h3></div>';return;}
  for(const app of apps){
    const card=document.createElement("article");card.className="app-card";
    const image=getPublicImageUrl(app.icon_path),rating=averageRating(app.id),saved=savedAppIds.has(app.id);
    const icon=image?`<img src="${esc(image)}" alt="" class="app-icon" loading="lazy">`:'<div class="app-icon app-icon-placeholder">B</div>';
    card.innerHTML=`<div class="app-card-top">${icon}<div class="app-card-title"><h3>${esc(app.name)}</h3><span class="category-label">${esc(app.category||"Apps")}</span></div></div><p class="app-description">${esc(app.short_description||"Discover this app on BRITUME.")}</p><div class="app-rating"><span>${rating===null?"☆☆☆☆☆":"★".repeat(Math.round(rating))+"☆".repeat(5-Math.round(rating))}</span><small>${rating===null?"No ratings yet":`${rating.toFixed(1)} · ${(reviewsByApp.get(app.id)||[]).length} reviews`}</small></div><div class="app-card-bottom"><strong>${formatPrice(app.price_amount,app.price_currency)}</strong><button class="button button-outline save" data-id="${esc(app.id)}">${saved?"♥ Saved":"♡ Save"}</button><button class="button button-primary get" data-id="${esc(app.id)}">Get app</button></div><button class="text-button review" data-id="${esc(app.id)}">Rate and review</button>`;
    grid.appendChild(card);
  }
  grid.querySelectorAll(".get").forEach(b=>b.onclick=()=>handleGetApp(b.dataset.id));
  grid.querySelectorAll(".save").forEach(b=>b.onclick=()=>toggleSavedApp(b.dataset.id));
  grid.querySelectorAll(".review").forEach(b=>b.onclick=()=>openReviewDialog(b.dataset.id));
}
function applyFilters(){
  const term=searchInput.value.trim().toLowerCase();
  let list=allApps.filter(a=>(!term||[a.name,a.short_description,a.description,a.category].join(" ").toLowerCase().includes(term)));
  const preferred=prefGet("interests","").split(",").filter(Boolean);
  if(preferred.length)list=list.filter(a=>preferred.some(c=>String(a.category||"").toLowerCase()===c.toLowerCase()));
  if(activeView==="games")list=list.filter(a=>/game|gaming|arcade|puzzle|action|casual/i.test(`${a.category||""} ${a.name}`));
  if(activeView==="saved")list=list.filter(a=>savedAppIds.has(a.id));
  renderApps(list);const count=$("appsCount");if(count)count.textContent=String(list.length);const title=$("appsBoardTitle");if(title)title.textContent=activeView==="games"?"Games":activeView==="saved"?"Saved apps":"Apps";setStatus(`${list.length} ${activeView==="saved"?"saved":"available"} ${activeView==="games"?"games":"apps"}`);
}
async function loadReviews(){
  const {data,error}=await supabase.from("reviews").select("id,app_id,user_id,rating,title,body,created_at").eq("moderation_status","visible");
  if(error){console.warn("Reviews could not be loaded:",error.message);return;}
  reviewsByApp=new Map();for(const r of data||[]){const a=reviewsByApp.get(r.app_id)||[];a.push(r);reviewsByApp.set(r.app_id,a);}
}
async function loadSavedApps(){
  savedAppIds=new Set();if(!currentUser)return;
  const {data,error}=await supabase.from("wishlists").select("app_id").eq("user_id",currentUser.id);
  if(error){console.warn("Saved apps could not be loaded:",error.message);return;}
  savedAppIds=new Set((data||[]).map(x=>x.app_id));
}
async function loadApps(){
  setStatus("Loading published apps...");
  const {data,error}=await supabase.from("apps").select("id,name,short_description,description,category,icon_path,price_amount,price_currency,status,published_at").eq("status","published").order("published_at",{ascending:false});
  if(error){console.error(error);setStatus("Could not load apps. Check your Supabase connection and apps table policies.");return;}
  allApps=data||[];
  await loadReviews();await loadSavedApps();applyFilters();await loadAds();
}
function openAuth(mode){authMode=mode;authError.textContent="";const signup=mode==="signup";authTitle.textContent=signup?"Create account":"Sign in";authDescription.textContent=signup?"Create your BRITUME account.":"Sign in to your BRITUME account.";authSubmit.textContent=signup?"Create account":"Sign in";switchAuth.textContent=signup?"Already have an account? Sign in":"Create an account instead";authPassword.autocomplete=signup?"new-password":"current-password";if(!authDialog.open)authDialog.showModal();}
async function updateAuthUI(){
  const {data}=await supabase.auth.getUser();currentUser=data?.user||null;
  loginButton.classList.toggle("hidden",!!currentUser);signupButton.classList.toggle("hidden",!!currentUser);logoutButton.classList.toggle("hidden",!currentUser);
  const accountEmail=$("settingsAccountEmail"),settingsSignIn=$("settingsSignIn");if(accountEmail)accountEmail.textContent=currentUser?.email||"Not signed in";if(settingsSignIn)settingsSignIn.classList.toggle("hidden",!!currentUser);
  isPlatformOwner=false;
  if(currentUser){const {data:role,error}=await supabase.from("platform_roles").select("role").eq("user_id",currentUser.id).maybeSingle();if(error)console.warn("Owner role check:",error.message);isPlatformOwner=role?.role==="owner";}
  const ownerNav=$("ownerNavButton");ownerNav.classList.toggle("hidden",!isPlatformOwner);
  if(!isPlatformOwner&&activeView==="owner")navigate("home");
  await loadSavedApps();if(activeView==="saved")applyFilters();await renderProfile();
}
function requireSignIn(message="Please sign in to use this feature."){if(currentUser)return true;openAuth("login");authError.textContent=message;return false;}
async function toggleSavedApp(id){
  if(!requireSignIn("Sign in to save applications."))return;
  if(savedAppIds.has(id)){const {error}=await supabase.from("wishlists").delete().eq("user_id",currentUser.id).eq("app_id",id);if(error)return alert(error.message);savedAppIds.delete(id);}
  else{const {error}=await supabase.from("wishlists").insert({user_id:currentUser.id,app_id:id});if(error)return alert(error.message);savedAppIds.add(id);}
  applyFilters();
}
async function handleGetApp(id){
  if(!requireSignIn("Sign in before downloading an app."))return;
  const app=allApps.find(a=>a.id===id);if(!app)return;
  if(Number(app.price_amount||0)>0)return alert("Secure checkout is not connected yet. No payment or download was made.");
  const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  if(prefGet("network","any")==="wifi"&&connection?.type&&connection.type!=="wifi"&&!confirm("Your device does not appear to be on Wi-Fi. Continue downloading?"))return;
  setStatus(`Preparing download for ${app.name}…`);
  const {data:v,error}=await supabase.from("app_versions").select("id,artifact_path,version_name,version_code").eq("app_id",id).eq("review_status","approved").eq("is_current",true).order("version_code",{ascending:false}).limit(1).maybeSingle();
  if(error||!v?.artifact_path){setStatus("No approved download is available yet.");return alert(error?.message||"No approved current release is available.");}
  const {data:s,error:se}=await supabase.storage.from("app-builds").createSignedUrl(v.artifact_path,60);
  if(se||!s?.signedUrl)return alert(se?.message||"Secure download link unavailable.");
  const {error:he}=await supabase.from("downloads").insert({app_id:id,version_id:v.id,user_id:currentUser.id});
  if(he)return alert(`Download history could not be saved: ${he.message}`);
  window.location.assign(s.signedUrl);
}
function ensureReviewDialog(){
  if($("reviewDialog"))return;
  const d=document.createElement("dialog");d.id="reviewDialog";d.className="auth-dialog";
  d.innerHTML=`<form id="reviewForm"><button type="button" id="closeReviewDialog" class="dialog-close">×</button><div class="auth-logo">★</div><span class="eyebrow">COMMUNITY FEEDBACK</span><h2>Rate this app</h2><p id="reviewAppName" class="muted"></p><label>Your rating</label><select id="reviewRating"><option value="5">★★★★★ - Excellent</option><option value="4">★★★★ - Very good</option><option value="3">★★★ - Good</option><option value="2">★★ - Needs improvement</option><option value="1">★ - Poor</option></select><label>Review title (optional)</label><input id="reviewTitle" maxlength="100"><label>Your review (optional)</label><textarea id="reviewBody" rows="4" maxlength="2000"></textarea><p id="reviewError" class="form-message"></p><button class="button button-primary full-width">Submit review</button></form>`;
  document.body.appendChild(d);$("closeReviewDialog").onclick=()=>d.close();$("reviewForm").onsubmit=submitReview;
}
let reviewAppId=null;
function openReviewDialog(id){if(!requireSignIn("Sign in before rating an application."))return;ensureReviewDialog();reviewAppId=id;$("reviewAppName").textContent=allApps.find(a=>a.id===id)?.name||"Application";$("reviewError").textContent="";$("reviewDialog").showModal();}
async function submitReview(e){
  e.preventDefault();if(!currentUser||!reviewAppId)return;
  const {error}=await supabase.from("reviews").upsert({app_id:reviewAppId,user_id:currentUser.id,rating:Number($("reviewRating").value),title:$("reviewTitle").value.trim()||null,body:$("reviewBody").value.trim()||null,moderation_status:"visible"},{onConflict:"app_id,user_id"});
  if(error){$("reviewError").textContent=error.message;return;}
  $("reviewDialog").close();e.target.reset();await loadReviews();applyFilters();
}
async function loadAds(){
  const panel=$("adsContent"),board=$("discoverAdContent"),board2=$("discoverAdContent2");
  if(panel)panel.textContent="Loading sponsored promotions...";
  const now=new Date().toISOString();
  const {data,error}=await supabase.from("advertisements").select("id,title,description,image_url,target_url,placement").eq("status","active").lte("starts_at",now).or(`ends_at.is.null,ends_at.gte.${now}`).order("created_at",{ascending:false});
  if(error){if(panel)panel.textContent="No sponsored campaigns available.";if(board)board.textContent="Ad space available";if(board2)board2.textContent="Ad space available";console.warn(error.message);return;}
  const html=a=>`<span class="category-label">Sponsored</span><h3>${esc(a.title)}</h3>${a.description?`<p>${esc(a.description)}</p>`:""}${a.image_url?`<img src="${esc(a.image_url)}" alt="" loading="lazy">`:""}${a.target_url?`<a href="${esc(a.target_url)}" target="_blank" rel="noopener noreferrer">Learn more ↗</a>`:""}`;
  if(!data?.length){if(panel)panel.innerHTML='<div class="ad-empty">No sponsored ads yet.</div>';if(board)board.textContent="Ad space available";if(board2)board2.textContent="Ad space available";return;}
  if(panel)panel.innerHTML=data.map(a=>`<article class="app-card">${html(a)}</article>`).join("");
  if(board)board.innerHTML=html(data[0]);
  if(board2)board2.innerHTML=data[1]?html(data[1]):'<span class="ad-placeholder">Your ad could appear here</span>';
}
async function renderProfile(){
  const p=$("profileContent");if(!p)return;
  if(!currentUser){p.innerHTML='<h3>Your BRITUME profile</h3><p>Sign in to manage your account and saved applications.</p><button id="profileSignIn" class="button button-primary">Sign in</button>';$("profileSignIn").onclick=()=>openAuth("login");return;}
  p.innerHTML=`<h3>Welcome to BRITUME</h3><p>${esc(currentUser.email)}</p><p>Saved applications: ${savedAppIds.size}</p><button id="profileSaved" class="button button-outline">View saved apps</button><button id="profileSignOut" class="button button-outline">Sign out</button>`;
  $("profileSaved").onclick=()=>navigate("saved");$("profileSignOut").onclick=()=>$("logoutButton").click();
}
async function renderOwnerDashboard(){
  const panel=$("ownerDashboardContent");if(!panel||!currentUser||!isPlatformOwner)return;
  await mountOwnerControlCenter({supabase,user:currentUser,container:panel});
}
function navigate(view){
  activeView=view;
  document.querySelectorAll("[data-view-panel]").forEach(p=>{const appView=["home","apps","games","saved","search","universal-search"].includes(view);p.classList.toggle("hidden",p.dataset.viewPanel==="apps"?!appView:p.dataset.viewPanel!==view);});
  document.querySelectorAll("[data-nav-view]").forEach(b=>b.setAttribute("aria-current",b.dataset.navView===view?"page":"false"));
  if(["search","universal-search"].includes(view)){navigate("apps");searchInput.focus();}
  else if(["home","apps","games","saved"].includes(view)){$("apps").scrollIntoView({behavior:"smooth"});applyFilters();}
  else if(view==="ads"){$("adsScreen").scrollIntoView({behavior:"smooth"});loadAds();}
  else if(view==="profile"){$("profileScreen").scrollIntoView({behavior:"smooth"});renderProfile();}
  else if(view==="settings"){$("settingsScreen").scrollIntoView({behavior:"smooth"});loadSettingsPreferences();}
  else if(view==="owner"){if(!isPlatformOwner)return navigate("home");$("ownerScreen").scrollIntoView({behavior:"smooth"});renderOwnerDashboard();}
}
document.querySelectorAll("[data-nav-view]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.navView)));
searchInput.addEventListener("input",()=>{activeView="apps";applyFilters();});
$("clearSearch").addEventListener("click",()=>{searchInput.value="";activeView="apps";applyFilters();searchInput.focus();});
authForm.addEventListener("submit",async e=>{
  e.preventDefault();authError.textContent="";authSubmit.disabled=true;authSubmit.textContent="Please wait...";
  const creds={email:authEmail.value.trim(),password:authPassword.value};
  const result=authMode==="signup"?await supabase.auth.signUp(creds):await supabase.auth.signInWithPassword(creds);
  authSubmit.disabled=false;authSubmit.textContent=authMode==="signup"?"Create account":"Sign in";
  if(result.error){authError.textContent=result.error.message;return;}
  if(authMode==="signup"&&!result.data.session){authError.textContent="Account created. Check your email to confirm, then sign in.";return;}
  authDialog.close();authForm.reset();await updateAuthUI();await loadApps();
});
switchAuth.onclick=()=>openAuth(authMode==="login"?"signup":"login");loginButton.onclick=()=>openAuth("login");signupButton.onclick=()=>openAuth("signup");$("closeDialog").onclick=()=>authDialog.close();
logoutButton.onclick=async()=>{const {error}=await supabase.auth.signOut();if(error)return alert(error.message);await updateAuthUI();await loadApps();navigate("apps");};
function openDeveloperDialog(profile=null){
  const d=$("developerDialog"),f=$("developerForm");
  if(profile){f.elements.developerName.value=profile.developer_name||"";f.elements.contactEmail.value=profile.contact_email||currentUser.email||"";f.elements.websiteUrl.value=profile.website_url||"";}
  else if(currentUser){f.elements.contactEmail.value=currentUser.email||"";}
  $("developerFormMessage").textContent="";d.showModal();
}
async function openDeveloperConsole(){
  if(!requireSignIn("Sign in first to set up your developer account."))return;
  const {data:profile,error}=await supabase.from("developer_profiles").select("developer_name,contact_email,website_url,verification_status").eq("user_id",currentUser.id).maybeSingle();
  if(error)return alert(`Could not check your developer profile: ${error.message}`);
  openDeveloperDialog(profile);
}
$("developerButton").onclick=openDeveloperConsole;
$("closeDeveloperDialog").onclick=()=>$("developerDialog").close();
$("developerForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!currentUser)return;
  const f=e.currentTarget,fd=new FormData(f),button=$("submitDeveloperApp"),message=$("developerFormMessage");
  const value=name=>String(fd.get(name)||"").trim();
  const buildFile=f.elements.buildFile.files[0];
  if(!buildFile){message.textContent="Choose your APK or AAB file.";return;}
  button.disabled=true;button.textContent="Uploading and saving...";message.textContent="Your app is being uploaded. Keep this page open.";
  try{
    const result=await createAppListing(supabase,{
      developerName:value("developerName"),contactEmail:value("contactEmail"),websiteUrl:value("websiteUrl"),
      name:value("name"),shortDescription:value("shortDescription"),description:value("description"),category:value("category"),
      packageName:value("packageName"),versionName:value("versionName"),versionCode:value("versionCode"),
      priceAmount:value("priceAmount"),priceCurrency:value("priceCurrency"),privacyPolicyUrl:value("privacyPolicyUrl"),
      releaseNotes:value("releaseNotes"),iconFile:f.elements.iconFile.files[0]||null,bannerFile:f.elements.bannerFile.files[0]||null,buildFile
    });
    message.textContent=`${result.app.name} was submitted as a draft. Its release is waiting for review.`;
    await loadApps();
    setTimeout(()=>$("developerDialog").close(),1600);
  }catch(error){message.textContent=error.message||"Could not submit the app.";}
  finally{button.disabled=false;button.textContent="Save details and submit app";}
});
function prefGet(key,fallback=""){try{return localStorage.getItem("britume-setting-"+key)??fallback;}catch(e){return fallback;}}
function prefSet(key,value){try{localStorage.setItem("britume-setting-"+key,String(value));}catch(e){}}
function loadSettingsPreferences(){
  const theme=$("settingsTheme");if(theme){let t="light";try{t=localStorage.getItem("britume-theme")||"light";}catch(e){}theme.value=t;}
  ["locationPreference","archivePreference","optimisePreference","communityPreference"].forEach(id=>{const el=$(id);if(el)el.checked=prefGet(id,"false")==="true";});
  const net=$("networkPreference");if(net)net.value=prefGet("network","any");const gamer=$("gamerTag");if(gamer)gamer.value=prefGet("gamerTag","");
  const interests=prefGet("interests","").split(",").filter(Boolean);document.querySelectorAll("#interestsPanel input").forEach(x=>x.checked=interests.includes(x.value));
  const n=$("notificationsStatus");if(n)n.textContent=prefGet("notifications","true")==="true"?"On":"Off";
  const ls=$("locationStatus");if(ls&&prefGet("locationPreference")==="true")ls.textContent="Location permission was enabled on this device";
}
["locationPreference","archivePreference","optimisePreference","communityPreference"].forEach(id=>{const el=$(id);if(el)el.addEventListener("change",async()=>{
  if(id==="locationPreference"&&el.checked){if(!navigator.geolocation){el.checked=false;return alert("Location is not supported by this browser.");}navigator.geolocation.getCurrentPosition(()=>{prefSet(id,true);$("locationStatus").textContent="Permission granted. BRITUME does not store your coordinates.";},err=>{el.checked=false;alert(err.code===1?"Location permission was denied.":"Could not access device location.");},{timeout:10000});return;}
  prefSet(id,el.checked);
});});
$("settingsTheme").addEventListener("change",e=>{try{localStorage.setItem("britume-theme",e.target.value);}catch(err){}window.BRITUME_APPLY_THEME(e.target.value);});
$("networkPreference").addEventListener("change",e=>prefSet("network",e.target.value));
$("gamerTag").addEventListener("change",e=>prefSet("gamerTag",e.target.value.trim()));
$("saveInterests").addEventListener("click",()=>{const values=[...document.querySelectorAll("#interestsPanel input:checked")].map(x=>x.value);prefSet("interests",values.join(","));alert("Your interests have been saved on this device.");});
document.querySelectorAll("[data-settings-action]").forEach(b=>b.addEventListener("click",()=>{const a=b.dataset.settingsAction;if(a==="account")navigate("profile");else if(a==="notifications"){const next=prefGet("notifications","true")!=="true";prefSet("notifications",next);$("notificationsStatus").textContent=next?"On":"Off";}else if(a==="interests")$("interestsPanel").classList.toggle("hidden");else if(a==="network")$("networkPreference").focus();else if(a==="family")alert("Age and family controls are not available yet. BRITUME does not currently provide parental-control profiles.");else if(a==="feedback")window.location.href="mailto:heavenlyaltarministry@gmail.com?subject=BRITUME%20APP%20STORE%20Feedback");}));
$("settingsSignIn").onclick=()=>openAuth("login");

if(!supabaseUrl||!supabaseKey){setStatus("Supabase configuration is missing. Check src/config.js.");$("adsContent").textContent="Connect Supabase to load advertising campaigns.";}
else{
  supabase=createClient(supabaseUrl,supabaseKey);
  supabase.auth.onAuthStateChange(()=>{updateAuthUI();});
  await updateAuthUI();await loadApps();
}
