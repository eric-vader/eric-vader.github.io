// The recommendation page: log in with Telegram or an emailed link, then write
// one message.
import { config, STATUS, onUser, logOut, isStudent, logInWithTelegram, emailLink, isEmailLink, logInWithLink, mine, remove, send, el, day } from './requests-store.js';

const $ = id => document.getElementById(id);
const say = text => { $('login-status').textContent = text; };
const saved = 'login-email';  // so the emailed link can finish without asking again
let user = null, nonce, handle = '';

/* Telegram */

const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
async function newNonce() {  // made ahead of the click, so the popup isn't blocked
  const raw = hex(crypto.getRandomValues(new Uint8Array(24)));
  nonce = { raw, hash: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))) };
}
function loadTelegram() {
  return new Promise((ok, fail) => {
    const s = el('script', { src: 'https://telegram.org/js/telegram-login.js', async: true });
    s.onload = () => (window.Telegram?.Login ? ok() : fail(new Error('Telegram login is missing')));
    s.onerror = () => fail(new Error('Telegram could not be reached'));
    document.head.append(s);
  });
}
$('telegram')?.addEventListener('click', () => {
  const { raw, hash } = nonce;
  say('Finish logging in, in the Telegram window.');
  window.Telegram.Login.auth({ client_id: Number(config.telegram), scope: ['profile'], nonce: hash }, async result => {
    try {
      if (!result?.id_token) { say('You didn’t finish logging in. Try again when you’re ready.'); return; }
      handle = String(result.user?.preferred_username || '');
      await logInWithTelegram(result.id_token, raw);
    } catch (error) {
      console.error(error);
      say('That login didn’t work. Try again, or use your email.');
    } finally { newNonce(); }
  });
});

/* Email */

async function finishLink(email) {
  try {
    await logInWithLink(email, location.href);
    localStorage.removeItem(saved);
  } catch (error) {
    console.error(error);
    if (error.code === 'auth/invalid-email') { say('That isn’t the address the link was sent to.'); return; }
    say('That link has expired or was already used. Ask for a new one.');
  }
  history.replaceState(null, '', location.pathname);
  $('email-go').textContent = 'Email me a login link';
}
$('email-form').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('email').value.trim(), go = $('email-go');
  go.disabled = true;
  if (isEmailLink(location.href)) await finishLink(email);
  else {
    try {
      await emailLink(email, location.origin + location.pathname);
      localStorage.setItem(saved, email);
      say(`Check ${email} for a login link. It may be in your spam folder.`);
    } catch (error) {
      console.error(error);
      say('The link couldn’t be sent. Check the address and try again.');
    }
  }
  go.disabled = false;
});

/* Once logged in */

async function show() {
  const list = $('requests');
  try {
    const rows = (await mine(user)).sort((a, b) => b.created.toMillis() - a.created.toMillis());
    list.replaceChildren(...rows.map(r => {
      const drop = el('button', { type: 'button', className: 'text', textContent: 'Delete this request' });
      drop.addEventListener('click', async () => {
        drop.disabled = true;
        try { await remove(r.id); $('mine-status').textContent = 'Deleted.'; await show(); }
        catch (error) { console.error(error); drop.disabled = false; $('mine-status').textContent = 'That wasn’t deleted. Try again.'; }
      });
      return el('li', {}, el('p', {}, el('strong', { textContent: STATUS[r.status] }), `, sent ${day(r.created)}`),
        el('p', { className: 'message quiet', textContent: `You: ${r.message}` }),
        ...(r.reply ? [el('p', { className: 'message', textContent: `Eric: ${r.reply}` })] : []), drop);
    }));
    $('sent').hidden = !rows.length;
  } catch (error) {
    console.error(error);
    $('mine-status').textContent = 'What you sent earlier couldn’t be loaded. Reload the page to try again.';
  }
}
$('write').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('message'), message = box.value.trim();
  if (!message) { box.focus(); return; }
  $('send').disabled = true;
  try {
    await send(user, { message, telegram: /^\w{1,64}$/.test(handle) ? handle : '' });
    box.value = '';
    $('mine-status').textContent = config.sent;
    await show();
  } catch (error) {
    console.error(error);
    $('mine-status').textContent = error.code === 'full' ? 'You already have five requests here. Delete one first.' : 'That wasn’t sent. Your message is still here, so try again.';
  }
  $('send').disabled = false;
});
$('logout').addEventListener('click', logOut);

onUser(async u => {
  user = u && isStudent(u) ? u : null;
  $('login').hidden = !!user;
  $('mine').hidden = !user;
  $('mine-status').textContent = '';
  $('requests').replaceChildren();
  $('sent').hidden = true;
  if (!user) return;
  say('');
  $('who').textContent = user.displayName || user.email || 'Telegram user';
  await show();
});

if (isEmailLink(location.href)) {
  const email = localStorage.getItem(saved);
  if (email) { say('Logging you in…'); await finishLink(email); }
  else { say('Enter your email again to finish logging in.'); $('email-go').textContent = 'Log in'; $('email').focus(); }
}
if ($('telegram')) {
  try {
    await Promise.all([newNonce(), loadTelegram()]);
    $('telegram').disabled = false;
  } catch (error) {
    console.error(error);
    if (!user && !$('login-status').textContent) say('Telegram couldn’t be reached, so please use your email.');
  }
}
