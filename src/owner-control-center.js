const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
const NAV = [
  ["overview","Overview","⌂"],["analytics","Analytics","▥"],["users","Users","♙"],
  ["developers","Developers","◇"],["applications","Applications","▦"],
  ["finances","Finances","＄"],["storage","Storage","▤"],["advertisements","Advertisements","▣"],
  ["security","Security","⬡"],["notifications","Notifications","✉"],["settings","Settings","⚙"]
];
export async function mountOwnerControlCenter({supabase,user,container}){
  if(!supabase||!user||!container)throw new Error("Owner dashboard needs an authenticated session.");
  const {data:role,error:roleError}=await supabase.from("platform_roles").select("role").eq("user_id",user.id).maybeSingle();
  if(roleError||role?.role!=="owner"){container.innerHTML='<div class="occ-denied">Access denied. This account is not registered as the platform owner.</div>';return;}
  let active="overview";
  container.innerHTML=`<div class="occ-shell"><aside class="occ-sidebar"><div class="occ-brand"><span class="occ-mark">B</span><div><b>BRITUME</b><small>OWNER CONTROL</small></div></div><div class="occ-nav-label">CONTROL CENTER</div><nav class="occ-nav">${NAV.map(([id,label,icon])=>`<button type="button" data-occ-nav="${id}" class="${id===active?"active":""}"><span>${icon}</span>${label}</button>`).join("")}</nav><div class="occ-side-foot">PRIVATE OWNER ACCESS</div></aside><section class="occ-main"><header class="occ-top"><div><span class="occ-kicker">BRITUME PLATFORM</span><h1 id="occ-title">Overview</h1></div><div class="occ-owner">${esc(user.email||"Owner account")} <span>● VERIFIED OWNER</span></div></header><div class="occ-mobile-nav">${NAV.map(([id,label])=>`<button type="button" data-occ-nav="${id}" class="${id===active?"active":""}">${label}</button>`).join("")}</div><div id="occ-content" class="occ-content"><p class="occ-loading">Loading platform overview…</p></div></section></div>`;
  const content=container.querySelector("#occ-content");
  async function count(table){const r=await supabase.from(table).select("*",{count:"exact",head:true});return r.error?{value:"—",error:r.error.message}:{value:(r.count||0).toLocaleString()};}
  async function render(){
    container.querySelectorAll("[data-occ-nav]").forEach(b=>b.classList.toggle("active",b.dataset.occNav===active));
    container.querySelector("#occ-title").textContent=NAV.find(x=>x[0]===active)?.[1]||"Overview";
    content.innerHTML='<p class="occ-loading">Loading data…</p>';
    if(active==="overview"||active==="analytics"){
      const tables=["profiles","developer_profiles","apps","purchases","notifications"];
      const labels=["Registered users","Developers","Applications","Purchases","Notifications"];
      const values=await Promise.all(tables.map(count));
      const latest=await supabase.from("apps").select("id,name,status,created_at").order("created_at",{ascending:false}).limit(8);
      content.innerHTML=`<div class="occ-welcome"><div><span>OWNER COMMAND</span><h2>${active==="overview"?"Platform at a glance":"Marketplace analytics"}</h2><p>Monitor activity across the BRITUME marketplace.</p></div><div class="occ-live">● LIVE DATA</div></div><div class="occ-stats">${values.map((v,i)=>`<article class="occ-stat"><small>${labels[i]}</small><strong>${v.value}</strong>${v.error?`<em>${esc(v.error)}</em>`:""}</article>`).join("")}</div><div class="occ-panel"><div class="occ-panel-head"><h3>Recently submitted applications</h3><span>Latest 8</span></div>${latest.error?`<p class="occ-error">${esc(latest.error.message)}</p>`:(latest.data||[]).length?`<div class="occ-table-wrap"><table><thead><tr><th>Application</th><th>Status</th><th>Submitted</th></tr></thead><tbody>${latest.data.map(a=>`<tr><td>${esc(a.name)}</td><td><span class="occ-status">${esc(a.status||"unknown")}</span></td><td>${a.created_at?new Date(a.created_at).toLocaleDateString():"—"}</td></tr>`).join("")}</tbody></table></div>`:"<p>No applications have been submitted.</p>"}</div>`;
      return;
    }
    const config={
      users:["profiles","id,email,created_at","Registered users"],
      developers:["developer_profiles","user_id,developer_name,contact_email,verification_status,created_at","Developer accounts"],
      applications:["apps","id,name,category,status,created_at","Applications"],
      finances:["purchases","id,user_id,app_id,status,created_at","Purchase records"],
      notifications:["notifications","id,user_id,title,created_at","Notifications"]
    };
    if(config[active]){
      const [table,columns,title]=config[active],r=await supabase.from(table).select(columns).order("created_at",{ascending:false}).limit(50);
      content.innerHTML=`<div class="occ-panel"><div class="occ-panel-head"><h3>${title}</h3><span>Latest 50 records</span></div>${r.error?`<p class="occ-error">Could not load ${esc(table)}: ${esc(r.error.message)}</p>`:(r.data||[]).length?`<div class="occ-table-wrap"><table><thead><tr>${columns.split(",").map(c=>`<th>${esc(c.replaceAll("_"," "))}</th>`).join("")}</tr></thead><tbody>${r.data.map(row=>`<tr>${columns.split(",").map(c=>`<td>${esc(row[c]??"—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:"<p>No records found.</p>"}</div>`;
      return;
    }
    const descriptions={
      storage:"Storage monitoring is read-only in this version. Review Supabase Storage buckets and usage in your Supabase dashboard.",
      advertisements:"Campaign management is not enabled in this owner interface yet. Active campaigns can be viewed in the public Ads section.",
      security:"Security overview. Owner access is verified against the platform_roles table on the server-backed Supabase query.",
      settings:"Platform settings are intentionally read-only here. No security, billing, or account settings have been changed."
    };
    content.innerHTML=`<div class="occ-panel"><div class="occ-panel-head"><h3>${NAV.find(x=>x[0]===active)?.[1]}</h3><span>Owner tools</span></div><p>${descriptions[active]||"This section is reserved for secure platform controls."}</p><p class="occ-note">No destructive actions are exposed in this build.</p></div>`;
  }
  container.querySelectorAll("[data-occ-nav]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.occNav;render();}));
  await render();
}
