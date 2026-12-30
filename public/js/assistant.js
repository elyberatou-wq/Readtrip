// Ο βοηθός: ένα κουμπί σε κάθε σελίδα που ανοίγει μια κουβέντα. Οι απαντήσεις έρχονται από το src/assistant.js.
import { html, api, toast } from './lib.js';
import { icon, cover } from './parts.js';

const KEY = 'talk'; // η κουβέντα μένει μόνο σε αυτή την καρτέλα του browser
const HELLO = { text: 'Γεια σου! Είμαι ο βοηθός του Readtrip. Ρώτα με τι να διαβάσεις, πού να βρεις ένα βιβλίο ή πώς γίνεται κάτι στην εφαρμογή.',
  chips: ['Τι να διαβάσω;', 'Κάτι αστείο', 'Αστυνομικό στην Αθήνα', 'Τι είναι το Readtrip;'] };
const fresh = () => ({ lines: [HELLO], memory: {}, page: null });
let talk = fresh();
let panel; let opener;

const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(talk)); } catch { /* χωρίς αποθήκευση δουλεύει κανονικά */ } };
const link = (l) => html`<a class="btn ghost small" href="${l.href}" ${l.href.startsWith('https:') && html`target="_blank" rel="noopener"`} ${l.copy && html`data-copy="${l.copy}"`}>${l.label}${l.href.startsWith('https:') && icon('out')}</a>`;
const line = (m, last) => m.mine ? html`<li class="msg me"><div class="bubble"><span class="sr">Εσύ: </span><span class="body">${m.text}</span></div></li>`
  : html`<li class="msg help"><img src="/mark.svg" alt="" width="32" height="32"><div class="bubble"><span class="sr">Βοηθός: </span><span class="body">${m.text}</span></div>
    ${m.books?.length > 0 && html`<ul class="told">${m.books.map((b) => html`<li><a href="/vivlia/${b.id}">${cover(b)}<span><b>${b.title}</b><span class="muted">${b.author}</span>${b.why && html`<span class="tiny">${b.why}</span>`}</span></a></li>`)}</ul>`}
    ${m.links?.length > 0 && html`<p class="told-links">${m.links.map(link)}</p>`}
    ${last && m.chips?.length > 0 && html`<p class="asks">${m.chips.map((c) => html`<button type="button" data-say="${c}">${c}</button>`)}</p>`}</li>`;

function draw() {
  const log = panel.querySelector('.log');
  log.innerHTML = talk.lines.map((m, i) => line(m, i === talk.lines.length - 1)).join('');
  // Μια μεγάλη απάντηση φαίνεται από την αρχή της, όχι από το τέλος.
  const last = log.lastElementChild; const asked = talk.lines.at(-2)?.mine ? last.previousElementSibling : last;
  log.scrollTop = asked.offsetTop - 12;
}

async function send(text) {
  const words = text.trim();
  if (!words || panel.dataset.busy) return;
  const field = panel.querySelector('textarea');
  panel.dataset.busy = 'yes';
  // Αν μόλις άνοιξε τη σελίδα ενός βιβλίου, το «πού θα το βρω;» μιλάει για αυτό.
  const page = /^\/vivlia\/(\d+)$/.exec(location.pathname)?.[1] ?? null;
  const mine = talk;
  try {
    const { memory, ...answer } = await api('POST', '/assistant', { text: words, memory: { ...talk.memory, book: page !== talk.page ? Number(page) : null } });
    if (mine !== talk) return; // στο μεταξύ άρχισε καινούρια κουβέντα
    Object.assign(talk, { memory, page, lines: [...talk.lines, { mine: true, text: words }, answer].slice(-60) });
    field.value = ''; panel.querySelector('.form-error').textContent = '';
    save(); draw();
  } catch (error) { panel.querySelector('.form-error').textContent = error.message; } finally { delete panel.dataset.busy; }
}

function toggle(open) {
  panel.hidden = !open;
  document.body.classList.toggle('asking', open);
  opener.setAttribute('aria-expanded', String(open));
  if (open) { draw(); panel.querySelector('textarea').focus(); } else opener.focus();
}
/** Όταν κάποιος αποσυνδέεται, η κουβέντα του σβήνεται. */
export function forgetTalk() { talk = fresh(); try { sessionStorage.removeItem(KEY); } catch { /* τίποτα */ } if (panel && !panel.hidden) draw(); }

export function mountAssistant() {
  try { const kept = JSON.parse(sessionStorage.getItem(KEY)); if (Array.isArray(kept?.lines) && kept.lines.length) talk = kept; } catch { /* αρχίζει από την αρχή */ }
  document.querySelector('.foot').insertAdjacentHTML('afterend', html`<button class="ask" type="button" data-ask aria-expanded="false" aria-controls="assistant">${icon('chat')}<span>Βοηθός</span></button>
    <section class="assistant" id="assistant" role="dialog" aria-label="Βοηθός" hidden>
      <header><div><h2>Βοηθός</h2><p class="tiny">Απαντά μέσα από τα βιβλία και τις οδηγίες του Readtrip</p></div><button class="linky" type="button" data-fresh>Νέα κουβέντα</button><button class="shut" type="button" data-shut aria-label="Κλείσιμο">×</button></header>
      <ul class="log" tabindex="0" aria-live="polite" aria-label="Η κουβέντα με τον βοηθό"></ul>
      <form class="compose"><div class="line"><label class="sr" for="ask-text">Η ερώτησή σου</label><textarea id="ask-text" rows="1" maxlength="500" placeholder="Γράψε ό,τι θέλεις" required></textarea><button class="btn" type="submit">Στείλε</button></div><p class="form-error" role="alert"></p></form></section>`);
  panel = document.getElementById('assistant'); opener = document.querySelector('.ask');
  const form = panel.querySelector('form'); const field = panel.querySelector('textarea');
  document.addEventListener('click', (event) => { if (event.target.closest('[data-ask]')) toggle(panel.hidden); });
  form.addEventListener('submit', (event) => { event.preventDefault(); send(field.value); });
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  panel.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-say]'); const a = event.target.closest('a');
    if (chip) { send(chip.dataset.say); field.focus({ preventScroll: true }); }
    if (event.target.closest('[data-shut]')) toggle(false);
    if (event.target.closest('[data-fresh]')) { forgetTalk(); field.focus(); }
    if (a?.dataset.copy) navigator.clipboard?.writeText(a.dataset.copy).then(() => toast('Ο τίτλος αντιγράφηκε για επικόλληση.'), () => {});
    // Στο κινητό η κουβέντα πιάνει όλη την οθόνη, οπότε κλείνει για να φανεί η σελίδα που άνοιξε.
    if (a?.getAttribute('href').startsWith('/') && matchMedia('(max-width: 760px)').matches) toggle(false);
  });
}
