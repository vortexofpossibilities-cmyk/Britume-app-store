const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sections = [
  ["overview","Overview"],["analytics","Analytics"],["users","Users"],["developers","Developers"],
  ["apps","Applications"],["finances","Finances"],["storage","Storage"],["ads","Advertisements"],
  ["security","Security"],["notifications","Notifications"],["settings","Settings"]
];
const glyphs = ["▦","⌁","♙","⌘","▣","◈","▤","◉","⬡","♧","⚙"];
const fmt = n => Number(n || 0).toLocaleString();

function makeChart(rows, label) {
  const buckets = Array.from({length:7},(_,i)=>({
    label:new Date(Date.now()-(6-i)*86400000*30).toLocaleDateString(undefined,{month:"short"}), value:0
  }));
  for (const row of rows || []) {
    const date = new Date(row.created_at);
    if (Number.isNaN(date.getTime())) continue;
    const age = Math.floor((Date.now()-date.getTime())/(86400000*30));
    if (age >= 0 && age < 7) buckets[6-age].value++;
  }
  const max = Math.max(1,...buckets.map(x=>x.value));
  const points = buckets.map((b,i)=>({x:24+i*88,y:126-(b.value/max)*94}));
  const line = points.map(p=>p.x+","+p.y).join(" ");
  const area = "24,130 "+line+" 552,130";
  return `<div class="occ-chart"><div class="occ-chart-head"><span>${esc(label)}</span><small>Last 7 months</small></div>
  <svg viewBox="0 0 576 166" role="img" aria-label="${esc(label)} chart">
    <defs><linearGradient id="occFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#36b8ff" stop-opacity=".38"/><stop offset="1" stop-color="#36b8ff" stop-opacity="0"/></linearGradient></defs>
    <path d="M24 32H552 M24 79H552 M24 130H552" stroke="#ffffff20" stroke-dasharray="4 6"/>
    <polygon points="${area}" fill="url(#occFill)"/><polyline points="${line}" fill="none" stroke="#42c5ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4" fill="#ffce3a" stroke="#10151f" stroke-width="2"/>`).join("")}
    ${buckets.map((b,i)=>`<text x="${24+i*88}" y="154" text-anchor="middle" fill="#8995aa" font-size="10">${esc(b.label)}</text>`).join("")}
  </svg><div class="occ-chart-foot">Recorded events: <strong>${fmt(rows?.length || 0)}</strong></div></div>`;
}
async function count(supabase, table) {
  const {count,error}=await supabase.from(table).select("*",{count:"exact",head:true});
  return {value:error?null:count,error:error?.message||null};
}
async function readRows(supabase, table, columns, limit=100) {
  const {data,error}=await supabase.from(table).select(columns).order("created_at",{ascending:false}).limit(limit);
  return {data:data||[],error:error?.message||null};
}

export async function mountOwnerControlCenter({supabase,user,container}) {
  if (!container) return;
  container.innerHTML='<div class="occ-loading">VERIFYING OWNER ACCESS…</div>';
  const {data:role,error:roleError}=await supabase.from("platform_roles")
    .select("role").eq("user_id",user?.id).maybeSingle();
  if (roleError || role?.role!=="owner") {
    container.innerHTML='<div class="occ-denied"><h2>Access restricted</h2><p>Owner privileges could not be verified by Supabase.</p></div>';
    return;
  }

  let active="overview";
  const renderShell=()=>{
    container.innerHTML=`<div class="occ-shell">
      <aside class="occ-sidebar">
        <div class="occ-brand"><span class="occ-mark">B</span><div><b>BRITUME</b><small>OWNER CONTROL</small></div></div>
        <div class="occ-nav-label">CONTROL CENTER</div>
        <nav class="occ-nav">${sections.map(([id,label],i)=>`<button type="button" data-occ-view="${id}" class="${active===id?"active":""}"><span>${glyphs[i]}</span>${label}</button>`).join("")}</nav>
        <div class="occ-sidebar-foot"><i></i><span>OWNER SESSION VERIFIED</span></div>
      </aside>
      <main class="occ-main">
        <header class="occ-top"><div><small>BRITUME / PRIVATE SYSTEM</small><h1 id="occ-title">Overview</h1></div><div class="occ-live"><i></i> LIVE CONTROL</div></header>
        <nav class="occ-mobile-nav">${sections.map(([id,label],i)=>`<button type="button" data-occ-view="${id}" class="${active===id?"active":""}" aria-label="${label}"><span>${glyphs[i]}</span><small>${label}</small></button>`).join("")}</nav>
        <section id="occ-content" class="occ-content"><div class="occ-loading">LOADING PLATFORM DATA…</div></section>
      </main></div>`;
    container.querySelectorAll("[data-occ-view]").forEach(button=>button.addEventListener("click",()=>{
      active=button.dataset.occView; renderShell(); renderWindow();
    }));
  };
  async function renderWindow() {
    const panel=container.querySelector("#occ-content");
    if(!panel)return;
    const title=sections.find(s=>s[0]===active)?.[1]||"Overview";
    container.querySelector("#occ-title").textContent=title;
    panel.innerHTML='<div class="occ-loading">SYNCHRONIZING LIVE DATA…</div>';

    if(active==="overview"||active==="analytics") {
      const [users,developers,apps,reports,purchases,userRows,appRows]=await Promise.all([
        count(supabase,"profiles"),count(supabase,"developer_profiles"),count(supabase,"apps"),
        count(supabase,"reports"),count(supabase,"purchases"),
        readRows(supabase,"profiles","id,created_at",500),
        readRows(supabase,"apps","id,name,status,created_at",100)
      ]);
      const metric=(label,result,accent)=>`<article class="occ-card ${accent}"><small>${label}</small><strong>${result.value===null?"—":fmt(result.value)}</strong><span>${result.error?"DATA UNAVAILABLE":"SUPABASE VERIFIED"}</span></article>`;
      panel.innerHTML=`<div class="occ-welcome"><div><span class="occ-kicker">COMMAND SYSTEM / 01</span><h2>Platform intelligence.</h2><p>Operational overview for your BRITUME marketplace.</p></div><div class="occ-orb">B</div></div>
        <div class="occ-metrics">${metric("Registered users",users,"blue")}${metric("Developers",developers,"red")}${metric("Applications",apps,"yellow")}${metric("Purchases",purchases,"blue")}${metric("Reports",reports,"red")}</div>
        <div class="occ-grid-two">${makeChart(userRows.data,"User registrations")}${makeChart(appRows.data,"Application submissions")}</div>
        <article class="occ-panel"><div class="occ-panel-head"><h3>Latest applications</h3><span>RECENT ACTIVITY</span></div>
        ${appRows.error?`<p class="occ-muted">Could not load applications: ${esc(appRows.error)}</p>`:appRows.data.length?
          `<div class="occ-table-wrap"><table><thead><tr><th>APPLICATION</th><th>STATUS</th><th>CREATED</th></tr></thead><tbody>${appRows.data.slice(0,8).map(app=>`<tr><td>${esc(app.name)}</td><td><span class="occ-status">${esc(app.status||"unknown")}</span></td><td>${app.created_at?new Date(app.created_at).toLocaleDateString():"—"}</td></tr>`).join("")}</tbody></table></div>`:
          '<p class="occ-muted">No applications recorded yet.</p>'}</article>`;
      return;
    }

    const configs={
      users:["profiles","id,created_at","Registered accounts","Account records available under the current owner session."],
      developers:["developer_profiles","user_id,developer_name,contact_email,verification_status,created_at","Developer directory","Developer profile information returned by Supabase."],
      apps:["apps","id,name,category,status,created_at","Marketplace applications","Application listings and publication status."],
      ads:["advertisements","id,title,placement,status,created_at","Advertising campaigns","Campaign data visible to the authenticated owner."],
      notifications:["notifications","id,title,body,created_at","Platform notifications","Notifications available under the current owner session."]
    };
    if(configs[active]) {
      const [table,columns,heading,description]=configs[active];
      const result=await readRows(supabase,table,columns,100);
      panel.innerHTML=`<article class="occ-panel"><div class="occ-panel-head"><div><h3>${heading}</h3><p>${description}</p></div><span>${result.error?"QUERY ERROR":fmt(result.data.length)+" RECORDS"}</span></div>
      ${result.error?`<p class="occ-warning">Supabase did not return this data: ${esc(result.error)}</p>`:
      `<div class="occ-table-wrap"><table><thead><tr>${columns.split(",").map(c=>`<th>${esc(c.replaceAll("_"," ").toUpperCase())}</th>`).join("")}</tr></thead><tbody>
      ${result.data.map(row=>`<tr>${columns.split(",").map(c=>`<td>${esc(c==="created_at"&&row[c]?new Date(row[c]).toLocaleString():row[c]??"—")}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${columns.split(",").length}">No records found.</td></tr>`}</tbody></table></div>`}</article>`;
      return;
    }
    if(active==="finances") {
      const purchases=await count(supabase,"purchases");
      panel.innerHTML=`<div class="occ-metrics"><article class="occ-card yellow"><small>Recorded purchases</small><strong>${purchases.value===null?"—":fmt(purchases.value)}</strong><span>${purchases.error?"DATA UNAVAILABLE":"SUPABASE VERIFIED"}</span></article></div>
      <article class="occ-panel"><h3>Revenue reporting</h3><p class="occ-muted">Purchase totals are shown, but monetary revenue is not calculated until purchase amount, currency and payment-verification fields are confirmed. No revenue is estimated.</p></article>`;
      return;
    }
    if(active==="storage") {
      panel.innerHTML='<article class="occ-panel"><h3>Storage intelligence</h3><p class="occ-muted">Accurate usage and billing require a trusted backend inventory. This screen will not guess storage totals.</p><div class="occ-feature-row"><span>app-media</span><b>PUBLIC MEDIA BUCKET</b></div><div class="occ-feature-row"><span>app-builds</span><b>PRIVATE BUILD BUCKET</b></div></article>';
      return;
    }
    if(active==="security") {
      const {data:roles,error}=await supabase.from("platform_roles").select("user_id,role").limit(100);
      panel.innerHTML=`<article class="occ-panel"><h3>Owner access registry</h3><p class="occ-muted">Authorization is verified against platform_roles on entry.</p>
      ${error?`<p class="occ-warning">${esc(error.message)}</p>`:`<div class="occ-table-wrap"><table><thead><tr><th>USER ID</th><th>ROLE</th></tr></thead><tbody>${(roles||[]).map(row=>`<tr><td>${esc(row.user_id)}</td><td>${esc(row.role)}</td></tr>`).join("")}</tbody></table></div>`}</article>`;
      return;
    }
    panel.innerHTML=`<article class="occ-panel"><h3>${title}</h3><p class="occ-muted">${active==="settings"?"Owner settings are read-only in this first release. Sensitive configuration will be connected through verified backend actions.":"This module is prepared for its next secure integration stage."}</p>
      <div class="occ-feature-row"><span>OWNER AUTHORIZATION</span><b>VERIFIED</b></div><div class="occ-feature-row"><span>SUPABASE SESSION</span><b>CONNECTED</b></div><div class="occ-feature-row"><span>PUBLIC MARKETPLACE THEME</span><b>UNCHANGED</b></div></article>`;
  }
  renderShell();
  await renderWindow();
}
