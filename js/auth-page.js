/**
 * Dedicated sign-in / sign-up page for Yohai Is a Dev.
 * Uses the existing Supabase auth module.
 */
import { signIn, signUp, getAuthState, initializeAuth } from './auth.js';

const $ = (id) => document.getElementById(id);
let mode = new URLSearchParams(window.location.search).get('mode') === 'signup' ? 'signup' : 'signin';

function renderMode() {
  const signup = mode === 'signup';
  $('auth-page-title').textContent = signup ? 'Create your account' : 'Welcome back';
  $('auth-page-subtitle').textContent = signup
    ? 'Join the Yohai Is a Dev community.'
    : 'Sign in to continue to your developer space.';
  $('auth-page-username-wrap').hidden = !signup;
  $('auth-page-username').required = signup;
  $('auth-page-password').autocomplete = signup ? 'new-password' : 'current-password';
  $('auth-page-submit').textContent = signup ? 'Create Account' : 'Sign In';
  $('auth-page-switch').textContent = signup ? 'I already have an account' : 'Create a new account';
  $('auth-page-error').hidden = true;
  $('auth-page-message').hidden = true;
}

$('auth-year').textContent = String(new Date().getFullYear());

$('auth-page-switch').addEventListener('click', () => {
  mode = mode === 'signin' ? 'signup' : 'signin';
  const url = new URL(window.location.href);
  url.searchParams.set('mode', mode);
  window.history.replaceState({}, '', url);
  renderMode();
});

$('auth-password-toggle').addEventListener('click', () => {
  const password = $('auth-page-password');
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  $('auth-password-toggle').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  $('auth-password-toggle').setAttribute('aria-pressed', String(show));
  $('auth-password-toggle').classList.toggle('is-visible', show);
});

$('auth-page-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = $('auth-page-submit');
  const errorBox = $('auth-page-error');
  const messageBox = $('auth-page-message');
  const email = $('auth-page-email').value.trim().toLowerCase();
  const password = $('auth-page-password').value;
  const username = $('auth-page-username').value.trim();

  errorBox.hidden = true;
  messageBox.hidden = true;
  button.disabled = true;
  button.textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…';

  try {
    if (mode === 'signup') {
      const result = await signUp({ username, email, password });
      if (result.session) {
        messageBox.textContent = 'Account created. Opening your developer space…';
        messageBox.hidden = false;
        window.location.replace('./index.html');
      } else {
        mode = 'signin';
        renderMode();
        messageBox.textContent = 'Account created. Check your email and confirm your address before signing in.';
        messageBox.hidden = false;
      }
    } else {
      await signIn({ email, password });
      messageBox.textContent = 'Signed in. Redirecting…';
      messageBox.hidden = false;
      window.location.replace('./index.html');
    }
  } catch (error) {
    console.error('Authentication failed:', error);
    errorBox.textContent = error?.message || 'Authentication failed. Please try again.';
    errorBox.hidden = false;
  } finally {
    button.disabled = false;
    if (button.isConnected) button.textContent = mode === 'signup' ? 'Create Account' : 'Sign In';
  }
});

renderMode();

try {
  await initializeAuth();
  if (getAuthState().isLoggedIn) window.location.replace('./index.html');
} catch (error) {
  console.error('Could not check existing session:', error);
}
