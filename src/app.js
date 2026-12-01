
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { mountOwnerControlCenter } from "./owner-control-center.js";
import { mountDeveloperConsole } from "./developer-console.js";

const supabaseUrl = window.BRITUME_SUPABASE_URL;
const supabaseKey = window.BRITUME_SUPABASE_ANON_KEY;

const $ = id => document.getElementById(id);

const grid = $("appsGrid");
const statusMessage = $("statusMessage");
const searchInput = $("searchInput");

const loginButton = $("loginButton");
const signupButton = $("signupButton");
const logoutButton = $("logoutButton");

const authDialog = $("authDialog");
const authForm = $("authForm");
const authTitle = $("authTitle");
const authDescription = $("authDescription");
const authEmail = $("authEmail");
const authPassword = $("authPassword");
const authError = $("authError");
const authSubmit = $("authSubmit");
const switchAuth = $("switchAuth");

let supabase = null;
let allApps = [];
let currentUser = null;
let isPlatformOwner = false;
let authMode = "login";
let savedAppIds = new Set();
let reviewsByApp = new Map();
let activeView = "apps";
let developerProfile = null;

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[character]));

const setStatus = message => {
  if (statusMessage) statusMessage.textContent = message;
};

const formatPrice = (amount, currency) =>
  Number(amount || 0) <= 0
    ? "Free"
    : `${esc(currency || "USD")} ${Number(amount).toFixed(2)}`;

function prefGet(key, fallback = "") {
  try {
    return localStorage.getItem("britume-setting-" + key) ?? fallback;
  } catch {
    return fallback;
  }
}

function prefSet(key, value) {
  try {
    localStorage.setItem("britume-setting-" + key, String(value));
  } catch {}
}

function getPublicImageUrl(path) {
  if (!path || !supabase) return "";
  return supabase.storage.from("app-media").getPublicUrl(path).data?.publicUrl || "";
}

function averageRating(id) {
  const reviews = reviewsByApp.get(id) || [];
  return reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length
    : null;
}

function renderApps(apps) {
  if (!grid) return;

  grid.innerHTML = "";

  if (!apps.length) {
    grid.innerHTML = '<div class="empty-state"><h3>No apps yet</h3></div>';
    return;
  }

  for (const app of apps) {
    const card = document.createElement("article");
    card.className = "app-card";

    const image = getPublicImageUrl(app.icon_path);
    const rating = averageRating(app.id);
    const saved = savedAppIds.has(app.id);

    const icon = image
      ? `<img src="${esc(image)}" alt="" class="app-icon" loading="lazy">`
      : '<div class="app-icon app-icon-placeholder">B</div>';

    card.innerHTML = `
      <div class="app-card-top">
        ${icon}
        <div class="app-card-title">
          <h3>${esc(app.name)}</h3>
          <span class="category-label">${esc(app.category || "Apps")}</span>
        </div>
      </div>
      <p class="app-description">${esc(app.short_description || "Discover this app on BRITUME.")}</p>
      <div class="app-rating">
        <span>${rating === null ? "☆☆☆☆☆" : "★".repeat(Math.round(rating)) + "☆".repeat(5 - Math.round(rating))}</span>
        <small>${rating === null ? "No ratings yet" : `${rating.toFixed(1)} · ${(reviewsByApp.get(app.id) || []).length} reviews`}</small>
      </div>
      <div class="app-card-bottom">
        <strong>${formatPrice(app.price_amount, app.price_currency)}</strong>
        <button class="button button-outline save" data-id="${esc(app.id)}">${saved ? "♥ Saved" : "♡ Save"}</button>
        <button class="button button-primary get" data-id="${esc(app.id)}">Get app</button>
      </div>
      <button class="text-button review" data-id="${esc(app.id)}">Rate and review</button>
    `;

    grid.appendChild(card);
  }

  grid.querySelectorAll(".get").forEach(button => {
    button.onclick = () => handleGetApp(button.dataset.id);
  });

  grid.querySelectorAll(".save").forEach(button => {
    button.onclick = () => toggleSavedApp(button.dataset.id);
  });

  grid.querySelectorAll(".review").forEach(button => {
    button.onclick = () => openReviewDialog(button.dataset.id);
  });
}

function applyFilters() {
  if (!searchInput) return;

  const term = searchInput.value.trim().toLowerCase();

  let list = allApps.filter(app =>
    !term ||
    [
      app.name,
      app.short_description,
      app.description,
      app.category
    ].join(" ").toLowerCase().includes(term)
  );

  const preferred = prefGet("interests", "").split(",").filter(Boolean);

  if (preferred.length) {
    list = list.filter(app =>
      preferred.some(category =>
        String(app.category || "").toLowerCase() === category.toLowerCase()
      )
    );
  }

  if (activeView === "games") {
    list = list.filter(app =>
      /game|gaming|arcade|puzzle|action|casual/i.test(
        `${app.category || ""} ${app.name}`
      )
    );
  }

  if (activeView === "saved") {
    list = list.filter(app => savedAppIds.has(app.id));
  }

  renderApps(list);

  const count = $("appsCount");
  if (count) count.textContent = String(list.length);

  const title = $("appsBoardTitle");
  if (title) {
    title.textContent =
      activeView === "games"
        ? "Games"
        : activeView === "saved"
          ? "Saved apps"
          : "Apps";
  }

  setStatus(`${list.length} ${activeView === "saved" ? "saved" : "available"} ${activeView === "games" ? "games" : "apps"}`);
}

async function loadReviews() {
  const { data, error } = await supabase
    .from("reviews")
    .select("id,app_id,user_id,rating,title,body,created_at")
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

  const { data, error } = await supabase
    .from("wishlists")
    .select("app_id")
    .eq("user_id", currentUser.id);

  if (error) {
    console.warn("Saved apps could not be loaded:", error.message);
    return;
  }

  savedAppIds = new Set((data || []).map(item => item.app_id));
}

async function loadApps() {
  if (!supabase) return;

  setStatus("Loading published apps...");

  const { data, error } = await supabase
    .from("apps")
    .select("id,name,short_description,description,category,icon_path,price_amount,price_currency,status,published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Apps could not be loaded:", error);
    setStatus("Could not load apps. Check your Supabase connection and apps table policies.");
    return;
  }

  allApps = data || [];

  await loadReviews();
  await loadSavedApps();

  applyFilters();
  await loadAds();
}

function openAuth(mode) {
  if (!authDialog || !authError) return;

  authMode = mode;
  authError.textContent = "";

  const signup = mode === "signup";

  if (authTitle) authTitle.textContent = signup ? "Create account" : "Sign in";
  if (authDescription) {
    authDescription.textContent = signup
      ? "Create your BRITUME account."
      : "Sign in to your BRITUME account.";
  }

  if (authSubmit) {
    authSubmit.textContent = signup ? "Create account" : "Sign in";
  }

  if (switchAuth) {
    switchAuth.textContent = signup
      ? "Already have an account? Sign in"
      : "Create an account instead";
  }

  if (authPassword) {
    authPassword.autocomplete = signup ? "new-password" : "current-password";
  }

  if (!authDialog.open) authDialog.showModal();
}

async function updateAuthUI() {
  if (!supabase) return;

  const { data } = await supabase.auth.getUser();
  currentUser = data?.user || null;

  if (loginButton) loginButton.classList.toggle("hidden", !!currentUser);
  if (signupButton) signupButton.classList.toggle("hidden", !!currentUser);
  if (logoutButton) logoutButton.classList.toggle("hidden", !currentUser);

  const accountEmail = $("settingsAccountEmail");
  const settingsSignIn = $("settingsSignIn");

  if (accountEmail) accountEmail.textContent = currentUser?.email || "Not signed in";
  if (settingsSignIn) settingsSignIn.classList.toggle("hidden", !!currentUser);

  isPlatformOwner = false;

  if (currentUser) {
    const { data: role, error } = await supabase
      .from("platform_roles")
      .select("role")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) console.warn("Owner role check:", error.message);

    isPlatformOwner = role?.role === "owner";
  }

  const ownerNav = $("ownerNavButton");

  if (ownerNav) {
    ownerNav.classList.toggle("hidden", !isPlatformOwner);
  }

  developerProfile = null;

  if (currentUser) {
    const { data: profile, error } = await supabase
      .from("developer_profiles")
      .select("user_id")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) console.warn("Developer profile check:", error.message);

    developerProfile = profile || null;
  }

  const developerNav = $("developerNavButton");

  if (developerNav) {
    developerNav.classList.toggle("hidden", !developerProfile);
  }

  if (!isPlatformOwner && activeView === "owner") {
    navigate("home");
  }

  await loadSavedApps();

  if (activeView === "saved") {
    applyFilters();
  }

  await renderProfile();
}

function requireSignIn(message = "Please sign in to use this feature.") {
  if (currentUser) return true;

  openAuth("login");

  if (authError) authError.textContent = message;

  return false;
}

async function toggleSavedApp(id) {
  if (!requireSignIn("Sign in to save applications.")) return;

  if (savedAppIds.has(id)) {
    const { error } = await supabase
      .from("wishlists")
      .delete()
      .eq("user_id", currentUser.id)
      .eq("app_id", id);

    if (error) return alert(error.message);

    savedAppIds.delete(id);
  } else {
    const { error } = await supabase
      .from("wishlists")
      .insert({ user_id: currentUser.id, app_id: id });

    if (error) return alert(error.message);

    savedAppIds.add(id);
  }

  applyFilters();
}

async function handleGetApp(id) {
  if (!requireSignIn("Sign in before downloading an app.")) return;

  const app = allApps.find(item => item.id === id);
  if (!app) return;

  if (Number(app.price_amount || 0) > 0) {
    return alert("Secure checkout is not connected yet. No payment or download was made.");
  }

  const connection =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;

  if (
    prefGet("network", "any") === "wifi" &&
    connection?.type &&
    connection.type !== "wifi" &&
    !confirm("Your device does not appear to be on Wi-Fi. Continue downloading?")
  ) {
    return;
  }

  setStatus(`Preparing download for ${app.name}…`);

  const { data: version, error } = await supabase
    .from("app_versions")
    .select("id,artifact_path,version_name,version_code")
    .eq("app_id", id)
    .eq("review_status", "approved")
    .eq("is_current", true)
    .order("version_code", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !version?.artifact_path) {
    setStatus("No approved download is available yet.");
    return alert(error?.message || "No approved current release is available.");
  }

  const { data: signed, error: signedError } = await supabase
    .storage
    .from("app-builds")
    .createSignedUrl(version.artifact_path, 60);

  if (signedError || !signed?.signedUrl) {
    return alert(signedError?.message || "Secure download link unavailable.");
  }

  const { error: historyError } = await supabase
    .from("downloads")
    .insert({
      app_id: id,
      version_id: version.id,
      user_id: currentUser.id
    });

  if (historyError) {
    return alert(`Download history could not be saved: ${historyError.message}`);
  }

  window.location.assign(signed.signedUrl);
}

function ensureReviewDialog() {
  if ($("reviewDialog")) return;

  const dialog = document.createElement("dialog");
  dialog.id = "reviewDialog";
  dialog.className = "auth-dialog";

  dialog.innerHTML = `
    <form id="reviewForm">
      <button type="button" id="closeReviewDialog" class="dialog-close">×</button>
      <div class="auth-logo">★</div>
      <span class="eyebrow">COMMUNITY FEEDBACK</span>
      <h2>Rate this app</h2>
      <p id="reviewAppName" class="muted"></p>
      <label>Your rating</label>
      <select id="reviewRating">
        <option value="5">★★★★★ - Excellent</option>
        <option value="4">★★★★ - Very good</option>
        <option value="3">★★★ - Good</option>
        <option value="2">★★ - Needs improvement</option>
        <option value="1">★ - Poor</option>
      </select>
      <label>Review title (optional)</label>
      <input id="reviewTitle" maxlength="100">
      <label>Your review (optional)</label>
      <textarea id="reviewBody" rows="4" maxlength="2000"></textarea>
      <p id="reviewError" class="form-message"></p>
      <button class="button button-primary full-width">Submit review</button>
    </form>
  `;

  document.body.appendChild(dialog);

  $("closeReviewDialog").onclick = () => dialog.close();
  $("reviewForm").onsubmit = submitReview;
}

let reviewAppId = null;

function openReviewDialog(id) {
  if (!requireSignIn("Sign in before rating an application.")) return;

  ensureReviewDialog();

  reviewAppId = id;

  $("reviewAppName").textContent =
    allApps.find(app => app.id === id)?.name || "Application";

  $("reviewError").textContent = "";
  $("reviewDialog").showModal();
}

async function submitReview(event) {
  event.preventDefault();

  if (!currentUser || !reviewAppId) return;

  const { error } = await supabase
    .from("reviews")
    .upsert({
      app_id: reviewAppId,
      user_id: currentUser.id,
      rating: Number($("reviewRating").value),
      title: $("reviewTitle").value.trim() || null,
      body: $("reviewBody").value.trim() || null,
      moderation_status: "visible"
    }, {
      onConflict: "app_id,user_id"
    });

  if (error) {
    $("reviewError").textContent = error.message;
    return;
  }

  $("reviewDialog").close();
  event.target.reset();

  await loadReviews();
  applyFilters();
}

async function loadAds() {
  if (!supabase) return;

  const panel = $("adsContent");
  const board = $("discoverAdContent");
  const board2 = $("discoverAdContent2");

  if (panel) panel.textContent = "Loading sponsored promotions...";

  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("advertisements")
    .select("id,title,description,image_url,target_url,placement")
    .eq("status", "active")
    .lte("starts_at", now)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("created_at", { ascending: false });

  if (error) {
    if (panel) panel.textContent = "No sponsored campaigns available.";
    if (board) board.textContent = "Ad space available";
    if (board2) board2.textContent = "Ad space available";

    console.warn("Advertisements could not be loaded:", error.message);
    return;
  }

  const renderAd = ad => `
    <span class="category-label">Sponsored</span>
    <h3>${esc(ad.title)}</h3>
    ${ad.description ? `<p>${esc(ad.description)}</p>` : ""}
    ${ad.image_url ? `<img src="${esc(ad.image_url)}" alt="" loading="lazy">` : ""}
    ${ad.target_url ? `<a href="${esc(ad.target_url)}" target="_blank" rel="noopener noreferrer">Learn more ↗</a>` : ""}
  `;

  if (!data?.length) {
    if (panel) panel.innerHTML = '<div class="ad-empty">No sponsored ads yet.</div>';
    if (board) board.textContent = "Ad space available";
    if (board2) board2.textContent = "Ad space available";
    return;
  }

  if (panel) {
    panel.innerHTML = data
      .map(ad => `<article class="app-card">${renderAd(ad)}</article>`)
      .join("");
  }

  if (board) board.innerHTML = renderAd(data[0]);

  if (board2) {
    board2.innerHTML = data[1]
      ? renderAd(data[1])
      : '<span class="ad-placeholder">Your ad could appear here</span>';
  }
}

async function renderProfile() {
  const panel = $("profileContent");
  if (!panel) return;

  if (!currentUser) {
    panel.innerHTML = `
      <h3>Your BRITUME profile</h3>
      <p>Sign in to manage your account and saved applications.</p>
      <button id="profileSignIn" class="button button-primary">Sign in</button>
    `;

    $("profileSignIn").onclick = () => openAuth("login");
    return;
  }

  panel.innerHTML = `
    <h3>Welcome to BRITUME</h3>
    <p>${esc(currentUser.email)}</p>
    <p>Saved applications: ${savedAppIds.size}</p>
    <button id="profileSaved" class="button button-outline">View saved apps</button>
    <button id="profileSignOut" class="button button-outline">Sign out</button>
  `;

  $("profileSaved").onclick = () => navigate("saved");
  $("profileSignOut").onclick = () => {
    if (logoutButton) logoutButton.click();
  };
}

async function renderOwnerDashboard() {
  const panel = $("ownerDashboardContent");

  if (!panel || !currentUser || !isPlatformOwner) return;

  await mountOwnerControlCenter({
    supabase,
    user: currentUser,
    container: panel
  });
}

function navigate(view) {
  activeView = view;

  document.querySelectorAll("[data-view-panel]").forEach(panel => {
    const appView = [
      "home",
      "apps",
      "games",
      "saved",
      "search",
      "universal-search"
    ].includes(view);

    panel.classList.toggle(
      "hidden",
      panel.dataset.viewPanel === "apps"
        ? !appView
        : panel.dataset.viewPanel !== view
    );
  });

  document.querySelectorAll("[data-nav-view]").forEach(button => {
    button.setAttribute(
      "aria-current",
      button.dataset.navView === view ? "page" : "false"
    );
  });

  if (["search", "universal-search"].includes(view)) {
    navigate("apps");
    if (searchInput) searchInput.focus();
  } else if (["home", "apps", "games", "saved"].includes(view)) {
    $("apps")?.scrollIntoView({ behavior: "smooth" });
    applyFilters();
  } else if (view === "ads") {
    $("adsScreen")?.scrollIntoView({ behavior: "smooth" });
    loadAds();
  } else if (view === "profile") {
    $("profileScreen")?.scrollIntoView({ behavior: "smooth" });
    renderProfile();
  } else if (view === "settings") {
    $("settingsScreen")?.scrollIntoView({ behavior: "smooth" });
    loadSettingsPreferences();
  } else if (view === "owner") {
    if (!isPlatformOwner) return navigate("home");

    $("ownerScreen")?.scrollIntoView({ behavior: "smooth" });
    renderOwnerDashboard();
  } else if (view === "developer") {
    if (!requireSignIn("Sign in to open Developer Console.")) {
      return navigate("apps");
    }

    $("developerScreen")?.scrollIntoView({ behavior: "smooth" });

    const container = $("developerConsoleContent");

    if (container) {
      mountDeveloperConsole({
        supabase,
        user: currentUser,
        container
      });
    }
  }
}

document.querySelectorAll("[data-nav-view]").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.navView));
});

if (searchInput) {
  searchInput.addEventListener("input", () => {
    activeView = "apps";
    applyFilters();
  });
}

$("clearSearch")?.addEventListener("click", () => {
  if (!searchInput) return;

  searchInput.value = "";
  activeView = "apps";
  applyFilters();
  searchInput.focus();
});

if (authForm) {
  authForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!supabase || !authSubmit || !authError) return;

    authError.textContent = "";
    authSubmit.disabled = true;
    authSubmit.textContent = "Please wait...";

    const credentials = {
      email: authEmail.value.trim(),
      password: authPassword.value
    };

    const result = authMode === "signup"
      ? await supabase.auth.signUp(credentials)
      : await supabase.auth.signInWithPassword(credentials);

    authSubmit.disabled = false;
    authSubmit.textContent =
      authMode === "signup" ? "Create account" : "Sign in";

    if (result.error) {
      authError.textContent = result.error.message;
      return;
    }

    if (authMode === "signup" && !result.data.session) {
      authError.textContent =
        "Account created. Check your email to confirm, then sign in.";
      return;
    }

    authDialog?.close();
    authForm.reset();

    await updateAuthUI();
    await loadApps();
  });
}

if (switchAuth) {
  switchAuth.onclick = () =>
    openAuth(authMode === "login" ? "signup" : "login");
}

if (loginButton) loginButton.onclick = () => openAuth("login");
if (signupButton) signupButton.onclick = () => openAuth("signup");

$("closeDialog")?.addEventListener("click", () => authDialog?.close());

if (logoutButton) {
  logoutButton.onclick = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) return alert(error.message);

    await updateAuthUI();
    await loadApps();
    navigate("apps");
  };
}

async function openDeveloperConsole() {
  if (!requireSignIn("Sign in first to set up your developer account.")) {
    return;
  }

  const { data: profile, error } = await supabase
    .from("developer_profiles")
    .select("user_id")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) return alert(error.message);

  if (!profile) {
    const name = prompt("What is your developer or studio name?");

    if (!name || !name.trim()) return;

    const { error: saveError } = await supabase
      .from("developer_profiles")
      .upsert({
        user_id: currentUser.id,
        developer_name: name.trim(),
        contact_email: currentUser.email
      }, {
        onConflict: "user_id"
      });

    if (saveError) return alert(saveError.message);

    await updateAuthUI();
  }

  navigate("developer");
}

$("developerButton")?.addEventListener("click", openDeveloperConsole);

$("joinClosedTest")?.addEventListener("click", async () => {
  if (!requireSignIn("Sign in to join a closed test.")) return;

  const id = $("closedTestInvite")?.value.trim();
  const message = $("closedTestJoinMessage");

  if (!id) {
    if (message) message.textContent = "Enter the testing invitation ID.";
    return;
  }

  const { data, error } = await supabase.rpc(
    "join_britume_closed_test",
    { p_test_id: id }
  );

  if (message) {
    message.textContent = error
      ? error.message
      : `You joined the test. ${data.testers}/5 testers have joined.${
          data.started_at
            ? ` The 7-day countdown ends ${new Date(data.ends_at).toLocaleString()}.`
            : " The countdown begins when the fifth tester joins."
        }`;
  }
});

function loadSettingsPreferences() {
  const theme = $("settingsTheme");

  if (theme) {
    let selectedTheme = "light";

    try {
      selectedTheme = localStorage.getItem("britume-theme") || "light";
    } catch {}

    theme.value = selectedTheme;
  }

  [
    "locationPreference",
    "archivePreference",
    "optimisePreference",
    "communityPreference"
  ].forEach(id => {
    const element = $(id);
    if (element) element.checked = prefGet(id, "false") === "true";
  });

  const network = $("networkPreference");
  if (network) network.value = prefGet("network", "any");

  const gamerTag = $("gamerTag");
  if (gamerTag) gamerTag.value = prefGet("gamerTag", "");

  const interests = prefGet("interests", "").split(",").filter(Boolean);

  document.querySelectorAll("#interestsPanel input").forEach(input => {
    input.checked = interests.includes(input.value);
  });

  const notifications = $("notificationsStatus");

  if (notifications) {
    notifications.textContent =
      prefGet("notifications", "true") === "true" ? "On" : "Off";
  }

  const locationStatus = $("locationStatus");

  if (locationStatus && prefGet("locationPreference") === "true") {
    locationStatus.textContent =
      "Location permission was enabled on this device";
  }
}

[
  "locationPreference",
  "archivePreference",
  "optimisePreference",
  "communityPreference"
].forEach(id => {
  const element = $(id);

  if (!element) return;

  element.addEventListener("change", async () => {
    if (id === "locationPreference" && element.checked) {
      if (!navigator.geolocation) {
        element.checked = false;
        return alert("Location is not supported by this browser.");
      }

      navigator.geolocation.getCurrentPosition(
        () => {
          prefSet(id, true);

          const status = $("locationStatus");

          if (status) {
            status.textContent =
              "Permission granted. BRITUME does not store your coordinates.";
          }
        },
        error => {
          element.checked = false;

          alert(
            error.code === 1
              ? "Location permission was denied."
              : "Could not access device location."
          );
        },
        { timeout: 10000 }
      );

      return;
    }

    prefSet(id, element.checked);
  });
});

$("settingsTheme")?.addEventListener("change", event => {
  try {
    localStorage.setItem("britume-theme", event.target.value);
  } catch {}

  if (typeof window.BRITUME_APPLY_THEME === "function") {
    window.BRITUME_APPLY_THEME(event.target.value);
  }
});

$("networkPreference")?.addEventListener("change", event => {
  prefSet("network", event.target.value);
});

$("gamerTag")?.addEventListener("change", event => {
  prefSet("gamerTag", event.target.value.trim());
});

$("saveInterests")?.addEventListener("click", () => {
  const values = [
    ...document.querySelectorAll("#interestsPanel input:checked")
  ].map(input => input.value);

  prefSet("interests", values.join(","));

  alert("Your interests have been saved on this device.");
});

document.querySelectorAll("[data-settings-action]").forEach(button => {
  button.addEventListener("click", () => {
    const action = button.dataset.settingsAction;

    if (action === "account") {
      navigate("profile");
    } else if (action === "notifications") {
      const next = prefGet("notifications", "true") !== "true";

      prefSet("notifications", next);

      const status = $("notificationsStatus");
      if (status) status.textContent = next ? "On" : "Off";
    } else if (action === "interests") {
      $("interestsPanel")?.classList.toggle("hidden");
    } else if (action === "network") {
      $("networkPreference")?.focus();
    } else if (action === "family") {
      alert(
        "Age and family controls are not available yet. BRITUME does not currently provide parental-control profiles."
      );
    } else if (action === "feedback") {
      window.location.href =
        "mailto:heavenlyaltarministry@gmail.com?subject=BRITUME%20APP%20STORE%20Feedback";
    }
  });
});

$("settingsSignIn")?.addEventListener("click", () => openAuth("login"));

if (!supabaseUrl || !supabaseKey) {
  setStatus("Supabase configuration is missing. Check src/config.js.");

  const ads = $("adsContent");
  if (ads) ads.textContent = "Connect Supabase to load advertising campaigns.";
} else {
  supabase = createClient(supabaseUrl, supabaseKey);

  supabase.auth.onAuthStateChange(() => {
    updateAuthUI();
  });

  await updateAuthUI();
  await loadApps();
}
