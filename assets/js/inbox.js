// Eric's inbox.
import { config, STATUS, onUser, logOut, logInWithGoogle, all, remove, answer, el, day } from './requests-store.js';

const $ = id => document.getElementById(id);
const say = text => { $('summary').textContent = text; };

function card(r) {
  const status = el('select', { id: `s-${r.id}` }, ...Object.entries(STATUS).map(([value, text]) => el('option', { value, textContent: text, selected: value === r.status })));
  const reply = el('textarea', { id: `m-${r.id}`, rows: 2, maxLength: 1000, value: r.reply });
  const save = el('button', { type: 'button', textContent: 'Save' }), drop = el('button', { type: 'button', className: 'line', textContent: 'Delete' });
  const note = el('p', { role: 'status' });
  let sure = false;
  save.addEventListener('click', async () => {
    save.disabled = true;
    try { await answer(r.id, status.value, reply.value.trim()); note.textContent = 'Saved. The student sees this when they next open the page.'; }
    catch (error) { console.error(error); note.textContent = 'That wasn’t saved. Try again.'; }
    save.disabled = false;
  });
  drop.addEventListener('click', async () => {
    if (!sure) { sure = true; drop.textContent = 'Delete for good?'; return; }
    try { await remove(r.id); await show(); } catch (error) { console.error(error); note.textContent = 'That wasn’t deleted. Try again.'; }
  });
  const about = el('p', {}, `Sent ${day(r.created)}. `);
  if (r.email) about.append(el('a', { href: `mailto:${encodeURIComponent(r.email)}`, textContent: r.email }));
  if (r.telegram) about.append(el('a', { href: `https://t.me/${encodeURIComponent(r.telegram)}`, textContent: `@${r.telegram}` }));
  return el('li', {}, el('h2', { textContent: r.name || r.email || 'Telegram user' }), about, el('p', { className: 'message', textContent: r.message }),
    el('div', { className: 'answer' },
      el('div', { className: 'field' }, el('label', { htmlFor: status.id, textContent: 'Status' }), status),
      el('div', { className: 'field' }, el('label', { htmlFor: reply.id, textContent: 'Message to the student' }), reply),
      el('p', {}, save, ' ', drop), note));
}

async function show() {
  let rows = await all();
  const cutoff = Date.now() - (Number(config.keepDays) || 180) * 864e5;
  const closed = r => r.status === 'declined' || r.status === 'done';
  const old = rows.filter(r => closed(r) && r.created.toMillis() < cutoff);
  await Promise.all(old.map(r => remove(r.id)));
  rows = rows.filter(r => !old.includes(r)).sort((a, b) => closed(a) - closed(b) || a.created.toMillis() - b.created.toMillis());
  const open = rows.filter(r => !closed(r)).length;
  say(`${open} open, ${rows.length - open} closed.${old.length ? ` Deleted ${old.length} old.` : ''}`);
  $('requests').replaceChildren(...rows.map(card));
  $('inbox').hidden = !rows.length;
}

if (!config) {
  $('login').hidden = true;
  say('The login isn’t set up yet. The steps are in firebase/README.md.');
} else {
  $('login').addEventListener('click', async () => {
    try { await logInWithGoogle(); } catch (error) { console.error(error); say('You didn’t finish logging in.'); }
  });
  $('logout').addEventListener('click', logOut);
  onUser(async user => {
    $('login').hidden = !!user; $('logout').hidden = !user;
    $('requests').replaceChildren(); $('inbox').hidden = true;
    if (!user) { say('Only Eric can read these.'); return; }
    try { await show(); }
    catch (error) {
      if (error.code !== 'permission-denied') { console.error(error); say('The requests couldn’t be loaded. Reload the page to try again.'); return; }
      say(`This account can’t open the inbox. If you’re Eric and setting it up, your user ID is ${user.uid}.`);
    }
  });
}
