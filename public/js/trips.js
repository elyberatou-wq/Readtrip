// Τα δύο κουμπιά της αρχικής: «Πρότεινέ μου ένα ταξίδι» και «Πρόσθεσε έναν σταθμό». Ανοίγουν σε παράθυρο πάνω από το ράφι.
import { html, api, toast, query } from './lib.js';
import { cover, starsInput, timesInput, howInput, stepTimes, eraOptions } from './parts.js';
import { ERA_BY_ID } from './eras.js';
import { stampHit } from './passport.js';
import { arrivedNote } from './circles.js';
import { state, askLogin, show, step } from './app.js';

export const tripDialog = html`<dialog class="trip" id="trip" aria-labelledby="trip-title"><button class="shut" type="button" aria-label="Κλείσιμο">×</button><div id="trip-body"></div><p class="form-error" id="trip-error" role="alert"></p></dialog>`;

export function mountTrips(box, own) {
  const dialog = box.querySelector('#trip');
  const body = box.querySelector('#trip-body');
  let changed = false; // αν μπήκε νέο ταξίδι, το ράφι ξαναζωγραφίζεται μόλις κλείσει το παράθυρο
  let turn = 0; // αγνοεί απαντήσεις που ήρθαν αφού ζητήθηκε κάτι άλλο
  const open = () => { if (!dialog.open) dialog.showModal(); };
  const trouble = (message) => { if (dialog.open) box.querySelector('#trip-error').textContent = message; else toast(message); };
  dialog.querySelector('.shut').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  // Κάθε πρόταση και κάθε βήμα είναι και ένα βήμα στο ιστορικό. Κλείνοντας, γυρνάμε στην αρχική όπως ήταν πριν ανοίξει το παράθυρο.
  dialog.addEventListener('close', () => { turn += 1; if (history.state?.depth) history.go(-history.state.depth); else if (changed) show({ keepScroll: true }); });
  let wait; // η αναζήτηση ξεκινά μόλις σταματήσει το γράψιμο
  let now = null; // τι δείχνει το παράθυρο

  /* ----- Πρότεινέ μου ----- */
  let seen = [];
  async function suggest(mode) {
    const mine = ++turn;
    let r;
    try {
      const ask = () => api('GET', `/recommend?${query({ mode, not: seen.join(',') })}`);
      r = await ask();
      if (!r.book && seen.length) { seen = []; r = await ask(); }
    } catch (error) { trouble(error.message); return; }
    if (mine !== turn) return;
    const b = r.book;
    step();
    if (b) seen = [...seen, b.id];
    drawOffer(mode, r);
  }
  function drawOffer(mode, r) {
    const b = r.book;
    now = { kind: 'offer', mode, r, seen };
    const tab = (id, name) => html`<button type="button" data-mode="${id}" aria-pressed="${String(id === mode)}">${name}</button>`;
    body.innerHTML = html`<h2 id="trip-title">Σου προτείνω ένα ταξίδι</h2>
      ${state.me && html`<div class="modes">${tab('new', 'Εκεί που δεν έχω πάει')}${tab('random', 'Στην τύχη')}</div>`}
      ${b ? html`<div class="offer"><a href="/vivlia/${b.id}" tabindex="-1" aria-hidden="true">${cover(b, true)}</a><div aria-live="polite">
          <h3>${b.title}</h3><p class="muted">${b.author}${b.era && html`, ${ERA_BY_ID[b.era].name}`}</p>${b.description && html`<p>${b.description}</p>`}
          ${r.reasons.length > 0 && html`<p class="why"><b>Γιατί αυτό;</b> ${r.reasons.join(' ')}</p>`}</div></div>
        <p class="actions"><a class="btn" href="/vivlia/${b.id}">Δες το βιβλίο</a><button class="btn ghost" type="button" data-mode="${mode}">Πρότεινε άλλο</button></p>`
      : html`<p>Τα έχεις διαβάσει όλα! Πρόσθεσε κάποιο που μας λείπει.</p><p class="actions"><a class="btn" href="/prosthiki">Πρόσθεσε βιβλίο</a></p>`}
      ${!state.me && html`<p class="muted tiny">Με λογαριασμό, οι προτάσεις ταιριάζουν στα βιβλία που σου άρεσαν και στις εποχές που δεν έχεις πάει.</p>`}`;
    open();
  }

  /* ----- Πρόσθεσε έναν σταθμό ----- */
  function ask(q = '') {
    turn += 1;
    now = { kind: 'ask' };
    body.innerHTML = html`<h2 id="trip-title">Πού ταξίδεψες αυτή τη φορά;</h2>
      <label>Ποιο βιβλίο διάβασες ή άκουσες;<input id="trip-find" type="search" autocomplete="off" placeholder="Τίτλος, συγγραφέας ή ISBN"></label><ul class="hits" aria-live="polite"></ul>`;
    open();
    const input = body.querySelector('#trip-find');
    input.value = q;
    if (q) search(q);
    input.focus();
    input.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => search(input.value.trim()), 220); });
  }
  async function search(q) {
    const mine = ++turn;
    const list = body.querySelector('.hits');
    if (q.length < 2) { list.innerHTML = ''; return; }
    let found;
    try { found = await api('GET', `/books?${query({ q })}`); } catch (error) { trouble(error.message); return; }
    if (mine !== turn) return;
    list.innerHTML = html`${found.books.slice(0, 6).map((b) => html`<li><button type="button" data-pick="${b.id}"><span class="thumb">${cover(b, true)}</span><span><b>${b.title}</b><span class="muted">${b.author}${b.publisher && html`, ${b.publisher}`}</span></span></button></li>`)}
      <li class="muted">${found.books.length ? 'Δεν είναι κάποιο από αυτά;' : 'Δεν το βρήκα στον κατάλογό μας.'} <a href="/vivlia?${query({ q })}">Ψάξε και στο Open Library</a> ή <a href="/prosthiki?${query({ title: q })}">πρόσθεσέ το</a>.</li>`;
  }
  async function rate(id, typed) {
    clearTimeout(wait); // μια αναζήτηση που περιμένει δεν πρέπει να ακυρώσει την επιλογή
    const mine = ++turn;
    let data;
    try { data = await api('GET', `/books/${id}`); } catch (error) { trouble(error.message); return; }
    if (mine !== turn) return;
    if (!typed) step();
    now = { kind: 'rate', id };
    const b = data.book;
    const before = data.mine?.status === 'read' ? data.mine : null;
    const heard = typed?.heard ?? before?.heard ?? 0;
    body.innerHTML = html`<h2 id="trip-title">Πώς ήταν το ταξίδι;</h2><div class="offer">${cover(b, true)}<div><h3>${b.title}</h3><p class="muted">${b.author}</p>
        ${before && html`<p>Το έχεις ήδη στο διαβατήριό σου, οπότε το μετράω άλλη μία φορά.</p>`}
        <form>${howInput(heard)}${starsInput(typed?.rating ?? before?.rating, 'Τα αστέρια σου')}${timesInput(typed?.times ?? (before ? Math.min(before.times + 1, 99) : 1), heard)}<p class="actions"><button class="btn" type="submit">${before ? 'Αποθήκευση' : 'Βάλε σφραγίδα'}</button><button class="btn ghost" type="button" data-again>Άλλο βιβλίο</button></p></form></div></div>`;
    const form = body.querySelector('form');
    open();
    form.querySelector('input').focus();
    form.addEventListener('click', stepTimes);
    form.addEventListener('change', (event) => { if (event.target.name === 'heard') form.querySelector('[for=times]').textContent = `Πόσες φορές το ${event.target.value === '1' ? 'άκουσα' : 'διάβασα'}`; if (event.target.name === 'rating') form.querySelector('output').textContent = `${event.target.value}/10`; });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      const fields = new FormData(form);
      const rating = Number(fields.get('rating')) || null; const times = Number(fields.get('times')); const listened = Number(fields.get('heard'));
      try {
        const r = await api('PUT', `/books/${id}/mark`, { ...before, status: 'read', rating, times, heard: listened });
        const isNew = b.era && !state.visited[b.era];
        state.visited = r.visited;
        changed = true;
        if (!before || times > before.times) stampHit({ era: isNew && ERA_BY_ID[b.era], book: { id: b.id, title: b.title, rating, times, heard: listened } }, dialog);
        finish({ ...b, heard: listened }, isNew, before, times, r.arrived);
      } catch (error) { trouble(error.message); submit.disabled = false; }
    });
  }
  function finish(b, isNew, before, times, arrived = []) {
    turn += 1;
    now = { kind: 'finish', args: [{ id: b.id, title: b.title, era: b.era, heard: b.heard }, isNew, Boolean(before), times, arrived] };
    body.innerHTML = html`<h2 id="trip-title" tabindex="-1">${before ? 'Αποθηκεύτηκε' : b.era ? `Ταξίδεψες ${ERA_BY_ID[b.era].to}!` : 'Άλλο ένα ταξίδι!'}</h2>
      <p>${before ? html`${b.heard ? 'Έχεις ακούσει' : 'Έχεις διαβάσει'} το «${b.title}» ${times === 1 ? 'μία φορά' : `${times} φορές`}.` : isNew ? html`Το «${b.title}» σου έδωσε μια καινούργια εποχή και μια σφραγίδα βιβλίου.` : html`Το «${b.title}» μπήκε στο διαβατήριό σου με τη δική του σφραγίδα.`}</p>
      ${arrived.length > 0 && html`<p><b>${arrivedNote(arrived)}</b></p>`}
      ${!b.era && html`<form class="inline" id="when"><label class="grow">Σε ποια εποχή γίνεται η ιστορία;<select name="era" required><option value="">Διάλεξε εποχή</option>${eraOptions()}</select></label><button class="btn ghost" type="submit">Χρωμάτισέ τη</button><p class="muted tiny">Αν δεν έχει συγκεκριμένη εποχή, άφησέ το κενό.</p></form>`}
      <p class="actions"><a class="btn" href="/taxidi">Δες το διαβατήριο</a><button class="btn ghost" type="button" data-again>Πρόσθεσε κι άλλον σταθμό</button></p>`;
    open();
    body.querySelector('h2').focus();
    body.querySelector('#when')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const era = new FormData(event.target).get('era');
      const submit = event.target.querySelector('[type=submit]');
      submit.disabled = true;
      try {
        await api('POST', `/books/${b.id}/era`, { era });
        const fresh = !state.visited[era];
        state.visited = (await api('GET', '/me')).visited;
        if (fresh) stampHit({ era: ERA_BY_ID[era] }, dialog);
        finish({ ...b, era }, fresh, before, times, arrived);
      } catch (error) { trouble(error.message); submit.disabled = false; }
    });
  }

  body.addEventListener('click', (event) => {
    box.querySelector('#trip-error').textContent = '';
    const el = event.target.closest('[data-mode], [data-pick], [data-again]');
    if (!el) return;
    if (el.dataset.mode) suggest(el.dataset.mode); else if (el.dataset.pick) rate(el.dataset.pick); else { step(); ask(); }
  });
  box.querySelector('#suggest').addEventListener('click', () => suggest(state.me ? 'new' : 'random'));
  box.querySelector('#been').addEventListener('click', () => { if (!askLogin()) { step(); ask(); } });

  // Επιστροφή με το «πίσω»: ανοίγει ξανά το ίδιο παράθυρο, με την ίδια πρόταση ή ό,τι είχε γραφτεί.
  const last = own?.trip;
  if (last?.kind === 'offer') { seen = last.seen; drawOffer(last.mode, last.r); }
  if (last?.kind === 'ask') ask(last.q);
  if (last?.kind === 'rate') rate(last.id, last);
  if (last?.kind === 'finish') finish(...last.args);
  return {
    keep() {
      if (!dialog.open || !now) return {};
      const form = body.querySelector('form');
      if (now.kind === 'ask') return { trip: { ...now, q: body.querySelector('#trip-find').value } };
      if (now.kind === 'rate' && form) { const f = new FormData(form); return { trip: { ...now, rating: Number(f.get('rating')) || null, times: Number(f.get('times')) || 1, heard: Number(f.get('heard')) } }; }
      return { trip: now };
    },
  };
}
