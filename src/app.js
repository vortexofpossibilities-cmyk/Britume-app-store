import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = window.BRITUME_SUPABASE_URL;
const supabaseKey = window.BRITUME_SUPABASE_ANON_KEY;
const grid = document.getElementById("appsGrid");
const statusMessage = document.getElementById("statusMessage");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const loginButton = document.getElementById("loginButton");
const signupButton = document.getElementById("signupButton");
const logoutButton = document.getElementById("logoutButton");
const developerButton = document.getElementById("developerButton");
const authDialog = document.getElementById("authDialog");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const authSubmit = document.getElementById("authSubmit");
const switchAuth = document.getElementById("switchAuth");

let supabase;
let allApps = [];
let currentUser = null;
let authMode = "login";
let savedAppIds = new Set();
let reviewsByApp = new Map();
let activeView = "home";

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[c]);
}
function formatPrice(amount, currency) {
  const price = Number(amount || 0);
  return price <= 0 ? "Free" : `${escapeHTML(currency || "USD")} ${price.toFixed(2)}`;
}
function getPublicImageUrl(path) {
  if (!path) return "";
  return supabase.storage.from("app-media").getPublicUrl(path).data?.publicUrl || "";
}
function averageRating(appId) {
  const reviews = reviewsByApp.get(appId) || [];
  if (!reviews.length) return null;
  return reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length;
}
function stars(value) {
  const rounded = Math.round(Number(value || 0));
  return "★".repeat(rounded) + "☆".repeat(5 - rounded);
}
function setStatus(message) {
  statusMessage.textContent = message;
}
function renderApps(apps) {
  grid.innerHTML = "";
  if (!apps.length) {
    grid.innerHTML = `<div class="empty-state"><h3>No apps found</h3><p>Try another search or category.</p></div>`;
    return;
  }
  for (const app of apps) {
    const card = document.createElement("article");
    card.className = "app-card";
    const imageUrl = getPublicImageUrl(app.icon_path);
    const icon = imageUrl
      ? `<img src="${escapeHTML(imageUrl)}" alt="" class="app-icon" loading="lazy">`
      : `<div class="app-icon app-icon-placeholder">B</div>`;
    const rating = averageRating(app.id);
    const isSaved = savedAppIds.has(app.id);
    card.innerHTML = `
      <div class="app-card-top">${icon}
        <div class="app-card-title"><h3>${escapeHTML(app.name)}</h3>
          <span class="category-label">${escapeHTML(app.category || "Apps")}</span></div>
      </div>
      <p class="app-description">${escapeHTML(app.short_description || "Discover this app on BRITUME.")}</p>
      <div class="app-rating" aria-label="${rating === null ? "Not rated yet" : `${rating.toFixed(1)} out of 5 stars`}">
        <span>${rating === null ? "☆☆☆☆☆" : stars(rating)}</span>
        <small>${rating === null ? "No ratings yet" : `${rating.toFixed(1)} · ${(reviewsByApp.get(app.id) || []).length} reviews`}</small>
      </div>
      <div class="app-card-bottom">
        <strong>${formatPrice(app.price_amount, app.price_currency)}</strong>
        <button class="button button-outline save-app-button" data-app-id="${escapeHTML(app.id)}" type="button" aria-pressed="${isSaved}">${isSaved ? "♥ Saved" : "♡ Save"}</button>
        <button class="button button-primary app-download-button" data-app-id="${escapeHTML(app.id)}" type="button">Get app</button>
      </div>
      <button class="text-button review-app-button" data-app-id="${escapeHTML(app.id)}" type="button">Rate and review</button>
    `;
    grid.appendChild(card);
  }
  grid.querySelectorAll(".app-download-button").forEach(button =>
    button.addEventListener("click", () => handleGetApp(button.dataset.appId)));
  grid.querySelectorAll(".save-app-button").forEach(button =>
    button.addEventListener("click", () => toggleSavedApp(button.dataset.appId)));
  grid.querySelectorAll(".review-app-button").forEach(button =>
    button.addEventListener("click", () => openReviewDialog(button.dataset.appId)));
}
function applyFilters() {
  const term = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  let list = allApps.filter(app => {
    const searchable = [app.name, app.short_description, app.description, app.category].join(" ").toLowerCase();
    return (!term || searchable.includes(term)) && (!category || app.category === category);
  });
  if (activeView === "games") list = list.filter(app => /game|gaming|arcade|puzzle|action|casual/i.test(`${app.category || ""} ${app.name}`));
  if (activeView === "saved") list = list.filter(app => savedAppIds.has(app.id));
  if (activeView === "home" || activeView === "apps" || activeView === "search" || activeView === "games" || activeView === "saved") {
    renderApps(list);
    setStatus(`${list.length} ${activeView === "saved" ? "saved" : "available"} application${list.length === 1 ? "" : "s"}`);
  }
}
async function loadReviews() {
  const { data, error } = await supabase.from("reviews")
    .select("id, app_id, user_id, rating, title, body, created_at")
    .eq("moderation_status", "visible");
  if (error) {
    console.warn("Reviews could not be loaded:", error.message);
    return;
  }
  reviewsByApp = new Map();
  for (const review of data || []) {
    const list = reviewsByApp.get(review.app_id) || [];
    list.push(review);
    reviewsByApp.set(review.app_id, list);
  }
}
async function loadSavedApps() {
  savedAppIds = new Set();
  if (!currentUser) return;
  const { data, error } = await supabase.from("wishlists").select("app_id").eq("user_id", currentUser.id);
  if (error) {
    console.warn("Saved apps could not be loaded:", error.message);
    return;
  }
  savedAppIds = new Set((data || []).map(row => row.app_id));
}
async function loadApps() {
  setStatus("Loading published apps...");
  const { data, error } = await supabase.from("apps")
    .select("id,name,short_description,description,category,icon_path,price_amount,price_currency,status,published_at")
    .eq("status", "published").order("published_at", { ascending: false });
  if (error) {
    console.error("Could not load apps:", error);
    setStatus("Could not load apps. Check your Supabase connection and apps table policies.");
    return;
  }
  allApps = data || [];
  const categories = [...new Set(allApps.map(app => app.category).filter(Boolean))].sort();
  categoryFilter.innerHTML = '<option value="">All categories</option>';
  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category; option.textContent = category; categoryFilter.appendChild(option);
  }
  await loadReviews();
  await loadSavedApps();
  applyFilters();
  await loadAds();
}
function openAuth(mode) {
  authMode = mode; authError.textContent = "";
  const signup = mode === "signup";
  authTitle.textContent = signup ? "Create account" : "Sign in";
  authDescription.textContent = signup ? "Create your BRITUME account." : "Sign in to your BRITUME account.";
  authSubmit.textContent = signup ? "Create account" : "Sign in";
  switchAuth.textContent = signup ? "Already have an account? Sign in" : "Create an account instead";
  authPassword.autocomplete = signup ? "new-password" : "current-password";
  if (!authDialog.open) authDialog.showModal();
}
async function updateAuthUI() {
  const { data } = await supabase.auth.getUser();
  currentUser = data?.user || null;
  loginButton.classList.toggle("hidden", Boolean(currentUser));
  signupButton.classList.toggle("hidden", Boolean(currentUser));
  logoutButton.classList.toggle("hidden", !currentUser);
  await loadSavedApps();
  if (activeView === "saved") applyFilters();
  renderProfile();
}
function requireSignIn(message = "Please sign in to use this feature.") {
  if (currentUser) return true;
  openAuth("login"); authError.textContent = message; return false;
}
async function toggleSavedApp(appId) {
  if (!requireSignIn("Sign in to save applications to your collection.")) return;
  if (savedAppIds.has(appId)) {
    const { error } = await supabase.from("wishlists").delete().eq("user_id", currentUser.id).eq("app_id", appId);
    if (error) return alert(`Could not remove saved app: ${error.message}`);
    savedAppIds.delete(appId);
  } else {
    const { error } = await supabase.from("wishlists").insert({ user_id: currentUser.id, app_id: appId });
    if (error) return alert(`Could not save app: ${error.message}`);
    savedAppIds.add(appId);
  }
  applyFilters();
}
async function handleGetApp(appId) {
  if (!requireSignIn("Please sign in before downloading an app.")) return;
  const app = allApps.find(item => item.id === appId);
  if (!app) return;
  alert(`You selected ${app.name}.\n\nThe secure download and purchase-verification flow still needs a trusted backend and approved release URL. No file has been downloaded.`);
}
function ensureReviewDialog() {
  if (document.getElementById("reviewDialog")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "reviewDialog"; dialog.className = "auth-dialog";
  dialog.innerHTML = `<form id="reviewForm">
    <button type="button" id="closeReviewDialog" class="dialog-close" aria-label="Close">×</button>
    <div class="auth-logo">★</div><span class="eyebrow">COMMUNITY FEEDBACK</span>
    <h2>Rate this app</h2><p id="reviewAppName" class="muted"></p>
    <label for="reviewRating">Your rating</label>
    <select id="reviewRating" required><option value="5">★★★★★ - Excellent</option><option value="4">★★★★ - Very good</option><option value="3">★★★ - Good</option><option value="2">★★ - Needs improvement</option><option value="1">★ - Poor</option></select>
    <label for="reviewTitle">Review title (optional)</label><input id="reviewTitle" maxlength="100" placeholder="Summarize your experience">
    <label for="reviewBody">Your review (optional)</label><textarea id="reviewBody" rows="4" maxlength="2000" placeholder="Share helpful feedback"></textarea>
    <p id="reviewError" class="form-message" role="alert"></p>
    <button class="button button-primary full-width" type="submit">Submit review</button>
  </form>`;
  document.body.appendChild(dialog);
  document.getElementById("closeReviewDialog").addEventListener("click", () => dialog.close());
  document.getElementById("reviewForm").addEventListener("submit", submitReview);
}
let reviewAppId = null;
function openReviewDialog(appId) {
  if (!requireSignIn("Sign in before rating an application.")) return;
  ensureReviewDialog(); reviewAppId = appId;
  const app = allApps.find(item => item.id === appId);
  document.getElementById("reviewAppName").textContent = app?.name || "Application";
  document.getElementById("reviewError").textContent = "";
  document.getElementById("reviewDialog").showModal();
}
async function submitReview(event) {
  event.preventDefault();
  if (!currentUser || !reviewAppId) return;
  const errorBox = document.getElementById("reviewError");
  const rating = Number(document.getElementById("reviewRating").value);
  const title = document.getElementById("reviewTitle").value.trim() || null;
  const body = document.getElementById("reviewBody").value.trim() || null;
  const { error } = await supabase.from("reviews").upsert({
    app_id: reviewAppId, user_id: currentUser.id, rating, title, body, moderation_status: "visible"
  }, { onConflict: "app_id,user_id" });
  if (error) { errorBox.textContent = error.message; return; }
  document.getElementById("reviewDialog").close();
  event.target.reset();
  await loadReviews(); applyFilters();
}
async function loadAds() {
  const panel = document.getElementById("adsContent");
  if (!panel) return;
  panel.textContent = "Loading sponsored promotions...";
  const now = new Date().toISOString();
  const { data, error } = await supabase.from("advertisements")
    .select("id,title,description,image_url,target_url,placement")
    .eq("status", "active")
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("created_at", { ascending: false });
  const inlineSlot = document.getElementById("inlineAdSlot");
  if (error) {
    panel.innerHTML = `<p>Sponsored promotions are not available yet. Apply the BRITUME advertising migration first.</p>`;
    if (inlineSlot) inlineSlot.classList.add("hidden");
    console.warn("Ads could not be loaded:", error.message); return;
  }
  if (!data?.length) {
    panel.innerHTML = `<h3>BRITUME Ads</h3><p>No sponsored promotions are running right now.</p><p>Advertising placements will appear here when approved campaigns are active.</p>`;
    if (inlineSlot) inlineSlot.classList.add("hidden");
    return;
  }
  const renderAd = ad => `<span class="category-label">Sponsored · ${escapeHTML(ad.placement || "Marketplace")}</span>
    <h3>${escapeHTML(ad.title)}</h3><p>${escapeHTML(ad.description || "")}</p>
    ${ad.image_url ? `<img src="${escapeHTML(ad.image_url)}" alt="" loading="lazy">` : ""}
    ${ad.target_url ? `<a class="button button-primary" href="${escapeHTML(ad.target_url)}" target="_blank" rel="noopener noreferrer">Learn more ↗</a>` : ""}`;
  panel.innerHTML = data.map(ad => `<article class="app-card">${renderAd(ad)}</article>`).join("");
  const featured = data.find(ad => ["marketplace","home","apps"].includes(ad.placement)) || data[0];
  if (inlineSlot) {
    inlineSlot.innerHTML = renderAd(featured);
    inlineSlot.classList.remove("hidden");
  }
}
function renderProfile() {
  const panel = document.getElementById("profileContent");
  if (!panel) return;
  if (!currentUser) {
    panel.innerHTML = `<h3>Your BRITUME profile</h3><p>Sign in to manage saved apps, reviews and account settings.</p><button id="profileSignIn" class="button button-primary" type="button">Sign in</button>`;
    document.getElementById("profileSignIn").addEventListener("click", () => openAuth("login"));
    return;
  }
  panel.innerHTML = `<h3>Welcome to BRITUME</h3><p>${escapeHTML(currentUser.email || "Signed-in user")}</p>
    <p>Saved applications: ${savedAppIds.size}</p>
    <button id="profileSaved" class="button button-outline" type="button">View saved apps</button>
    <button id="profileSignOut" class="button button-outline" type="button">Sign out</button>`;
  document.getElementById("profileSaved").addEventListener("click", () => navigate("saved"));
  document.getElementById("profileSignOut").addEventListener("click", () => logoutButton.click());
}
function navigate(view) {
  activeView = view;
  document.querySelectorAll("[data-view-panel]").forEach(panel => {
    const panelView = panel.dataset.viewPanel;
    const isAppView = ["home", "apps", "games", "saved", "search"].includes(view);
    panel.classList.toggle("hidden", panelView === "apps" ? !isAppView : panelView !== view);
  });
  document.querySelectorAll("[data-nav-view]").forEach(button => {
    const active = button.dataset.navView === view;
    button.setAttribute("aria-current", active ? "page" : "false");
  });
  if (view === "search") {
    document.getElementById("apps").scrollIntoView({ behavior: "smooth" });
    searchInput.focus();
  } else if (view === "home" || view === "apps" || view === "games" || view === "saved") {
    document.getElementById("apps").scrollIntoView({ behavior: "smooth" });
    applyFilters();
  } else if (view === "ads") {
    document.getElementById("adsScreen").scrollIntoView({ behavior: "smooth" }); loadAds();
  } else if (view === "profile") {
    renderProfile(); document.getElementById("profileScreen").scrollIntoView({ behavior: "smooth" });
  }
}
document.querySelectorAll("[data-nav-view]").forEach(button =>
  button.addEventListener("click", () => navigate(button.dataset.navView)));
searchInput.addEventListener("input", () => { if (activeView !== "search") activeView = "search"; applyFilters(); });
categoryFilter.addEventListener("change", applyFilters);

authForm.addEventListener("submit", async event => {
  event.preventDefault(); authError.textContent = ""; authSubmit.disabled = true; authSubmit.textContent = "Please wait...";
  const credentials = { email: authEmail.value.trim(), password: authPassword.value };
  const result = authMode === "signup"
    ? await supabase.auth.signUp(credentials)
    : await supabase.auth.signInWithPassword(credentials);
  authSubmit.disabled = false; authSubmit.textContent = authMode === "signup" ? "Create account" : "Sign in";
  if (result.error) { authError.textContent = result.error.message; return; }
  if (authMode === "signup" && !result.data.session) {
    authError.textContent = "Account created. Check your email to confirm your address, then sign in."; return;
  }
  authDialog.close(); authForm.reset(); await updateAuthUI(); await loadApps();
});
switchAuth.addEventListener("click", () => openAuth(authMode === "login" ? "signup" : "login"));
loginButton.addEventListener("click", () => openAuth("login"));
signupButton.addEventListener("click", () => openAuth("signup"));
document.getElementById("closeDialog").addEventListener("click", () => authDialog.close());
logoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) return alert(error.message);
  await updateAuthUI(); await loadApps();
});
async function openDeveloperConsole() {
  if (!requireSignIn("Sign in first to access the Developer Console.")) return;
  alert("Your account is signed in. The separate Developer Console workflow is not connected to this marketplace page yet.");
}
developerButton.addEventListener("click", openDeveloperConsole);
document.getElementById("developerBannerButton").addEventListener("click", openDeveloperConsole);

if (!supabaseUrl || !supabaseKey || supabaseKey === "PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE") {
  setStatus("Add your Supabase publishable key in src/config.js to connect the marketplace.");
  document.getElementById("adsContent").textContent = "Connect Supabase to load advertising campaigns.";
  renderProfile();
} else {
  supabase = createClient(supabaseUrl, supabaseKey);
  supabase.auth.onAuthStateChange(() => { updateAuthUI(); });
  await updateAuthUI();
  await loadApps();
}
