// Οι σελίδες. Κάθε συνάρτηση φέρνει δεδομένα και επιστρέφει τίτλο, HTML και (αν χρειάζεται) mount για τα κουμπιά της.
import { html, api, toast, ago, count, decimal, query } from './lib.js';
import { facePicker, mountFace } from './face.js';
import { icon, cover, bookGrid, bookCard, avatar, demoTag, reviewCard, timeline, eraShelf, sprig, vase, miniTimeline, centerTimeline, score, starsInput, timesInput, stepTimes, empty, eraOptions, shareStrip } from './parts.js';
import { ERAS, ERA_BY_ID } from './eras.js';
import { wordmark } from './logo.js';
import { eraHead } from './scenes.js';
import { APP_NAME } from './config.js';
import { placesFor, ebooksFor, audiobooksFor } from './places.js';
import { passport, mountPassport, eraStamp, stampHit } from './passport.js';
import { tripDialog, mountTrips } from './trips.js';
import { arrivedNote } from './circles.js';
import { button, onSubmit } from './forms.js';
import { chatBox, mountChat } from './chat.js';
import { state, go, show, signedIn, askLogin } from './app.js';

const TOTAL = ERAS.length;
const toEra = (id) => `/taxidi?epoxi=${id}`;
const safePath = (p) => (/^\/(?![/\\])/.test(p ?? '') ? p : '/');

/* ---------- Αρχική ---------- */
const booklet = html`<a class="booklet-closed" href="/taxidi" aria-label="Το διαβατήριό μου"><i>${wordmark}</i><b>Διαβατήριο<br>αναγνώστη</b></a>`;

export async function home() {
  const data = await api('GET', '/home');
  const done = Object.keys(state.visited).length;
  return {
    className: 'home',
    body: html`
      <section class="hero">
        <div class="hero-text"><h1>Το επόμενο ταξίδι σου ξεκινά <em>από μια σελίδα.</em></h1>
          <p class="actions"><button class="btn big-btn" type="button" id="suggest">Πρότεινέ μου ένα ταξίδι<small>Εκεί που δεν έχεις πάει ή στην τύχη</small></button><button class="btn ghost big-btn" type="button" id="been">Πρόσθεσε έναν σταθμό<small>Ένα βιβλίο που τελείωσες</small></button></p>${!state.me && html`<p>Πρώτη φορά εδώ; <button class="linky" type="button" data-ask>Ρώτα τον βοηθό</button></p>`}</div>
        <div class="window" aria-hidden="true">${sprig}</div>
        <div class="bookcase">${booklet}
          ${eraShelf({ visited: state.me && state.visited, link: toEra, label: state.me ? `Το ταξίδι μου: ${done} από τις ${TOTAL} εποχές` : 'Οι εποχές που μπορείς να επισκεφτείς' })}
          ${vase}</div>
        <p class="shelf-note">${!state.me ? 'Κάθε ράχη είναι μια εποχή. Πάτα μία για να δεις τα βιβλία της.' : done ? `Έχεις χρωματίσει ${done} από τις ${TOTAL} εποχές.` : 'Τα βιβλία που διαβάζεις χρωματίζουν τις εποχές στο ράφι σου.'}</p>
      </section>
      <section class="stamps">
        <div><h2>Κάθε εποχή, μια σφραγίδα</h2><p class="lead">Το διαβατήριό σου γεμίζει με μια μεγάλη σφραγίδα για κάθε εποχή και μια μικρή για κάθε βιβλίο που διαβάζεις.</p>
          <p class="actions"><a class="btn" href="${state.me ? '/taxidi' : '/eggrafi'}">${state.me ? 'Άνοιξε το διαβατήριο' : 'Βγάλε διαβατήριο'}</a></p></div>
        <div class="stamp-spill" aria-hidden="true">${(state.me && done ? ERAS.filter((e) => state.visited[e.id]).slice(-4) : ['ancient', '1920', '1960', 'future'].map((id) => ERA_BY_ID[id])).map((e) => eraStamp(e, { sample: true }))}</div></section>
      <section><div class="section-head"><h2>Διαβάζονται πιο πολύ</h2><a href="/vivlia">Όλα τα βιβλία</a></div>
        <ul class="shelf" tabindex="0" aria-label="Βιβλία που διαβάζονται πιο πολύ">${data.popular.map(bookCard)}</ul></section>
      <section><div class="section-head"><h2>Τελευταίες κριτικές</h2><a href="/anagnostes">Βρες αναγνώστες</a></div>
        <ul class="reviews two">${data.reviews.map((r) => reviewCard(r, { me: state.me }))}</ul></section>
      ${tripDialog}`,
    mount(box, own) {
      centerTimeline(box);
      return mountTrips(box, own);
    },
  };
}

/* ---------- Βιβλία και αναζήτηση ---------- */
const SORTS = { popular: 'Πιο διαβασμένα', rating: 'Καλύτερος βαθμός', title: 'Αλφαβητικά', old: 'Παλαιότερα έργα', new: 'Μπήκαν πρόσφατα' };

export async function books({ query: params, own }) {
  const f = Object.fromEntries(['q', 'era', 'genre', 'sort'].map((k) => [k, params.get(k) ?? '']));
  const data = await api('GET', `/books?${query(f)}`);
  // Αν είχαν πατηθεί μερικά «Δείξε περισσότερα», το «πίσω» τα φέρνει ξανά όλα.
  const extra = await Promise.all(Array.from({ length: (own?.pages ?? 1) - 1 }, (_, i) => api('GET', `/books?${query({ ...f, page: i + 2 })}`)));
  data.books.push(...extra.flatMap((x) => x.books));
  const era = ERA_BY_ID[f.era];
  const title = f.q ? `Αποτελέσματα για «${f.q}»` : era?.name ?? 'Βιβλία';
  return {
    title,
    body: html`<h1>${title}</h1>
      <form class="filters" id="filters">
        <label class="grow">Αναζήτηση<input type="search" name="q" value="${f.q}" placeholder="π.χ. Καραγάτσης, xatzis ή 978…"></label>
        <label>Εποχή<select name="era"><option value="">Όλες</option>${eraOptions(f.era)}</select></label>
        <label>Είδος<select name="genre"><option value="">Όλα</option>${state.genres.map((g) => html`<option ${g === f.genre ? html`selected` : ''}>${g}</option>`)}</select></label>
        <label>Σειρά<select name="sort">${Object.entries(SORTS).map(([id, name]) => html`<option value="${id}" ${id === f.sort ? html`selected` : ''}>${name}</option>`)}</select></label>
        <button class="btn" type="submit">Αναζήτηση</button>
      </form>
      <p class="muted" role="status">${count(data.total, 'βιβλίο', 'βιβλία')}</p>
      <div id="results">${data.books.length ? bookGrid(data.books) : era && !f.q && !f.genre ? empty('Κανένα βιβλίο σε αυτή την εποχή ακόμα', 'Ξέρεις κάποιο που διαδραματίζεται τότε; Πρόσθεσε το πρώτο.') : f.q ? '' : empty('Κανένα βιβλίο με αυτά τα φίλτρα', 'Δοκίμασε άλλο είδος ή άλλη εποχή.')}</div>
      ${data.total > data.books.length && html`<p class="center"><button class="btn ghost" type="button" id="more">Δείξε περισσότερα</button></p>`}
      ${f.q.length > 2 && html`<section id="online" aria-live="polite"><h2>Άλλες ελληνικές εκδόσεις</h2><p class="muted">Ψάχνω στον ανοιχτό κατάλογο Open Library…</p></section>`}
      <aside class="missing"><p><b>Δεν το βρίσκεις;</b> Πρόσθεσέ το με τον τίτλο, τον εκδότη και το εξώφυλλό του.</p><a class="btn ghost" href="/prosthiki${f.q && `?${query({ title: f.q })}`}">Πρόσθεσε βιβλίο</a></aside>`,
    mount(box) {
      const form = box.querySelector('#filters');
      const apply = () => go(`/vivlia?${query(Object.fromEntries(new FormData(form)))}`);
      form.addEventListener('submit', (e) => { e.preventDefault(); apply(); });
      form.querySelectorAll('select').forEach((s) => s.addEventListener('change', apply));
      let page = own?.pages ?? 1;
      button(box, '#more', async (el) => {
        el.disabled = true;
        try {
          const next = await api('GET', `/books?${query({ ...f, page: page + 1 })}`);
          page += 1;
          box.querySelector('.grid').insertAdjacentHTML('beforeend', next.books.map(bookCard).join(''));
          if (page * next.pageSize >= next.total) el.remove();
        } catch (error) { toast(error.message); }
        el.disabled = false;
      });
      if (f.q.length > 2) loadOnline(box.querySelector('#online'), f.q, new Set(data.books.map((b) => b.id)));
      return { keep: () => ({ pages: page }) };
    },
  };
}

const foundOnline = new Map(); // ό,τι βρέθηκε στο Open Library, για να μην ξαναψάχνουμε με κάθε «πίσω»
async function loadOnline(section, q, known) {
  let result = '';
  const show = () => { section.innerHTML = html`<h2>Άλλες ελληνικές εκδόσεις</h2>${result}`; };
  const list = (books) => { const fresh = books.filter((b) => !known.has(b.id)); return fresh.length ? bookGrid(fresh) : html`<p class="muted">Δεν βρέθηκε άλλη ελληνική έκδοση στο Open Library.</p>`; };
  if (foundOnline.has(q)) { result = list(foundOnline.get(q)); show(); return; }
  try {
    const { books: found } = await api('GET', `/books/online?${query({ q })}`);
    foundOnline.set(q, found);
    result = list(found);
  } catch (error) { result = html`<p class="muted">${error.message} Τα υπόλοιπα βιβλία δουλεύουν κανονικά.</p>`; }
  show();
}

/* ---------- Σελίδα βιβλίου ---------- */
const place = (p) => html`<li><a href="${p.url}" target="_blank" rel="noopener" ${p.copy && html`data-copy="${p.copy}"`}><b>${p.name}</b><span>${p.note}</span>${icon('out')}</a></li>`;
const NO_MARK = { status: null, rating: null, review: '', spoiler: 0, recommend: 0, times: 1, heard: 0 };

export async function book({ params }) {
  let data = await api('GET', `/books/${params.id}`);
  const b = data.book;
  return {
    title: b.title, className: 'book-page',
    body: html`
      <article class="book">
        <div class="sheet left"><div class="side">${cover(b, true)}${!b.cover && html`<p class="muted tiny">Δεν βρέθηκε το πραγματικό εξώφυλλο, γι᾿ αυτό βλέπεις ένα σχεδιασμένο.</p>`}</div>
        <div class="main">
          <div class="head"><h1>${b.title}</h1><p class="author"><a href="/vivlia?${query({ q: b.author })}">${b.author}</a></p></div>
          ${b.description && html`<p class="lead">${b.description}</p>`}
          <dl class="facts">
            ${fact('Εκδότης', b.publisher || 'Δεν έχει συμπληρωθεί')}${fact('Χρονολογία έκδοσης', b.editionYear)}${fact('ISBN', b.isbn)}${fact('Πρώτη έκδοση του έργου', b.firstYear)}${fact('Είδος', b.genre)}
            ${fact('Διαδραματίζεται', (b.era || b.place) && html`${b.era && html`<a href="${toEra(b.era)}">${ERA_BY_ID[b.era].name}</a>`}${b.era && b.place && ', '}${b.place}`)}
          </dl>
        </div></div>
        <div class="sheet right"><section id="mine" aria-label="Η δική μου ανάγνωση"></section>
        <aside class="stats" id="stats"></aside></div>
      </article>
      ${!b.era && html`<section class="missing"><p><b>Σε ποια εποχή σε ταξιδεύει;</b> Μετράει πότε γίνεται η ιστορία, όχι πότε γράφτηκε. Αν δεν έχει εποχή, όπως πολλά ποιήματα και δοκίμια, άφησέ το κενό.</p>
        <form id="era" class="inline"><label class="sr" for="pr">Εποχή</label><select id="pr" name="era" required><option value="">Διάλεξε εποχή</option>${eraOptions()}</select><button class="btn ghost" type="submit">Αποθήκευση</button></form></section>`}
      ${!b.genre && html`<section class="missing"><p><b>Τι είδους βιβλίο είναι;</b> Έτσι θα το βρίσκουν κι άλλοι.</p>
        <form id="genre" class="inline"><label class="sr" for="pg">Είδος</label><select id="pg" name="genre" required><option value="">Διάλεξε είδος</option>${state.genres.map((g) => html`<option>${g}</option>`)}</select><button class="btn ghost" type="submit">Αποθήκευση</button></form></section>`}
      ${data.rooms.length > 0 && html`<section class="talk"><h2>Μίλα γι᾿ αυτό</h2><div class="chips">${data.rooms.map((x) => html`<a href="/chat/${x.id}">${icon('chat')} ${x.name}</a>`)}</div></section>`}
      <div class="columns">
        <section><h2>Κριτικές</h2><ul class="reviews" id="reviews"></ul></section>
        <section class="find-it"><h2>Πού θα το βρω</h2>
          <fieldset class="how formats"><legend class="sr">Μορφή</legend>${[['print', 'book', 'Βιβλίο'], ['ebook', 'tablet', 'E-book'], ['audio', 'ears', 'Audiobook']].map(([value, sign, name], i) => html`<label><input type="radio" name="format" value="${value}" ${i === 0 && html`checked`}>${icon(sign)}${name}</label>`)}</fieldset>
          <div class="format print"><ul class="links">${placesFor(b).map(place)}</ul>
          <p class="muted tiny">Οι σύνδεσμοι ανοίγουν αναζήτηση. Το ${APP_NAME} δεν ξέρει αν υπάρχει διαθέσιμο αντίτυπο.</p>
          <h3>Το είδαν αναγνώστες</h3><ul class="sightings" id="sightings"></ul>
          <form id="saw" class="stack"><label>Βιβλιοπωλείο ή βιβλιοθήκη<input name="place" required maxlength="80"></label><label>Πόλη<input name="city" maxlength="60"></label><p class="form-error" role="alert"></p><button class="btn ghost" type="submit">Το είδα εδώ</button></form>
          </div>
          <div class="format ebook"><ul class="links">${ebooksFor(b).map(place)}</ul>
          <p class="muted tiny">Οι σύνδεσμοι ανοίγουν αναζήτηση ή κατάλογο. Δεν έχουν όλα τα βιβλία e-book.</p></div>
          <div class="format audio"><ul class="links">${audiobooksFor(b).map(place)}</ul>
          <p class="muted tiny">Οι σύνδεσμοι ανοίγουν αναζήτηση ή κατάλογο. Δεν έχουν όλα τα βιβλία audiobook.</p></div>
        </section>
      </div>
      ${data.editions.length > 0 && html`<section><h2>Άλλες εκδόσεις του ίδιου έργου</h2>${bookGrid(data.editions)}</section>`}`,

    mount(box) {
      let mine = data.mine ?? NO_MARK;
      let arrived = []; // παρέες που μόλις έφτασαν όλες στον κοινό σταθμό
      const $ = (id) => box.querySelector(id);

      const drawShared = () => {
        const max = Math.max(...data.spread, 1);
        const x = data.book;
        $('#stats').innerHTML = html`${x.average != null ? html`<p class="big">${decimal(x.average)}<small>στα 10</small></p>` : html`<p class="muted">Χωρίς βαθμό ακόμα</p>`}
          <div class="bars" role="img" aria-label="Πόσοι έδωσαν κάθε βαθμό: ${data.spread.map((n, i) => `${i + 1}: ${n}`).join(', ')}">${data.spread.map((n, i) => html`<span style="--h:${Math.round((n / max) * 100)}%"><i></i>${i + 1}</span>`)}</div>
          <ul class="tally"><li>${count(x.readers, 'αναγνώστης', 'αναγνώστες')}</li>${x.listeners > 0 && html`<li>${count(x.listeners, 'το άκουσε', 'το άκουσαν')}</li>`}<li>${count(x.recommended, 'το προτείνει', 'το προτείνουν')}</li><li>${count(x.wanted, 'το θέλει', 'το θέλουν')}</li></ul>`;
        const written = data.reviews.filter((r) => r.review || r.rating);
        const quiet = data.reviews.filter((r) => !r.review && !r.rating);
        $('#reviews').innerHTML = html`${written.map((r) => reviewCard(r, { withBook: false, me: state.me }))}${!written.length && html`<li class="muted">Καμία κριτική ακόμα. Βάλε τα πρώτα αστέρια.</li>`}
          ${quiet.length > 0 && html`<li class="quiet"><span>Το διάβασαν επίσης</span>${quiet.map((r) => html`<a class="person" href="/anagnostes/${r.username}">${avatar(r)}${r.name}</a>`)}</li>`}`;
        $('#sightings').innerHTML = html`${data.sightings.map((s) => html`<li><b>${s.place}</b>${s.city && html`, ${s.city}`}<span class="muted">${s.name}, ${ago(s.at)}${s.username === state.me?.username && html` <button class="linky" type="button" data-unsee="${s.id}">Διαγραφή</button>`}</span></li>`)}${!data.sightings.length && html`<li class="muted">Κανείς ακόμα. Αν το δεις κάπου, γράψ᾿ το για τους επόμενους.</li>`}`;
      };
      const refresh = async () => { data = await api('GET', `/books/${b.id}`); drawShared(); };

      const save = async (change, stamps = true) => {
        const next = { ...mine, ...change };
        const before = Object.keys(state.visited).length;
        const old = mine;
        const r = await api('PUT', `/books/${b.id}/mark`, next.status ? next : { status: null });
        mine = r.mine ?? NO_MARK;
        state.visited = r.visited;
        await refresh();
        arrived = r.arrived ?? [];
        const fresh = Object.keys(state.visited).length > before;
        // Κάθε ανάγνωση αφήνει σφραγίδα, και η επανάληψη επίσης.
        const again = mine.status === 'read' && (old.status !== 'read' || mine.times > old.times);
        if (again && stamps) stampHit({ era: fresh && ERA_BY_ID[b.era], book: { id: b.id, title: b.title, rating: mine.rating, times: mine.times, heard: mine.heard } });
        return fresh;
      };

      const drawMine = () => {
        const read = mine.status === 'read'; const want = mine.status === 'want';
        $('#mine').innerHTML = html`<div class="choices">
            <button class="btn ${read && !mine.heard ? 'on' : 'ghost'}" type="button" data-status="read" aria-pressed="${String(read && !mine.heard)}">${icon('check')} Το διάβασα</button>
            <button class="btn ${read && mine.heard ? 'on' : 'ghost'}" type="button" data-status="heard" aria-pressed="${String(Boolean(read && mine.heard))}">${icon('ears')} Το άκουσα</button>
            <button class="btn ${want ? 'on' : 'ghost'}" type="button" data-status="want" aria-pressed="${String(want)}">${icon(want ? 'check' : 'plus')} Στη λίστα μου</button></div>
          <form id="review">
            ${starsInput(mine.rating, 'Η κριτική μου', 'given')}
            ${read && html`
            ${timesInput(mine.times, mine.heard)}
            <label class="check"><input type="checkbox" name="recommend" ${mine.recommend ? html`checked` : ''}> Το προτείνω σε άλλους</label>
            <details class="words" ${mine.review ? html`open` : ''}><summary>Γράψε δύο λόγια</summary><div>
            <label><span class="sr">Κείμενο κριτικής, προαιρετικό</span><textarea name="review" rows="4" maxlength="4000" placeholder="Τι σου έμεινε;">${mine.review}</textarea></label>
            <div class="row-between"><label class="check"><input type="checkbox" name="spoiler" ${mine.spoiler ? html`checked` : ''}> Αποκαλύπτει την πλοκή</label><button class="btn" type="submit">Αποθήκευση κειμένου</button></div></div></details>`}
          </form>`;
      };

      $('#mine').addEventListener('click', async (event) => {
        const el = event.target.closest('[data-status]');
        if (!el || askLogin()) return;
        const previous = mine;
        // «Το άκουσα» είναι κι αυτό διαβασμένο βιβλίο. Από το ένα στο άλλο αλλάζει μόνο ο τρόπος, και μένουν βαθμός και κριτική.
        const heard = el.dataset.status === 'heard' ? 1 : 0;
        const wanted = heard ? 'read' : el.dataset.status;
        const swap = mine.status === 'read' && wanted === 'read' && mine.heard !== heard;
        const status = mine.status === wanted && !swap ? null : wanted;
        el.disabled = true;
        try {
          const stamped = await save(status === 'read' ? { status, heard } : { ...NO_MARK, status });
          drawMine();
          $(`[data-status=${el.dataset.status}]`).focus();
          const undo = previous.status === 'read' && !swap ? async () => { try { await save(previous, false); drawMine(); } catch (error) { toast(error.message); } } : null;
          toast(arrived.length ? arrivedNote(arrived) : stamped ? `Νέα σφραγίδα: ταξίδεψες ${ERA_BY_ID[data.book.era].to}!` : swap ? (heard ? 'Σημειώθηκε ότι το άκουσες.' : 'Σημειώθηκε ότι το διάβασες.') : heard && status ? 'Μπήκε στο διαβατήριό σου, με ακουστικά.' : status === 'read' ? 'Μπήκε στα διαβασμένα σου.' : status === 'want' ? 'Μπήκε στη λίστα σου.' : 'Αφαιρέθηκε.', undo);
        } catch (error) { toast(error.message); el.disabled = false; }
      });
      // Ο βαθμός και η πρόταση αποθηκεύονται αμέσως, χωρίς να πειράζουν το κείμενο που γράφεται.
      $('#mine').addEventListener('click', stepTimes);
      $('#mine').addEventListener('change', async (event) => {
        const { name, value, checked } = event.target;
        if (name === 'times') {
          const times = Math.min(99, Math.max(1, Math.round(Number(value)) || 1));
          event.target.value = times;
          try { await save({ times }); toast(`Το ${mine.heard ? 'άκουσες' : 'διάβασες'} ${times === 1 ? 'μία φορά' : `${times} φορές`}.`); } catch (error) { toast(error.message); drawMine(); }
          return;
        }
        if (name !== 'rating' && name !== 'recommend') return;
        if (askLogin()) return;
        const first = mine.status !== 'read';
        if (name === 'rating') $('#given').textContent = `${value}/10`;
        try {
          // Ένα αστέρι αρκεί: το βιβλίο μπαίνει μόνο του στα διαβασμένα.
          const stamped = await save(name === 'rating' ? { status: 'read', rating: Number(value) } : { recommend: checked ? 1 : 0 });
          if (first) { drawMine(); $('.stars input:checked')?.focus(); }
          toast(arrived.length ? arrivedNote(arrived) : stamped ? `Έβαλες ${value} στα 10 και ταξίδεψες ${ERA_BY_ID[data.book.era].to}!` : name === 'rating' ? `Έβαλες ${value} στα 10.` : checked ? 'Το προτείνεις.' : 'Δεν το προτείνεις πια.');
        } catch (error) { toast(error.message); drawMine(); }
      });
      $('#mine').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = new FormData(event.target);
        const submit = event.target.querySelector('[type=submit]');
        submit.disabled = true;
        try { await save({ review: form.get('review'), spoiler: form.get('spoiler') ? 1 : 0 }); toast(mine.review ? 'Η κριτική σου αποθηκεύτηκε.' : 'Αποθηκεύτηκε χωρίς κείμενο.'); } catch (error) { toast(error.message); }
        submit.disabled = false;
      });
      onSubmit($('#era'), async (body) => { if (askLogin()) return; await api('POST', `/books/${b.id}/era`, body); toast('Μπήκε στο χρονοδιάγραμμα. Ευχαριστούμε!'); signedIn(await api('GET', '/me')); show({ keepScroll: true }); });
      onSubmit($('#genre'), async (body) => { if (askLogin()) return; await api('POST', `/books/${b.id}/genre`, body); toast('Το είδος αποθηκεύτηκε. Ευχαριστούμε!'); show({ keepScroll: true }); });
      onSubmit($('#saw'), async (body, form) => { if (askLogin()) return; await api('POST', `/books/${b.id}/sightings`, body); form.reset(); await refresh(); toast('Ευχαριστούμε! Τώρα το βλέπουν όλοι.'); });
      $('#sightings').addEventListener('click', async (event) => {
        const id = event.target.dataset.unsee;
        if (!id) return;
        try { await api('DELETE', `/sightings/${id}`); await refresh(); } catch (error) { toast(error.message); }
      });
      button(box, '[data-copy]', async (el) => { try { await navigator.clipboard.writeText(el.dataset.copy); toast('Αντέγραψα τον τίτλο. Κάνε επικόλληση στην αναζήτησή τους.'); } catch { /* ο browser δεν το επιτρέπει: ο σύνδεσμος ανοίγει κανονικά */ } });
      drawMine();
      drawShared();
    },
  };
}
const fact = (name, value) => (value ? html`<div><dt>${name}</dt><dd>${value}</dd></div>` : '');

/* ---------- Το ταξίδι στον χρόνο ---------- */
export async function journey({ query: params }) {
  const era = ERA_BY_ID[params.get('epoxi')];
  const done = Object.keys(state.visited).length;
  const [mine, shelf, hint] = await Promise.all([
    state.me ? api('GET', `/readers/${state.me.username}`) : { marks: [] },
    era ? api('GET', `/books?${query({ era: era.id })}`) : { books: [] },
    era ? api('GET', `/suggestion?${query({ era: era.id })}`) : {},
  ]);
  const read = mine.marks.filter((m) => m.status === 'read' && m.era && (!era || m.era === era.id)).map((m) => ({ ...m, average: m.rating }));
  const rest = shelf.books.filter((b) => !read.some((m) => m.id === b.id));
  const s = hint.suggestion;
  const pick = s && html`<section class="pick"><a href="/vivlia/${s.id}" tabindex="-1" aria-hidden="true">${cover(s, true)}</a><div><h2>${state.me ? `Δεν έχεις πάει ακόμα ${ERA_BY_ID[s.era].to}` : `Ταξίδεψε ${ERA_BY_ID[s.era].to}`}</h2><h3>${s.title}</h3><p class="muted">${s.author}</p><p>${s.description}</p><p class="actions"><a class="btn" href="/vivlia/${s.id}">Δες το βιβλίο</a></p></div></section>`;
  return {
    title: era ? era.name : 'Το ταξίδι μου',
    body: html`${era ? eraHead(era, html`<a href="/taxidi">Όλο το ταξίδι</a>`) : html`<h1>Το ταξίδι μου στον χρόνο</h1>`}
      ${!era && html`<p class="lead">${state.me ? `Έχεις ταξιδέψει σε ${done} από τις ${TOTAL} εποχές. Πάτα μια στάση για να δεις τα βιβλία της.` : 'Κάθε βιβλίο χρωματίζει την εποχή όπου διαδραματίζεται η ιστορία του. Πάτα μια στάση για να δεις τα βιβλία της.'}</p>`}
      ${timeline({ visited: state.visited, link: toEra, current: era?.id, label: 'Το ταξίδι μου στον χρόνο' })}
      <p class="legend"><span><i class="s0" style="background:#e8d3b1"></i>Δεν πήγα ακόμα</span><span><i style="background:#f1bd62"></i>1 βιβλίο</span><span><i style="background:#e89f3c"></i>2</span><span><i style="background:#dc7f33"></i>3</span><span><i style="background:#cb6233"></i>4 και πάνω</span></p>
      ${!era && mine.reader && passport('Το διαβατήριό μου')}
      ${!era && mine.reader && html`${mine.marks.some((m) => m.status === 'read') && shareStrip('Μοιράσου το διαβατήριό σου')}<section class="share-strip plain"><div><h2>Κοινό διαβατήριο με φίλους</h2><p>Το γεμίζετε μαζί, και γίνεται κι αυτό story και βίντεο.</p></div><p class="actions"><a class="btn ghost" href="/parees">Άνοιξε το κοινό διαβατήριο</a></p></section>`}
      ${era && read.length > 0 && html`<section><h2>Διάβασα από εδώ</h2>${bookGrid(read)}</section>`}
      ${pick}
      ${rest.length > 0 && html`<section><h2>Προτάσεις</h2>${bookGrid(rest)}</section>`}
      ${era && !shelf.books.length && empty('Κανένα βιβλίο σε αυτή τη στάση ακόμα', 'Ξέρεις κάποιο που διαδραματίζεται τότε; Πρόσθεσε το πρώτο.', html`<a class="btn" href="/prosthiki">Πρόσθεσε βιβλίο</a>`)}
      ${!state.me && html`<aside class="missing"><p>Με λογαριασμό, κάθε εποχή που διαβάζεις χρωματίζεται.</p><a class="btn" href="/eggrafi">Φτιάξε λογαριασμό</a></aside>`}`,
    mount(box, own) { centerTimeline(box); return era || !mine.reader ? null : mountPassport(box, mine, own); },
  };
}

/* ---------- Chat rooms ---------- */
const roomCard = (r) => html`<li><a href="/chat/${r.id}"><b>${r.name}</b><span class="muted">${[count(r.members, 'μέλος', 'μέλη'), r.books && count(r.books, 'βιβλίο', 'βιβλία')].filter(Boolean).join(', ')}</span>${r.lastAt && html`<span class="muted tiny">Τελευταίο μήνυμα ${ago(r.lastAt)}</span>`}</a></li>`;

export async function rooms({ query: params }) {
  const kind = params.get('eidos') === 'ekdoseis' ? 'publisher' : 'author';
  const q = params.get('q') ?? '';
  const data = await api('GET', `/rooms?${query({ kind, q })}`);
  const tab = (id, slug, name) => html`<a href="/chat${slug && `?eidos=${slug}`}" ${kind === id ? html`aria-current="page"` : ''}>${name}</a>`;
  return {
    title: 'Chat rooms',
    body: html`<h1>Chat rooms</h1><p class="lead">Κάθε συγγραφέας και κάθε εκδοτικός οίκος έχει το δικό του room. Μπες σε όσα αγαπάς και πιάσε κουβέντα.</p>
      ${data.mine.length > 0 && html`<section><h2>Τα δικά μου</h2><ul class="rooms">${data.mine.map(roomCard)}</ul></section>`}
      <nav class="switch" aria-label="Είδος room">${tab('author', '', 'Συγγραφείς')}${tab('publisher', 'ekdoseis', 'Εκδόσεις')}<a href="/parees">Παρέες</a></nav>
      <form class="filters" id="rooms"><label class="grow">${kind === 'author' ? 'Βρες συγγραφέα' : 'Βρες εκδοτικό οίκο'}<input type="search" name="q" value="${q}" placeholder="${kind === 'author' ? 'π.χ. Ζέη ή karagatsis' : 'π.χ. Ψυχογιός'}"></label><button class="btn" type="submit">Αναζήτηση</button></form>
      ${data.rooms.length ? html`<ul class="rooms">${data.rooms.map(roomCard)}</ul>${data.total > data.rooms.length && html`<p class="muted">Βλέπεις ${data.rooms.length} από τα ${data.total.toLocaleString('el')} rooms. Βρες τα υπόλοιπα με την αναζήτηση.</p>`}`
        : empty('Δεν βρέθηκε room', 'Ανοίγει μόνο του μόλις μπει στον κατάλογο το πρώτο βιβλίο. Αναζήτησε ένα βιβλίο ή πρόσθεσέ το.', html`<a class="btn" href="/vivlia?${query({ q })}">Αναζήτησε βιβλίο</a>`)}`,
    mount(box) {
      box.querySelector('#rooms').addEventListener('submit', (e) => { e.preventDefault(); go(`/chat?${query({ eidos: kind === 'publisher' && 'ekdoseis', q: new FormData(e.target).get('q') })}`); });
    },
  };
}

export async function room({ params }) {
  const d = await api('GET', `/rooms/${params.id}`);
  let { joined } = d;
  return {
    title: `Chat: ${d.room.name}`, className: 'room',
    body: html`<header class="room-head"><div><p class="muted"><a href="/chat${d.room.kind === 'publisher' ? '?eidos=ekdoseis' : ''}">Chat rooms</a>, ${d.room.kind === 'publisher' ? 'εκδόσεις' : 'συγγραφέας'}</p><h1>${d.room.name}</h1></div><button class="btn small" type="button" id="join"></button></header>
      ${chatBox(d.books)}
      <aside class="room-side"><section><h2>Μέλη</h2><ul id="members"></ul></section>
        ${d.books.length > 0 && html`<section><h2>Βιβλία</h2><ul>${d.books.slice(0, 8).map((b) => html`<li><a href="/vivlia/${b.id}">${b.title}</a></li>`)}</ul>${d.books.length > 8 && html`<a href="/vivlia?${query({ q: d.room.name })}">Όλα τα βιβλία</a>`}</section>`}</aside>`,
    mount(box) {
      const join = box.querySelector('#join');
      const talk = mountChat(box, { url: `/rooms/${d.room.id}/messages`, erase: '/messages', first: d, joined });
      const drawMembers = (members) => { box.querySelector('#members').innerHTML = html`${members.map((p) => html`<li><a class="person" href="/anagnostes/${p.username}">${avatar(p)}${p.name}</a></li>`)}${!members.length && html`<li class="muted">Κανείς ακόμα. Μπες πρώτος ή πρώτη.</li>`}`; };
      const drawJoin = () => { join.textContent = joined ? 'Βγες από το room' : 'Μπες στο room'; join.classList.toggle('ghost', joined); talk.allow(joined); };
      join.addEventListener('click', async () => {
        if (askLogin()) return;
        try { ({ joined } = await api('PUT', `/rooms/${d.room.id}/membership`, { on: !joined })); drawJoin(); drawMembers((await api('GET', `/rooms/${d.room.id}`)).members); if (joined) talk.focus(); } catch (error) { toast(error.message); }
      });
      drawJoin(); drawMembers(d.members);
      return { leave: talk.leave };
    },
  };
}

/* ---------- Αναγνώστες ---------- */
const matchTag = (m) => m && html`<span class="match"><b>${m.percent}%</b> ταίριασμα σε ${m.common} κοινά</span>`;
const followButton = (username, on) => html`<button class="btn small ${on ? 'on' : 'ghost'}" type="button" data-follow="${username}" aria-pressed="${on ? 'true' : 'false'}">${on ? 'Ακολουθείς' : 'Ακολούθησε'}</button>`;
function mountFollow(box, after) {
  button(box, '[data-follow]', async (el) => {
    if (askLogin()) return;
    el.disabled = true;
    try {
      const { iFollow } = await api('PUT', `/readers/${el.dataset.follow}/follow`, { on: el.getAttribute('aria-pressed') !== 'true' });
      el.setAttribute('aria-pressed', String(iFollow));
      el.className = `btn small ${iFollow ? 'on' : 'ghost'}`;
      el.textContent = iFollow ? 'Ακολουθείς' : 'Ακολούθησε';
      after?.();
    } catch (error) { toast(error.message); }
    el.disabled = false;
  });
}

export async function readers({ query: params }) {
  const q = params.get('q') ?? '';
  const data = await api('GET', `/readers?${query({ q })}`);
  return {
    title: 'Αναγνώστες',
    body: html`<h1>Αναγνώστες</h1>
      <p class="lead">${state.me ? 'Πρώτοι εμφανίζονται όσοι βάζουν παρόμοιους βαθμούς με εσένα. Χρειάζονται τουλάχιστον δύο κοινά βιβλία.' : 'Συνδέσου για να δεις ποιοι βάζουν παρόμοιους βαθμούς με εσένα.'}</p>
      <form class="filters" id="people"><label class="grow">Όνομα ή πόλη<input type="search" name="q" value="${q}" placeholder="π.χ. Δανάη ή Βόλος"></label><button class="btn" type="submit">Αναζήτηση</button></form>
      ${data.readers.length ? html`<ul class="people">${data.readers.map((r) => html`<li><a class="who" href="/anagnostes/${r.username}">${avatar(r)}<span><b>${r.name}</b><span class="muted">${[r.city, count(r.books, 'διαβασμένο', 'διαβασμένα')].filter(Boolean).join(', ')}</span></span></a>
        ${r.bio && html`<p>${r.bio}</p>`}${miniTimeline(r.visited)}<p class="tags">${matchTag(r.match)}${demoTag(r)}</p>${followButton(r.username, r.following)}</li>`)}</ul>` : empty('Δεν βρέθηκε κανείς', 'Δοκίμασε μόνο το μικρό όνομα ή την πόλη.')}`,
    mount(box) {
      box.querySelector('#people').addEventListener('submit', (e) => { e.preventDefault(); go(`/anagnostes?${query(Object.fromEntries(new FormData(e.target)))}`); });
      mountFollow(box);
    },
  };
}

export async function reader({ params, query: search }) {
  const d = await api('GET', `/readers/${encodeURIComponent(params.username)}`);
  const r = d.reader;
  const read = d.marks.filter((m) => m.status === 'read'); const want = d.marks.filter((m) => m.status === 'want');
  const picks = read.filter((m) => m.recommend); const reviews = read.filter((m) => m.review || m.rating);
  const rated = read.filter((m) => m.rating);
  const TABS = { diavasmena: ['Διαβασμένα', read], proteinei: [d.isMe ? 'Προτείνω' : 'Προτείνει', picks], kritikes: ['Κριτικές', reviews], lista: [d.isMe ? 'Η λίστα μου' : 'Η λίστα', want], diavatirio: ['Διαβατήριο', read] };
  const tab = Object.hasOwn(TABS, search.get('tab')) ? search.get('tab') : 'diavasmena';
  const [, items] = TABS[tab];
  const own = (m) => ({ ...m, average: m.rating });
  const people = (title, list) => html`<details class="follows"><summary>${title}</summary>${list.length ? html`<ul>${list.map((p) => html`<li><a class="person" href="/anagnostes/${p.username}">${avatar(p)}${p.name}</a></li>`)}</ul>` : html`<p class="muted">Κανείς ακόμα.</p>`}</details>`;
  return {
    title: r.name, className: 'profile',
    body: html`<header class="profile-head">
        <div>${d.isMe ? html`<a class="my-face" href="/rythmiseis" aria-label="${r.photo ? 'Άλλαξε φωτογραφία ή προσωπάκι' : 'Βάλε φωτογραφία ή προσωπάκι'}">${avatar(r)}<i>${icon('camera')}</i></a>` : avatar(r)}<h1>${r.name}</h1><p class="muted">@${r.username}${r.city && html`, ${r.city}`} ${demoTag(r)}</p>${r.bio ? html`<p class="lead bio">${r.bio}</p>` : d.isMe && html`<p><a href="/rythmiseis#bio">Γράψε το bio σου</a></p>`}
          <p class="tags">${matchTag(d.match)}</p>
          <p class="actions">${d.isMe ? html`<a class="btn ghost small" href="/rythmiseis">Επεξεργασία προφίλ</a><button class="btn ghost small" type="button" id="logout">Αποσύνδεση</button>` : html`${!d.iBlock && followButton(r.username, d.iFollow)}<button class="btn ghost small" type="button" id="block">${d.iBlock ? 'Άρση αποκλεισμού' : 'Αποκλεισμός'}</button>`}</p>
          ${d.iBlock && html`<p class="muted">Έχεις αποκλείσει αυτό το προφίλ. Τα μηνύματά του δεν φαίνονται στα chat σου.</p>`}
          <div class="numbers"><span><b>${read.length}</b> ${read.length === 1 ? 'βιβλίο' : 'βιβλία'}</span><span><b>${rated.length ? decimal(rated.reduce((s, m) => s + m.rating, 0) / rated.length) : '–'}</b> μέσος βαθμός</span><span><b>${Object.keys(d.visited).length}/${TOTAL}</b> εποχές</span></div>
          <div class="follow-lists">${people(count(d.followers.length, 'ακόλουθος', 'ακόλουθοι'), d.followers)}${people(`${d.following.length} ${d.isMe ? 'ακολουθείς' : 'ακολουθεί'}`, d.following)}</div></div>
        ${timeline({ visited: d.visited, link: d.isMe ? toEra : (id) => `/vivlia?era=${id}`, label: `Το ταξίδι στον χρόνο: ${r.name}` })}
      </header>
      <nav class="switch" aria-label="Ενότητες προφίλ">${Object.entries(TABS).map(([id, [name, list]]) => html`<a href="/anagnostes/${r.username}?tab=${id}" ${id === tab ? html`aria-current="page"` : ''}>${name} <span>${list.length}</span></a>`)}</nav>
      ${!items.length ? empty(d.isMe ? 'Τίποτα εδώ ακόμα' : 'Δεν υπάρχει κάτι εδώ ακόμα', d.isMe ? 'Βρες ένα βιβλίο που έχεις διαβάσει και σημείωσέ το.' : 'Ρίξε μια ματιά στις άλλες ενότητες.', d.isMe && html`<a class="btn" href="/vivlia">Βρες βιβλίο</a>`)
        : tab === 'diavatirio' ? passport(`Διαβατήριο: ${r.name}`) : tab === 'kritikes' ? html`<ul class="reviews two">${items.map((m) => reviewCard(m, { me: state.me }))}</ul>` : bookGrid(items.map(own))}`,
    mount(box, own) {
      const held = mountPassport(box, d, own);
      centerTimeline(box);
      mountFollow(box, () => show({ keepScroll: true }));
      const block = async (on) => { try { await api('PUT', `/readers/${encodeURIComponent(r.username)}/block`, { on }); show({ keepScroll: true }); toast(on ? `Δεν θα βλέπεις πια μηνύματα από: ${r.name}.` : 'Ο αποκλεισμός αφαιρέθηκε.', on && (() => block(false))); } catch (error) { toast(error.message); } };
      button(box, '#block', () => (askLogin() ? null : block(!d.iBlock)));
      button(box, '#logout', async () => { try { await api('POST', '/logout'); signedIn({ user: null, visited: {} }); toast('Αποσυνδέθηκες.'); go('/'); } catch (error) { toast(error.message); } });
      return held;
    },
  };
}

export async function feed() {
  const { items } = await api('GET', '/feed');
  return {
    title: 'Ροή', className: 'narrow',
    body: html`<h1>Ροή</h1>${items.length ? html`<ul class="reviews">${items.map((r) => reviewCard(r, { me: state.me }))}</ul>`
      : empty('Η ροή σου είναι άδεια', 'Ακολούθησε μερικούς αναγνώστες και εδώ θα βλέπεις τι διαβάζουν και τι προτείνουν.', html`<a class="btn" href="/anagnostes">Βρες αναγνώστες</a>`)}`,
  };
}

/* ---------- Λογαριασμός ---------- */
export function login({ query: params }) {
  const next = safePath(params.get('meta'));
  if (state.me) return { redirect: next };
  return {
    title: 'Σύνδεση', className: 'narrow form-page',
    body: html`<h1>Σύνδεση</h1><form class="stack" id="login"><label>Όνομα χρήστη<input name="username" autocomplete="username" autocapitalize="none" required></label>
      <label>Κωδικός<input name="password" type="password" autocomplete="current-password" required></label><p class="form-error" role="alert"></p><button class="btn" type="submit">Σύνδεση</button></form>
      <p>Πρώτη φορά εδώ; <a href="/eggrafi?${query({ meta: next })}">Φτιάξε λογαριασμό</a></p>`,
    mount(box) { onSubmit(box.querySelector('#login'), async (body) => { signedIn(await api('POST', '/login', body)); go(next, true); }); },
  };
}
export function signup({ query: params }) {
  const next = safePath(params.get('meta'));
  if (state.me) return { redirect: next };
  return {
    title: 'Νέος λογαριασμός', className: 'narrow form-page',
    body: html`<h1>Φτιάξε λογαριασμό</h1><form class="stack" id="signup">
      <label>Πώς σε λένε<input name="name" autocomplete="name" required maxlength="60"></label>
      <label>Όνομα χρήστη<input name="username" autocomplete="username" autocapitalize="none" required minlength="2" maxlength="30"><small>Στα ελληνικά ή στα αγγλικά, όπως σου αρέσει</small></label>
      <label>Πόλη (προαιρετικά)<input name="city" maxlength="60"></label>
      <label>Κωδικός<input name="password" type="password" autocomplete="new-password" required maxlength="200" aria-describedby="rule"><small id="rule">Απαιτούνται τουλάχιστον 8 χαρακτήρες. Μπορεί να είναι γράμματα, αριθμοί ή σύμβολα, όπως θέλεις.</small><small id="length" aria-live="polite"></small></label>
      <label>Ο κωδικός ξανά<input name="again" type="password" autocomplete="new-password" required aria-describedby="same"><small id="same" aria-live="polite">Για να σιγουρευτούμε ότι τον έγραψες σωστά</small></label>
      <p class="form-error" role="alert"></p><button class="btn" type="submit">Φτιάξε λογαριασμό</button></form>
      <p>Έχεις ήδη; <a href="/syndesi?${query({ meta: next })}">Συνδέσου</a></p>`,
    mount(box) {
      const { password, again } = box.querySelector('#signup').elements;
      const note = box.querySelector('#same');
      const check = () => {
        const wrong = again.value !== '' && again.value !== password.value;
        note.textContent = !again.value ? 'Για να σιγουρευτούμε ότι τον έγραψες σωστά' : wrong ? 'Οι δύο κωδικοί δεν είναι ίδιοι' : 'Οι δύο κωδικοί ταιριάζουν';
        note.classList.toggle('bad', wrong);
        again.setAttribute('aria-invalid', String(wrong));
      };
      const length = box.querySelector('#length');
      const measure = () => {
        const n = password.value.length; const short = n > 0 && n < 8;
        length.textContent = !n ? '' : !short ? 'Εντάξει, φτάνουν' : n === 7 ? 'Λείπει 1 χαρακτήρας ακόμα' : `Λείπουν ${8 - n} χαρακτήρες ακόμα`;
        length.classList.toggle('bad', short);
        password.setCustomValidity(short ? 'Ο κωδικός θέλει τουλάχιστον 8 χαρακτήρες.' : '');
      };
      password.addEventListener('input', () => { measure(); check(); }); again.addEventListener('input', check);
      onSubmit(box.querySelector('#signup'), async ({ again: second, ...body }) => {
        if (second !== body.password) { again.focus(); throw new Error('Ο λογαριασμός δεν φτιάχτηκε ακόμα. Γράψε ξανά τον δεύτερο κωδικό.'); }
        signedIn(await api('POST', '/signup', body)); toast(`Καλώς ήρθες, ${state.me.name}!`); go(next, true);
      });
    },
  };
}
export async function settings() {
  if (!state.me) return { redirect: '/syndesi?meta=/rythmiseis' };
  const { readers: blocked } = await api('GET', '/blocks');
  const u = state.me;
  return {
    title: 'Επεξεργασία προφίλ', className: 'narrow form-page',
    body: html`<h1>Επεξεργασία προφίλ</h1><form class="stack" id="settings">${facePicker(u)}<label>Όνομα<input name="name" value="${u.name}" required maxlength="60"></label><label>Πόλη<input name="city" value="${u.city}" maxlength="60"></label>
      <label>Bio<textarea name="bio" id="bio" rows="3" maxlength="240" aria-describedby="bio-left" placeholder="Τι διαβάζεις, τι αγαπάς, ποιο βιβλίο δανείζεις σε όλους">${u.bio}</textarea><small id="bio-left"></small></label>
      <fieldset class="hues"><legend>Χρώμα, όταν δεν έχεις φωτογραφία</legend>${[0, 1, 2, 3, 4, 5].map((h) => html`<label><input type="radio" name="hue" value="${h}" ${h === u.hue ? html`checked` : ''}><span class="avatar hue-${h}"></span><span class="sr">Χρώμα ${h + 1}</span></label>`)}</fieldset>
      <p class="form-error" role="alert"></p><button class="btn" type="submit">Αποθήκευση</button></form>
      ${blocked.length > 0 && html`<section class="danger"><h2>Αποκλεισμένοι</h2><ul>${blocked.map((p) => html`<li><a class="person" href="/anagnostes/${p.username}">${avatar(p)}${p.name}</a><button class="btn ghost small" type="button" data-unblock="${p.username}">Άρση αποκλεισμού</button></li>`)}</ul></section>`}
      <section class="danger"><h2>Διαγραφή λογαριασμού</h2><details><summary>Θέλω να διαγράψω τον λογαριασμό μου</summary>
        <form class="stack" id="erase"><p>Θα σβηστούν οριστικά το διαβατήριο, οι κριτικές, τα μηνύματα και οι λίστες σου. Δεν υπάρχει αναίρεση.</p>
          <label>Γράψε τον κωδικό σου για επιβεβαίωση<input type="password" name="password" autocomplete="current-password" required></label><p class="form-error" role="alert"></p><button class="btn" type="submit">Διαγραφή για πάντα</button></form></details></section>`,
    mount(box) {
      button(box, '[data-unblock]', async (el) => { try { await api('PUT', `/readers/${encodeURIComponent(el.dataset.unblock)}/block`, { on: false }); show({ keepScroll: true }); } catch (error) { toast(error.message); } });
      onSubmit(box.querySelector('#erase'), async (body) => { await api('DELETE', '/me', body); signedIn({ user: null, visited: {} }); go('/'); toast('Ο λογαριασμός σου διαγράφηκε.'); });
      const photo = mountFace(box, u);
      const bio = box.querySelector('#bio');
      const left = () => { box.querySelector('#bio-left').textContent = `${bio.value.length} από 240 χαρακτήρες`; };
      bio.addEventListener('input', left); left();
      if (location.hash === '#bio') bio.focus();
      onSubmit(box.querySelector('#settings'), async (body) => { signedIn(await api('PATCH', '/me', { ...body, photo: photo() })); toast('Το προφίλ σου ενημερώθηκε.'); go(`/anagnostes/${u.username}`); });
    },
  };
}

/* ---------- Προσθήκη βιβλίου ---------- */
export function addBook({ query: params }) {
  if (!state.me) return { redirect: `/syndesi?meta=${encodeURIComponent('/prosthiki')}` };
  return {
    title: 'Πρόσθεσε βιβλίο', className: 'narrow form-page',
    body: html`<h1>Πρόσθεσε βιβλίο</h1><form class="stack" id="add">
      <label>Τίτλος<input name="title" required maxlength="200" value="${params.get('title') ?? ''}"></label><label>Συγγραφέας<input name="author" required maxlength="200"></label>
      <div class="pair"><label>Εκδότης<input name="publisher" maxlength="150"></label><label>Έτος έκδοσης<input name="editionYear" inputmode="numeric" pattern="[0-9]{4}" title="Τέσσερα ψηφία"></label></div>
      <div class="pair"><label>ISBN<input name="isbn" inputmode="numeric" maxlength="20"></label><label>Είδος<select name="genre"><option value="">Διάλεξε</option>${state.genres.map((g) => html`<option>${g}</option>`)}</select></label></div>
      <div class="pair"><label>Πότε διαδραματίζεται<select name="era"><option value="">Δεν ξέρω</option>${eraOptions()}</select></label><label>Πού διαδραματίζεται<input name="place" maxlength="80"></label></div>
      <label>Περίληψη<textarea name="description" rows="3" maxlength="800"></textarea></label>
      <label>Φωτογραφία εξωφύλλου<input type="file" id="photo" accept="image/*"></label><img id="preview" alt="Το εξώφυλλο που διάλεξες" hidden>
      <p class="form-error" role="alert"></p><button class="btn" type="submit">Πρόσθεσε βιβλίο</button></form>`,
    mount(box) {
      let image = null;
      const preview = box.querySelector('#preview');
      box.querySelector('#photo').addEventListener('change', async (event) => {
        image = null; preview.hidden = true;
        const file = event.target.files[0];
        if (!file) return;
        try { image = await shrink(file); preview.src = image; preview.hidden = false; } catch { toast('Αυτή η εικόνα δεν ανοίγει. Δοκίμασε JPG ή PNG.'); event.target.value = ''; }
      });
      onSubmit(box.querySelector('#add'), async (body) => { const { id } = await api('POST', '/books', { ...body, cover: image }); toast('Το βιβλίο προστέθηκε.'); go(`/vivlia/${id}`); });
    },
  };
}
/** Μικραίνει τη φωτογραφία μέσα στον browser, ώστε να ανεβαίνουν λίγα KB αντί για MB. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 480 / bitmap.width, 720 / bitmap.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}
