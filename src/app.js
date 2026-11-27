(() => {
  const $ = id => document.getElementById(id);
  const PROFILE_KEY = "britumeDeveloperProfile";
  const APPS_KEY = "britumeDeveloperAppDrafts";
  let profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
  let apps = JSON.parse(localStorage.getItem(APPS_KEY) || "[]");
  const message = $("message");
  const say = (text, error=false) => { message.textContent=text; message.classList.toggle("error",error); };
  const pages = ["overview","apps","profile","settings"];

  function page(name) {
    $("register-page").classList.toggle("hidden", !!profile);
    pages.forEach(p => $(p+"-page").classList.toggle("hidden", !profile || p!==name));
    document.querySelectorAll(".nav").forEach(b => b.classList.toggle("active",b.dataset.page===name));
    $("signout").classList.toggle("hidden",!profile);
    say("");
    if(profile) render();
  }
  function render() {
    $("welcome-name").textContent = "Welcome, " + profile.name;
    $("app-count").textContent = apps.length;
    $("profile-public-name").textContent = profile.name;
    $("profile-public-email").textContent = profile.email;
    $("profile-public-country").textContent = profile.country;
    $("profile-avatar").textContent = (profile.name[0] || "D").toUpperCase();
    renderApps();
  }
  function renderApps() {
    $("app-count").textContent = apps.length;
    const list = $("app-list");
    if(!apps.length) { list.innerHTML = '<div class="empty">No app drafts yet. Create your first draft to get started.</div>'; return; }
    list.replaceChildren();
    apps.forEach(app => {
      const item=document.createElement("article"); item.className="app-item";
      const info=document.createElement("div");
      const title=document.createElement("b"); title.textContent=app.name;
      const desc=document.createElement("p"); desc.textContent=app.description;
      const meta=document.createElement("small"); meta.textContent=app.category+" · "+app.pricing+" · Draft";
      info.append(title,desc,meta);
      const remove=document.createElement("button"); remove.className="outline"; remove.textContent="Delete draft";
      remove.addEventListener("click",()=>{apps=apps.filter(x=>x.id!==app.id);saveApps();renderApps();say("Draft deleted.");});
      item.append(info,remove);list.append(item);
    });
  }
  function saveApps(){localStorage.setItem(APPS_KEY,JSON.stringify(apps));}
  document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>page(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.go)));
  $("developer-form").addEventListener("submit",e=>{
    e.preventDefault();
    profile={type:$("developer-type").value,name:$("developer-name").value.trim(),email:$("developer-email").value.trim(),country:$("developer-country").value.trim(),description:$("developer-description").value.trim()};
    localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
    page("overview");say("Developer profile draft created on this device.");
  });
  function openDialog(){ $("app-dialog").showModal(); }
  $("new-app").addEventListener("click",openDialog);
  $("new-app-2").addEventListener("click",openDialog);
  $("close-dialog").addEventListener("click",()=>$("app-dialog").close());
  $("app-form").addEventListener("submit",e=>{
    e.preventDefault();
    apps.unshift({id:Date.now(),name:$("app-name").value.trim(),description:$("app-description").value.trim(),category:$("app-category").value,pricing:$("app-pricing").value});
    saveApps();e.target.reset();$("app-dialog").close();renderApps();page("apps");say("App draft saved on this device.");
  });
  $("edit-profile").addEventListener("click",()=>{
    $("edit-name").value=profile.name;$("edit-email").value=profile.email;$("edit-country").value=profile.country;$("edit-description").value=profile.description||"";
    $("edit-form").classList.toggle("hidden");
  });
  $("edit-form").addEventListener("submit",e=>{
    e.preventDefault();profile={...profile,name:$("edit-name").value.trim(),email:$("edit-email").value.trim(),country:$("edit-country").value.trim(),description:$("edit-description").value.trim()};
    localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));$("edit-form").classList.add("hidden");render();say("Profile draft updated.");
  });
  $("signout").addEventListener("click",()=>{
    // This starter has no authenticated session; clearing the local developer workspace simulates leaving it.
    profile=null;localStorage.removeItem(PROFILE_KEY);page("overview");say("Local developer profile cleared.");
  });
  page("overview");
})();
