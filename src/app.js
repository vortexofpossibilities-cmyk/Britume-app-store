(() => {
  const $ = (id) => document.getElementById(id);
  const message = $("message");
  const forms = ["login-form", "signup-form", "reset-form"];
  let supabase = null;

  const configured = window.BRITUME_SUPABASE_URL &&
    window.BRITUME_SUPABASE_ANON_KEY &&
    !window.BRITUME_SUPABASE_URL.includes("YOUR-PROJECT") &&
    !window.BRITUME_SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");

  if (configured && window.supabase?.createClient) {
    supabase = window.supabase.createClient(
      window.BRITUME_SUPABASE_URL,
      window.BRITUME_SUPABASE_ANON_KEY
    );
  }

  function say(text, error = false) {
    message.textContent = text;
    message.classList.toggle("error", error);
  }
  function show(screen) {
    forms.forEach(id => $(id).classList.toggle("hidden", id !== `${screen}-form`));
    $("profile-screen").classList.toggle("hidden", screen !== "profile");
    document.querySelectorAll(".tab").forEach(btn =>
      btn.classList.toggle("active", btn.dataset.screen === screen));
    say("");
  }
  function requireBackend() {
    if (!supabase) {
      say("Connect Supabase first: edit src/config.js and follow README.md.", true);
      return false;
    }
    return true;
  }
  function showProfile(user) {
    $("profile-name").textContent = user.user_metadata?.full_name || "Your account";
    $("profile-email").textContent = user.email || "";
    $("avatar").textContent = ($("profile-name").textContent.trim()[0] || "B").toUpperCase();
    forms.forEach(id => $(id).classList.add("hidden"));
    $("profile-screen").classList.remove("hidden");
    document.querySelectorAll(".tab").forEach(btn => btn.classList.remove("active"));
    say("You're signed in.");
  }

  document.querySelectorAll(".tab").forEach(btn =>
    btn.addEventListener("click", () => show(btn.dataset.screen)));
  $("show-reset").addEventListener("click", () => show("reset"));
  $("back-login").addEventListener("click", () => show("login"));

  $("signup-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!requireBackend()) return;
    const password = $("signup-password").value;
    if (password !== $("signup-confirm").value) return say("The passwords do not match.", true);
    const button = event.submitter; button.disabled = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: $("signup-email").value.trim(),
        password,
        options: { data: { full_name: $("signup-name").value.trim() } }
      });
      if (error) throw error;
      if (data.session && data.user) showProfile(data.user);
      else say("Account created. Check your email to verify your address before signing in.");
      event.target.reset();
    } catch (e) { say(e.message || "Could not create account.", true); }
    finally { button.disabled = false; }
  });

  $("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!requireBackend()) return;
    const button = event.submitter; button.disabled = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: $("login-email").value.trim(), password: $("login-password").value
      });
      if (error) throw error;
      showProfile(data.user);
    } catch (e) { say(e.message || "Could not sign in.", true); }
    finally { button.disabled = false; }
  });

  $("reset-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!requireBackend()) return;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail($("reset-email").value.trim(), {
        redirectTo: window.location.origin
      });
      if (error) throw error;
      say("If that email belongs to an account, a password-reset link will be sent.");
    } catch (e) { say(e.message || "Could not send reset email.", true); }
  });

  $("signout").addEventListener("click", async () => {
    if (!requireBackend()) return;
    const { error } = await supabase.auth.signOut();
    if (error) say(error.message, true);
    else { show("login"); say("You've signed out."); }
  });

  if (supabase) {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) showProfile(data.session.user);
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) showProfile(session.user);
    });
  } else {
    say("Preview mode: connect Supabase to enable real accounts.");
  }
})();
