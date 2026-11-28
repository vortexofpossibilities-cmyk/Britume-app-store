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

if (
  !supabaseUrl ||
  !supabaseKey ||
  supabaseKey === "PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE"
) {
  statusMessage.textContent =
    "Add your Supabase publishable key in src/config.js to connect the marketplace.";
  throw new Error("Supabase configuration is incomplete.");
}

const supabase = createClient(supabaseUrl, supabaseKey);

let allApps = [];
let currentUser = null;
let authMode = "login";

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function formatPrice(amount, currency) {
  const price = Number(amount || 0);
  if (price <= 0) return "Free";

  return `${escapeHTML(currency || "USD")} ${price.toFixed(2)}`;
}

function getPublicImageUrl(path) {
  if (!path) return "";

  const { data } = supabase.storage
    .from("app-media")
    .getPublicUrl(path);

  return data?.publicUrl || "";
}

function renderApps(apps) {
  grid.innerHTML = "";

  if (!apps.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>No apps found</h3>
        <p>Try another search or category.</p>
      </div>
    `;
    return;
  }

  for (const app of apps) {
    const card = document.createElement("article");
    card.className = "app-card";

    const imageUrl = getPublicImageUrl(app.icon_path);
    const icon = imageUrl
      ? `<img src="${escapeHTML(imageUrl)}" alt="" class="app-icon" loading="lazy">`
      : `<div class="app-icon app-icon-placeholder">B</div>`;

    card.innerHTML = `
      <div class="app-card-top">
        ${icon}
        <div class="app-card-title">
          <h3>${escapeHTML(app.name)}</h3>
          <span class="category-label">${escapeHTML(app.category || "Apps")}</span>
        </div>
      </div>
      <p class="app-description">
        ${escapeHTML(app.short_description || "Discover this app on BRITUME.")}
      </p>
      <div class="app-card-bottom">
        <strong>${formatPrice(app.price_amount, app.price_currency)}</strong>
        <button class="button button-primary app-download-button"
          data-app-id="${escapeHTML(app.id)}">
          Get app
        </button>
      </div>
    `;

    grid.appendChild(card);
  }

  grid.querySelectorAll(".app-download-button").forEach(button => {
    button.addEventListener("click", () => {
      handleGetApp(button.dataset.appId);
    });
  });
}

function applyFilters() {
  const term = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;

  const filtered = allApps.filter(app => {
    const searchable = [
      app.name,
      app.short_description,
      app.description,
      app.category
    ].join(" ").toLowerCase();

    const matchesSearch = !term || searchable.includes(term);
    const matchesCategory = !category || app.category === category;

    return matchesSearch && matchesCategory;
  });

  renderApps(filtered);
}

async function loadApps() {
  statusMessage.textContent = "Loading published apps...";

  const { data, error } = await supabase
    .from("apps")
    .select(`
      id,
      name,
      short_description,
      description,
      category,
      icon_path,
      price_amount,
      price_currency,
      status,
      published_at
    `)
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Could not load apps:", error);
    statusMessage.textContent =
      "Could not load apps. Check your Supabase connection and apps table policies.";
    return;
  }

  allApps = data || [];

  const categories = [...new Set(
    allApps.map(app => app.category).filter(Boolean)
  )].sort();

  categoryFilter.innerHTML =
    '<option value="">All categories</option>';

  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  }

  statusMessage.textContent = allApps.length
    ? `${allApps.length} published app${allApps.length === 1 ? "" : "s"}`
    : "No published apps yet.";

  applyFilters();
}

function openAuth(mode) {
  authMode = mode;
  authError.textContent = "";

  const isSignup = mode === "signup";

  authTitle.textContent = isSignup ? "Create account" : "Sign in";
  authDescription.textContent = isSignup
    ? "Create your BRITUME account."
    : "Sign in to your BRITUME account.";

  authSubmit.textContent = isSignup ? "Create account" : "Sign in";
  switchAuth.textContent = isSignup
    ? "Already have an account? Sign in"
    : "Create an account instead";

  authPassword.autocomplete = isSignup ? "new-password" : "current-password";

  if (!authDialog.open) authDialog.showModal();
}

async function updateAuthUI() {
  const { data } = await supabase.auth.getUser();
  currentUser = data?.user || null;

  loginButton.classList.toggle("hidden", Boolean(currentUser));
  signupButton.classList.toggle("hidden", Boolean(currentUser));
  logoutButton.classList.toggle("hidden", !currentUser);
}

async function handleGetApp(appId) {
  if (!currentUser) {
    openAuth("login");
    authError.textContent = "Please sign in before downloading an app.";
    return;
  }

  const app = allApps.find(item => item.id === appId);
  if (!app) return;

  // Secure APK delivery and purchase verification must be implemented
  // on a trusted backend before real downloads are enabled.
  alert(
    `You selected ${app.name}.\n\nYour account is signed in, but secure app downloads are not connected yet.`
  );
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();

  authError.textContent = "";
  authSubmit.disabled = true;
  authSubmit.textContent = "Please wait...";

  const email = authEmail.value.trim();
  const password = authPassword.value;

  let result;

  if (authMode === "signup") {
    result = await supabase.auth.signUp({
      email,
      password
    });
  } else {
    result = await supabase.auth.signInWithPassword({
      email,
      password
    });
  }

  authSubmit.disabled = false;
  authSubmit.textContent =
    authMode === "signup" ? "Create account" : "Sign in";

  if (result.error) {
    authError.textContent = result.error.message;
    return;
  }

  if (authMode === "signup" && !result.data.session) {
    authError.textContent =
      "Account created. Check your email to confirm your address, then sign in.";
    return;
  }

  authDialog.close();
  authForm.reset();
  await updateAuthUI();
});

switchAuth.addEventListener("click", () => {
  openAuth(authMode === "login" ? "signup" : "login");
});

loginButton.addEventListener("click", () => openAuth("login"));
signupButton.addEventListener("click", () => openAuth("signup"));

document.getElementById("closeDialog").addEventListener("click", () => {
  authDialog.close();
});

logoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  await updateAuthUI();
});

developerButton.addEventListener("click", () => {
  if (!currentUser) {
    openAuth("login");
    authError.textContent =
      "Sign in first. The developer submission area will be connected separately.";
    return;
  }

  alert(
    "Your account is signed in. The Developer Console connection is a separate step and is not enabled on this marketplace page yet."
  );
});

searchInput.addEventListener("input", applyFilters);
categoryFilter.addEventListener("change", applyFilters);

supabase.auth.onAuthStateChange(() => {
  updateAuthUI();
});

await updateAuthUI();
await loadApps();
