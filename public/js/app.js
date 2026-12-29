// Σημείο εκκίνησης: κρατά ποιος είναι συνδεδεμένος, διαλέγει σελίδα από τη διεύθυνση και ζωγραφίζει τα μενού.
import { html, api, toast } from './lib.js';
import { APP_NAME } from './config.js';
import { icon, avatar, empty, loading } from './parts.js';
import { newKey, recall, remember, forgetAll, capture, restore } from './moments.js';
import { wordmark } from './logo.js';
import { eraOfLink, snapshot, enterEra, leaveEra } from './portal.js';
import * as pages from './pages.js';
import { circles, circle, invite } from './circles.js';
import { recap } from './recap.js';

export const state = { me: null, visited: {}, genres: [], demo: false };
const view = document.getElementById('view');

const ROUTES = [
  ['/', pages.home], ['/vivlia', pages.books], ['/vivlia/:id', pages.book], ['/taxidi', pages.journey], ['/chat', pages.rooms], ['/chat/:id', pages.room], ['/anagnostes', pages.readers],
  ['/anagnostes/:username', pages.reader], ['/roi', pages.feed], ['/syndesi', pages.login], ['/eggrafi', pages.signup],
  ['/parees', circles], ['/parees/:id', circle], ['/prosklisi/:code', invite], ['/anaskopisi', recap], ['/prosthiki', pages.addBook], ['/rythmiseis', pages.settings],
].map(([path, page]) => ({ page, pattern: new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}/?$`) }));

const NAV = [['/', 'Αρχική', 'home'], ['/vivlia', 'Βιβλία', 'book'], ['/taxidi', 'Ταξίδι', 'time'], ['/parees', 'Παρέες', 'group'], ['/chat', 'Chat rooms', 'chat'], ['/anagnostes', 'Αναγνώστες', 'people'], ['/roi', 'Ροή', 'feed']];

function drawMenus() {
  const here = location.pathname;
  const current = (path) => (path === '/' ? here === '/' : here === path || here.startsWith(`${path}/`)) ? html`aria-current="page"` : '';
  document.getElementById('top').innerHTML = html`<div class="wrap">
    <a class="brand" href="/" aria-label="${APP_NAME}, αρχική"><img src="/mark.svg" alt="" width="46" height="46">${wordmark}</a>
    <nav aria-label="Κύρια πλοήγηση">${NAV.slice(1).map(([p, name]) => html`<a href="${p}" ${current(p)}>${name}</a>`)}</nav>
    <form class="find" role="search" action="/vivlia"><label class="sr" for="find">Αναζήτηση βιβλίου</label>${icon('search')}<input id="find" name="q" type="search" placeholder="Τίτλος, συγγραφέας ή ISBN" autocomplete="off"></form>
    ${state.me ? html`<a class="self" href="/anagnostes/${state.me.username}" aria-label="Το προφίλ μου">${avatar(state.me)}</a>` : html`<a class="btn small" href="/syndesi">Σύνδεση</a>`}
  </div>${state.me?.demo ? html`<p class="demo-bar"><span>Βλέπεις έναν δοκιμαστικό λογαριασμό. Πάτα ό,τι θέλεις.</span> <button class="linky" type="button" data-own>Φτιάξε τον δικό σου</button></p>` : ''}`;
  document.getElementById('tabs').innerHTML = html`${NAV.slice(0, 6).map(([p, name, i]) => html`<a href="${p}" ${current(p)}>${icon(i)}<span>${name}</span></a>`)}`;
}

let turn = 0;
let leave = null; // ό,τι πρέπει να σταματήσει όταν φεύγουμε από μια σελίδα (π.χ. το chat)
let shown = null; // η σελίδα που φαίνεται τώρα: { key, box, keep }
const rememberNow = () => { if (shown) remember(shown.key, capture(shown.box, shown.keep?.())); };

export async function show({ keepScroll = false, moment = null } = {}) {
  const mine = ++turn;
  const path = decodeURI(location.pathname);
  const route = ROUTES.find((r) => r.pattern.test(path));
  drawMenus();
  const slow = setTimeout(() => { if (mine === turn) view.innerHTML = loading; }, 180);
  let page;
  try {
    page = route ? await route.page({ params: route.pattern.exec(path).groups ?? {}, query: new URLSearchParams(location.search), state, own: moment?.own })
      : { title: 'Δεν βρέθηκε', body: empty('Αυτή η σελίδα δεν υπάρχει', 'Ίσως ο σύνδεσμος είναι παλιός.', html`<a class="btn" href="/">Στην αρχική</a>`) };
  } catch (error) {
    page = error.status === 401 ? { redirect: `/syndesi?meta=${encodeURIComponent(location.pathname)}` }
      : { title: 'Σφάλμα', body: empty(error.status === 404 ? 'Δεν βρέθηκε' : 'Κάτι δεν φορτώθηκε', error.message, html`<a class="btn" href="${error.status === 404 ? '/vivlia' : location.pathname}">${error.status === 404 ? 'Δες όλα τα βιβλία' : 'Δοκίμασε ξανά'}</a>`) };
    if (!error.status) console.error(error);
  }
  clearTimeout(slow);
  if (mine !== turn) return;
  leave?.(); leave = null; shown = null;
  if (page.redirect) { go(page.redirect, true); return; }
  document.title = page.title ? `${page.title} | ${APP_NAME}` : `${APP_NAME}: κάθε βιβλίο, ένα ταξίδι στον χρόνο`;
  const box = document.createElement('div');
  box.className = `wrap page ${page.className ?? ''}`;
  box.innerHTML = page.body;
  view.replaceChildren(box);
  if (!keepScroll) { window.scrollTo(0, 0); if (started) view.focus({ preventScroll: true }); }
  // Το mount γυρίζει προαιρετικά leave (τι σταματά όταν φεύγουμε) και keep (τι να θυμόμαστε για το «πίσω»).
  const mounted = page.mount?.(box, moment?.own) ?? {};
  leave = mounted.leave ?? null;
  shown = { key: history.state?.key, box, keep: mounted.keep };
  if (moment) restore(box, moment);
}
let started = false;

export function go(path, replace) {
  rememberNow();
  history[replace ? 'replaceState' : 'pushState']({ key: newKey() }, '', path);
  return show();
}
/** Ένα βήμα μέσα στην ίδια σελίδα, π.χ. η επόμενη πρόταση: το «πίσω» γυρνά στο προηγούμενο. */
export function step() {
  rememberNow();
  const key = newKey();
  history.pushState({ key, depth: (history.state?.depth ?? 0) + 1 }, '');
  if (shown) shown.key = key;
}
export function signedIn({ user, visited }) { if (state.me && !user) { shown = null; forgetAll(); } state.me = user; if (visited) state.visited = visited; }
/** Αν δεν υπάρχει σύνδεση, στέλνει στη σελίδα σύνδεσης και μετά γυρίζει πίσω. */
export function askLogin() {
  if (state.me) return false;
  toast('Συνδέσου για να συνεχίσεις.');
  go(`/syndesi?meta=${encodeURIComponent(location.pathname)}`);
  return true;
}

document.addEventListener('click', async (event) => {
  const like = event.target.closest('[data-like]');
  if (like) {
    if (askLogin()) return;
    try {
      const r = await api('PUT', `/reviews/${like.dataset.like}/like`, { on: like.getAttribute('aria-pressed') !== 'true' });
      like.setAttribute('aria-pressed', r.liked ? 'true' : 'false');
      like.querySelector('span').textContent = r.likes;
    } catch (error) { toast(error.message); }
    return;
  }
  if (event.target.closest('[data-demo], [data-own]')) {
    const own = event.target.closest('[data-own]');
    try {
      if (own) await api('POST', '/logout');
      signedIn(own ? { user: null, visited: {} } : await api('POST', '/demo'));
      go(own ? '/eggrafi' : '/taxidi');
    } catch (error) { toast(error.message); }
    return;
  }
  const a = event.target.closest('a[href]');
  if (!a || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const href = a.getAttribute('href');
  if (!href.startsWith('/') || a.target) return;
  event.preventDefault();
  const era = eraOfLink(href);
  const here = eraOfLink(location.href);
  const before = era && era !== here ? snapshot(view) : null;
  const ready = go(href);
  if (before) enterEra(era, { from: event.detail ? { x: event.clientX, y: event.clientY } : null, here, ready, before });
});
document.addEventListener('submit', (event) => {
  if (!event.target.matches('form[action="/vivlia"]')) return;
  event.preventDefault();
  const q = new FormData(event.target).get('q').trim();
  go(q ? `/vivlia?q=${encodeURIComponent(q)}` : '/vivlia');
});
// Όταν ένα εξώφυλλο δεν φορτώσει, το αφαιρούμε και φαίνεται το σχεδιασμένο από κάτω.
document.addEventListener('error', (event) => { if (event.target.matches?.('.cover img')) event.target.remove(); }, true);
window.addEventListener('popstate', () => { leaveEra(); rememberNow(); show({ moment: recall(history.state?.key) }); });
window.addEventListener('pagehide', rememberNow);
history.scrollRestoration = 'manual';
if (!history.state?.key) history.replaceState({ key: newKey() }, '');

try {
  const [meta, me] = await Promise.all([api('GET', '/meta'), api('GET', '/me')]);
  Object.assign(state, meta);
  signedIn(me);
  await show({ moment: recall(history.state.key) });
} catch (error) {
  view.innerHTML = html`<div class="wrap page">${empty(`Το ${APP_NAME} δεν ξεκίνησε`, error.message, html`<a class="btn" href="${location.pathname}">Δοκίμασε ξανά</a>`)}</div>`;
}
started = true;
