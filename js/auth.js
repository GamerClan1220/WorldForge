/* WorldForge website account login — Supabase Auth */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cfg = window.WORLDFORGE_CONFIG || {};
  const url = cfg.supabaseUrl;
  const key = cfg.supabaseAnonKey || cfg.supabasePublishableKey;
  let client = null;
  let mode = 'signin';

  function message(text, good = false) {
    const el = $('authMessage');
    if (el) { el.textContent = text || ''; el.style.color = good ? 'var(--cyan)' : '#ffb3b3'; }
  }
  function setMode(next) {
    mode = next;
    const signup = mode === 'signup';
    $('showSignIn')?.classList.toggle('active', !signup);
    $('showSignUp')?.classList.toggle('active', signup);
    $('usernameField').hidden = !signup;
    $('authHeading').textContent = signup ? 'Create your account' : 'Welcome back';
    $('authIntro').textContent = signup ? 'Choose a username and create your WorldForge account.' : 'Sign in to access your WorldForge account.';
    $('authSubmit').textContent = signup ? 'Create account' : 'Sign in';
    $('authPassword').autocomplete = signup ? 'new-password' : 'current-password';
    $('forgotPassword').hidden = signup;
    message('');
  }
  function showSession(user, username) {
    const signedIn = !!user;
    $('authSignedOut').hidden = signedIn;
    $('authSignedIn').hidden = !signedIn;
    if ($('authBenefits')) $('authBenefits').hidden = signedIn;
    const label = signedIn ? (username || user.user_metadata?.username || user.email?.split('@')[0] || 'Account') : 'Sign in';
    if ($('accountNav')) $('accountNav').textContent = signedIn ? `✓ ${label}` : 'Sign in';
    if ($('accountNav')) $('accountNav').classList.toggle('is-signed-in', signedIn);
    if (signedIn) {
      $('profileName').textContent = `Welcome, ${label}!`;
      $('profileEmail').textContent = user.email || '';
      $('profileAvatar').textContent = (label.trim()[0] || 'W').toUpperCase();
      $('profileStatus').textContent = user.email_confirmed_at ? 'Email verified · You are signed in on this device.' : 'Your session is active. Please verify your email address.';
    }
    document.body.classList.toggle('worldforge-signed-in', signedIn);
  }
  async function profileUsername(user) {
    const fallback = user.user_metadata?.username || user.email?.split('@')[0] || 'Player';
    if (!client) return fallback;
    const { data, error } = await client.from('profiles').select('username').eq('id', user.id).maybeSingle();
    if (error) { console.warn('WorldForge profile lookup:', error.message); return fallback; }
    return data?.username || fallback;
  }
  async function refreshSession() {
    if (!client) return;
    const { data, error } = await client.auth.getSession();
    if (error) { console.warn(error); return; }
    const user = data.session?.user || null;
    showSession(user, user ? await profileUsername(user) : null);
  }
  async function handleSubmit(event) {
    event.preventDefault();
    if (!client) { message('Account login is not connected yet. Check that config.js contains your Supabase Project URL and publishable key.'); return; }
    const email = $('authEmail').value.trim().toLowerCase();
    const password = $('authPassword').value;
    const username = $('authUsername').value.trim();
    $('authSubmit').disabled = true;
    $('authSubmit').textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…';
    try {
      if (mode === 'signup') {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) { message('Username must be 3–20 characters and use only letters, numbers, or underscores.'); return; }
        if (password.length < 8) { message('Password must be at least 8 characters.'); return; }
        const { data, error } = await client.auth.signUp({
          email, password,
          options: { data: { username }, emailRedirectTo: window.location.href.split('#')[0] }
        });
        if (error) throw error;
        if (data.session) {
          message('Your account was created and you are signed in.', true);
          await refreshSession();
        } else {
          message('Account created! Check your email for a verification link, then return here to sign in.', true);
        }
      } else {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!data.user?.email_confirmed_at) {
          await client.auth.signOut();
          message('Please verify your email address using the link we sent before signing in.');
          return;
        }
        await refreshSession();
        message('You are signed in to WorldForge.', true);
      }
    } catch (err) {
      message(err.message || 'Something went wrong. Please try again.');
    } finally {
      $('authSubmit').disabled = false;
      $('authSubmit').textContent = mode === 'signup' ? 'Create account' : 'Sign in';
    }
  }
  async function resetPassword() {
    if (!client) { message('Connect Supabase first by checking config.js.'); return; }
    const email = $('authEmail').value.trim().toLowerCase();
    if (!email) { message('Enter your email address first, then choose Forgot password?'); return; }
    try {
      const redirectTo = window.location.href.split('#')[0];
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      message('If an account exists for that email, a password reset link has been sent.', true);
    } catch (err) { message(err.message || 'Could not send the reset email.'); }
  }
  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) { $('signedInMessage').textContent = error.message; return; }
    showSession(null);
    $('signedInMessage').textContent = 'You have been signed out.';
  }
  async function init() {
    $('showSignIn')?.addEventListener('click', () => setMode('signin'));
    $('showSignUp')?.addEventListener('click', () => setMode('signup'));
    $('authForm')?.addEventListener('submit', handleSubmit);
    $('forgotPassword')?.addEventListener('click', resetPassword);
    $('signOutButton')?.addEventListener('click', signOut);
    setMode('signin');
    const settingIds = ['fps','volume','contrast','largeText','reducedMotion'];
    settingIds.forEach(id => {
      const el = $(id);
      if (!el) return;
      const stored = localStorage.getItem('wf_' + id);
      if (stored !== null) {
        if (el.type === 'checkbox') el.checked = stored === 'true';
        else el.value = stored;
      }
      const save = () => {
        localStorage.setItem('wf_' + id, el.type === 'checkbox' ? String(el.checked) : el.value);
        if (id === 'contrast') document.body.classList.toggle('high-contrast', el.checked);
        if (id === 'largeText') document.body.classList.toggle('large-text', el.checked);
        if (id === 'reducedMotion') document.documentElement.style.scrollBehavior = el.checked ? 'auto' : 'smooth';
      };
      el.addEventListener('change', save);
      if (id === 'volume') el.addEventListener('input', () => { $('volumeValue').textContent = el.value + '%'; localStorage.setItem('wf_volume', el.value); });
      if (id === 'contrast' || id === 'largeText') save();
    });
    if (!url || !key || /PASTE_YOUR|YOUR-PROJECT|YOUR_PUBLIC_KEY/i.test(url + key)) {
      message('Supabase is not configured in config.js yet. Your existing project URL and public publishable/anon key are required.');
      return;
    }
    if (!window.supabase?.createClient) {
      message('The account service could not load. Check your internet connection and refresh.');
      return;
    }
    client = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null;
      if (user) setTimeout(() => profileUsername(user).then(name => showSession(user, name)), 0);
      else showSession(null);
    });
    await refreshSession();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
