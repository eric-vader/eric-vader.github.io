// The recommendation page once the Telegram login is on.
import { config, STATUS, onUser, logOut, isTelegram, logInWithTelegram, mine, remove, send, el, day } from './requests-store.js';

const $ = id => document.getElementById(id);
const say = text => { $('login-status').textContent = text; };
let user = null, nonce, handle = '';

const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
async function newNonce() {  // made ahead of the click, so the popup isn't blocked
  const raw = hex(crypto.getRandomValues(new Uint8Array(24)));
  nonce = { raw, hash: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))) };
}

function loadTelegram() {
  return new Promise((ok, fail) => {
    const s = el('script', { src: 'https://telegram.org/js/telegram-login.js', async: true });
    s.onload = () => (window.Telegram?.Login ? ok() : fail());
    s.onerror = fail;
    document.head.append(s);
  });
}

$('telegram').addEventListener('click', () => {
  const { raw, hash } = nonce;
  say('Finish logging in, in the Telegram window.');
  window.Telegram.Login.auth({ client_id: Number(config.telegram), scope: ['profile'], nonce: hash }, async result => {
    try {
      if (!result?.id_token) { say('You didn’t finish logging in. Try again when you’re ready.'); return; }
      handle = String(result.user?.preferred_username || '');
      await logInWithTelegram(result.id_token, raw);
    } catch (error) {
      console.error(error);
      say('Telegram knows you, but this site couldn’t log you in. Try again later, or ask me on Telegram.');
    } finally { newNonce(); }
  });
});
$('logout').addEventListener('click', logOut);

async function show() {
  const list = $('requests');
  try {
    const rows = (await mine(user)).sort((a, b) => a.deadline.localeCompare(b.deadline));
    list.replaceChildren(...rows.map(r => {
      const drop = el('button', { type: 'button', className: 'line', textContent: 'Withdraw and delete' });
      drop.addEventListener('click', async () => {
        drop.disabled = true;
        try { await remove(r.id); $('mine-status').textContent = 'Your request is deleted.'; await show(); }
        catch { drop.disabled = false; $('mine-status').textContent = 'That didn’t work. Your request is still there, so try again.'; }
      });
      return el('li', {}, el('p', {}, el('strong', { textContent: STATUS[r.status] }), `, due ${day(r.deadline)}`),
        ...(r.reply ? [el('p', { textContent: `Eric says: ${r.reply}` })] : []),
        el('details', {}, el('summary', { textContent: 'What you wrote' }), el('p', { className: 'message', textContent: r.message })), drop);
    }));
    if (!rows.length && !$('mine-status').textContent) $('mine-status').textContent = 'You haven’t sent any yet.';
  } catch (error) {
    console.error(error);
    $('mine-status').textContent = 'Your requests couldn’t be loaded. Reload the page to try again.';
  }
}

// Called by recommendation.js once the form has been checked.
export async function submit({ name, deadline, message }) {
  try {
    await send(user, { name, deadline, message, telegram: /^\w{1,64}$/.test(handle) ? handle : '' });
  } catch (error) {
    console.error(error);
    return error.code === 'full' ? 'You already have five requests. Withdraw one first.' : 'Your request wasn’t sent. Your answers are still here, so try again.';
  }
  $('mine-status').textContent = `Your request is with me. Come back here to see my answer. ${config.attach}`;
  await show();
  $('mine').querySelector('h2').focus();
  return '';
}

onUser(async u => {
  user = u && isTelegram(u) ? u : null;
  $('login').hidden = !!user;
  $('mine').hidden = $('new').hidden = !user;
  $('mine-status').textContent = '';
  $('requests').replaceChildren();
  if (!user) return;
  $('who').textContent = user.displayName || 'Telegram user';
  const name = $('f-name');
  if (name && !name.value) name.value = user.displayName || '';
  await show();
});

try {
  await Promise.all([newNonce(), loadTelegram()]);
  $('telegram').disabled = false;
  say('');
} catch {
  say('Telegram couldn’t be reached. Check that your network or an ad blocker isn’t stopping it, then reload the page.');
}
