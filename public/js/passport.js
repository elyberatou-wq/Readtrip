// Το διαβατήριο του αναγνώστη: ανοίγει σαν βιβλίο και γεμίζει σφραγίδες.
// Μεγάλη σφραγίδα για κάθε εποχή, μικρή για κάθε βιβλίο που διαβάστηκε.
import { html } from './lib.js';
import { ERAS } from './eras.js';
import { APP_NAME } from './config.js';
import { avatar, icon } from './parts.js';
import { wordmark } from './logo.js';

/** Ένα μικρό σχέδιο για κάθε εποχή, σε πλαίσιο 48x48. */
export const MOTIFS = {
  ancient: 'M6 18L24 7l18 11zM8 22h32M12 22v15M20 22v15M28 22v15M36 22v15M7 41h34M10 37h28',
  middle: 'M24 4v7M21 7h6M15 22a9 9 0 0118 0M13 22h22v19H13zM6 41V29h7M35 29h7v12M5 41h38M21 41v-8a3 3 0 016 0v8M19 27h2M27 27h2',
  1500: 'M7 33h34l-5 8H13zM24 33V6M24 9c9 2 12 9 11 19H24M24 12c-7 2-11 8-11 16h11M24 6l6 2-6 2M4 45c4-3 6 0 10 0s6-3 10 0 6 0 10 0 6-3 10 0',
  1800: 'M40 6C24 8 14 18 13 34M40 6c1 13-7 24-25 25M13 34l-4 8M34 12L15 31M22 42h18M9 42h7',
  1850: 'M6 34V14h13v8h17l4 5v7zM26 22v-9h6v9M10 18h5v5h-5M12 40a4 4 0 100-8 4 4 0 000 8zM24 40a4 4 0 100-8 4 4 0 000 8zM35 40a4 4 0 100-8 4 4 0 000 8zM30 8c3-3 6 1 9-2M3 43h42',
  1900: 'M24 5c-9 0-14 6-14 13 0 6 6 11 10 15h8c4-4 10-9 10-15 0-7-5-13-14-13zM24 5c-5 4-6 20-3 28M24 5c5 4 6 20 3 28M20 33l1 4M28 33l-1 4M20 37h8v6h-8zM10 18h28',
  1910: 'M5 17h38M5 27h38M12 17v10M36 17v10M20 22h8v14h-8zM24 36v7M17 41h14M24 22v-9M17 13h14',
  1920: 'M12 43h24V33H12zM16 33v-4h12v4M22 29c0-6 3-8 5-11M20 10c2 6 6 9 14 10 4-3 6-9 4-15-7-1-14 1-18 5zM36 38h5v-4',
  1930: 'M9 41V20C9 11 16 6 24 6s15 5 15 14v21zM16 26c0-6 3-11 8-11s8 5 8 11zM24 15v11M20 17v9M28 17v9M17 34h.5M31 34h.5M22 34h4M9 30h30',
  1940: 'M5 12h38v26H5zM5 12l19 15 19-15M5 38l14-15M43 38L29 23M33 17h5',
  1950: 'M8 21h27v20H8zM35 28l8-5v15l-8-5M15 19a6 6 0 100-12 6 6 0 000 12zM29 19a5 5 0 100-10 5 5 0 000 10zM13 27h9',
  1960: 'M24 43a19 19 0 100-38 19 19 0 000 38zM24 30a6 6 0 100-12 6 6 0 000 12zM24 24.5v-1M11 24a13 13 0 0113-13M37 24a13 13 0 01-13 13',
  1970: 'M5 14h38v26H5zM10 19h21v16H10zM36 21h2M36 27h2M36 33h2M17 5l7 9 8-9M12 40l-2 4M36 40l2 4',
  1980: 'M5 11h38v27H5zM10 16h28v12H10zM17 25a3 3 0 100-6 3 3 0 000 6zM31 25a3 3 0 100-6 3 3 0 000 6zM20 22h8M13 38l3-6h16l3 6',
  1990: 'M7 7h29l5 5v29H7zM15 7v12h18V7M27 10v6M13 41V26h22v15M18 31h12M18 36h12',
  2000: 'M15 4h18v40H15zM19 9h10v11H19zM20 26h1M24 26h1M28 26h1M20 32h1M24 32h1M28 32h1M20 38h1M24 38h1M28 38h1',
  2010: 'M14 4h20v40H14zM14 10h20M14 37h20M23 40.500h2M20 20h8M20 25h8M20 30h5',
  2020: 'M6 23L24 7l18 16M11 19v23h26V19M19 42V29h10v13M24 17v5M21.500 19.500h5',
  future: 'M24 4c8 6 10 15 8 27H16C14 19 16 10 24 4zM24 21a4 4 0 100-8 4 4 0 000 8zM16 23l-7 9v7l8-5M32 23l7 9v7l-8-5M20 36l4 8 4-8M8 8h.5M40 9h.5M6 18h.5',
};
const SHAPES = [
  html`<circle cx="80" cy="80" r="74"/><circle cx="80" cy="80" r="68" stroke-width="1.4"/>`,
  html`<rect x="6" y="18" width="148" height="124" rx="9"/><rect x="12" y="24" width="136" height="112" rx="5" stroke-width="1.4"/>`,
  html`<path d="M44 8h72l38 72-38 72H44L6 80z"/><path d="M48 15h64l34 65-34 65H48L14 80z" stroke-width="1.4"/>`,
  html`<ellipse cx="80" cy="80" rx="75" ry="63"/><ellipse cx="80" cy="80" rx="69" ry="57" stroke-width="1.4"/>`,
  html`<rect x="8" y="8" width="144" height="144" rx="3" stroke-dasharray="1 8" stroke-width="6" stroke-linecap="round"/><rect x="17" y="17" width="126" height="126" stroke-width="1.6"/>`,
];
export const TILT = [-9, 6, -4, 11, -7, 4, -12, 8, -3, 10, -6];
export const INKS = ['#7a2323', '#575a22', '#a9452a', '#6b3049', '#8f5a12', '#4b2c1e'];
const day = (time) => new Date(time).toLocaleDateString('el', { day: 'numeric', month: 'numeric', year: 'numeric' });

/** Η μεγάλη σφραγίδα μιας εποχής. Χωρίς ημερομηνία μένει ένα άδειο περίγραμμα. */
export function eraStamp(era, { at, sample } = {}) {
  const i = ERAS.indexOf(era);
  const inked = at || sample;
  return html`<svg class="stamp ${inked ? 'inked' : 'blank'}" viewBox="0 0 160 160" style="--ink-color:${INKS[(i * 5 + 2) % 6]};--tilt:${TILT[i % TILT.length]}deg" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="3.500">${SHAPES[i % SHAPES.length]}<path d="${MOTIFS[era.id]}" transform="translate(50 28) scale(1.250)" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/></g>
    <text x="80" y="110" class="big-word">${era.short}</text>${inked && html`<text x="80" y="127" class="small-word">${at ? day(at) : APP_NAME}</text>`}</svg>`;
}

/** Πότε μπήκε η πρώτη σφραγίδα κάθε εποχής. */
const firstVisits = (read) => read.reduce((seen, m) => (m.era && !(seen[m.era] <= m.readAt) ? { ...seen, [m.era]: m.readAt } : seen), {});

// Το σχήμα και το μελάνι βγαίνουν από το βιβλίο, ώστε η σφραγίδα που πέφτει να είναι ίδια με αυτή στο διαβατήριο.
const bookLook = (m) => html`class="book-stamp form-${m.id % 4}" style="--ink-color:${INKS[m.id % 6]};--tilt:${TILT[(m.id * 3) % TILT.length] / 2.5}deg"`;
const firstNames = (who) => who.map((w) => w.name.split(' ')[0]);
const bookFace = (m) => html`${m.heard > 0 && html`<i>${icon('ears')}<span class="sr">Audiobook: </span></i>`}<b>${m.title}</b><span>${m.who ? (m.who.length > 2 ? `${firstNames(m.who)[0]} και άλλοι ${m.who.length - 1}` : firstNames(m.who).join(', ')) : html`${day(m.readAt)}${m.rating && ` ★ ${m.rating}/10`}`}</span>${m.times > 1 && html`<em>×${m.times}<span class="sr"> φορές</span></em>`}`;
const bookStamp = (m) => html`<a ${bookLook(m)} href="/vivlia/${m.id}">${bookFace(m)}</a>`;
const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
const LATIN = { Α: 'A', Β: 'V', Γ: 'G', Δ: 'D', Ε: 'E', Ζ: 'Z', Η: 'I', Θ: 'TH', Ι: 'I', Κ: 'K', Λ: 'L', Μ: 'M', Ν: 'N', Ξ: 'X', Ο: 'O', Π: 'P', Ρ: 'R', Σ: 'S', Τ: 'T', Υ: 'Y', Φ: 'F', Χ: 'CH', Ψ: 'PS', Ω: 'O' };
const latin = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[Α-Ω]/g, (c) => LATIN[c] ?? c).replace(/[^A-Z0-9]+/g, '<');

/** Οι σελίδες του διαβατηρίου με τη σειρά, ξεκινώντας από το εξώφυλλο. */
function pagesOf({ reader, marks, isMe, circle, members }) {
  const read = marks.filter((m) => m.status === 'read').sort((a, b) => a.readAt - b.readAt);
  const visits = firstVisits(read);
  const done = Object.keys(visits).length;
  const line = `P<${latin(APP_NAME)}<<${latin(circle ? circle.name : reader.username)}`.padEnd(34, '<').slice(0, 34);
  const pages = [
    { name: 'Εξώφυλλο', kind: 'front', body: html`<div class="gilt">${wordmark}<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="46" stroke-width="1"/><path d="M60 44c-9-7-19-8-29-6v38c10-2 20-1 29 6 9-7 19-8 29-6V38c-10-2-20-1-29 6zM60 44v38M38 48c5-1 10 0 15 3M38 57c5-1 10 0 15 3M82 48c-5-1-10 0-15 3M82 57c-5-1-10 0-15 3"/></g></svg><b>${circle ? html`Κοινό<br>διαβατήριο` : html`Διαβατήριο<br>αναγνώστη`}</b></div>` },
    circle ? { name: 'Στοιχεία', kind: 'identity', body: html`<h3>Στοιχεία παρέας</h3><div class="holder"><span class="photo crowd">${members.slice(0, 6).map(avatar)}</span><dl>
        <div><dt>Όνομα</dt><dd>${circle.name}</dd></div><div><dt>Μέλη</dt><dd>${members.length > 5 ? `${firstNames(members).slice(0, 4).join(', ')} και άλλοι ${members.length - 4}` : firstNames(members).join(', ')}</dd></div>
        <div><dt>Ημερομηνία έκδοσης</dt><dd>${day(circle.since)}</dd></div><div><dt>Ταξίδια</dt><dd>${read.length}</dd></div><div><dt>Εποχές</dt><dd>${done} από τις ${ERAS.length}</dd></div></dl></div>
        <p class="wish">Κάθε βιβλίο που διαβάζει ένα μέλος σφραγίζεται για όλη την παρέα.</p><p class="machine" aria-hidden="true">${line}</p>` } : { name: 'Στοιχεία', kind: 'identity', body: html`<h3>Στοιχεία κατόχου</h3><div class="holder"><span class="photo ${reader.photo ? 'real' : ''}">${avatar(reader)}</span><dl>
        <div><dt>Όνομα</dt><dd>${reader.name}</dd></div>${reader.city && html`<div><dt>Πόλη</dt><dd>${reader.city}</dd></div>`}
        <div><dt>Ημερομηνία έκδοσης</dt><dd>${day(reader.since)}</dd></div><div><dt>Ταξίδια</dt><dd>${read.length}</dd></div><div><dt>Εποχές</dt><dd>${done} από τις ${ERAS.length}</dd></div></dl></div>
        <p class="wish">Ο κάτοχος μπορεί να ταξιδεύει ελεύθερα σε κάθε εποχή, αρκεί να έχει διαβάσει ένα βιβλίο.</p><p class="machine" aria-hidden="true">${line}</p>` },
    ...chunk(ERAS, 5).map((eras) => ({ name: 'Εποχές', kind: 'eras', body: html`<h3>Εποχές</h3><ul>${eras.map((e) => html`<li><a href="${circle ? `/vivlia?era=${e.id}` : `/taxidi?epoxi=${e.id}`}" aria-label="${e.name}: ${visits[e.id] ? `σφραγίδα από ${day(visits[e.id])}` : 'χωρίς σφραγίδα ακόμα'}">${eraStamp(e, { at: visits[e.id] })}</a></li>`)}</ul>` })),
    ...(read.length ? chunk(read, 8) : [[]]).map((list) => ({ name: 'Ταξίδια', kind: 'trips', body: html`<h3>Ταξίδια</h3>${list.length ? html`<ul>${list.map((m) => html`<li>${bookStamp(m)}</li>`)}</ul>`
      : html`<p class="wish">${isMe ? 'Εδώ θα μπαίνει μια σφραγίδα για κάθε βιβλίο που διαβάζεις.' : 'Καμία σφραγίδα ακόμα.'}</p>${isMe && html`<a class="btn small" href="/vivlia">Βρες το πρώτο</a>`}`}` })),
  ];
  // Το οπισθόφυλλο πέφτει πάντα στην πίσω όψη ενός φύλλου.
  if (pages.length % 2 === 0) pages.push({ name: 'Κενή σελίδα', kind: 'trips', body: html`<p class="wish">Χώρος για τα επόμενα ταξίδια.</p>` });
  pages.push({ name: 'Οπισθόφυλλο', kind: 'back', body: html`<div class="gilt"><span>Καλή ανάγνωση</span></div>` });
  return pages;
}

const edge = (step, name, path) => html`<button class="edge ${step < 0 ? 'prev' : 'next'}" type="button" data-turn="${step}" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
export const passport = (title) => html`<section class="passport" aria-roledescription="βιβλίο" aria-label="${title}" tabindex="0"><div class="spread"><div class="booklet"></div>${edge(-1, 'Προηγούμενη σελίδα', 'M15 5l-7 7 7 7')}${edge(1, 'Επόμενη σελίδα', 'M9 5l7 7-7 7')}</div>
  <div class="turner"><button class="btn ghost small" type="button" data-turn="-1">Πίσω</button><span class="where" aria-live="polite"></span><button class="btn small" type="button" data-turn="1">Άνοιξέ το</button></div></section>`;

/** Ζωντανεύει το διαβατήριο: κουμπιά, βελάκια, σύρσιμο με το δάχτυλο. Σε κινητό φαίνεται μία σελίδα τη φορά. */
export function mountPassport(box, data, own) {
  const root = box.querySelector('.passport');
  if (!root) return {};
  const spread = root.querySelector('.spread');
  const booklet = root.querySelector('.booklet');
  const pages = pagesOf(data);
  const narrow = matchMedia('(max-width: 760px)');
  let leaves = [];
  // Ανοίγει στη σελίδα που το είχαμε αφήσει.
  let turned = own?.page ? (narrow.matches ? own.page : Math.ceil(own.page / 2)) : 0;

  const face = (p, i, side) => html`<div class="face ${side} ${p ? `is-${p.kind}` : 'is-plain'}" data-page="${i}">${p?.body}${p && !['front', 'back'].includes(p.kind) && html`<span class="folio">${i}</span>`}</div>`;
  function build() {
    const single = narrow.matches;
    // Στο κινητό κάθε σελίδα είναι ένα φύλλο, στον υπολογιστή κάθε φύλλο έχει δύο. Κρατάμε τη θέση μας όταν αλλάζει.
    const at = !leaves.length ? Math.min(turned, single ? pages.length - 1 : pages.length / 2) : single ? Math.min(turned * 2, pages.length - 1) : Math.ceil(turned / 2);
    spread.classList.toggle('single', single);
    booklet.innerHTML = single ? pages.map((p, i) => html`<div class="leaf">${face(p, i, 'recto')}${face(null, i, 'verso')}</div>`).join('')
      : chunk(pages, 2).map(([a, b], i) => html`<div class="leaf">${face(a, i * 2, 'recto')}${face(b, i * 2 + 1, 'verso')}</div>`).join('');
    leaves = [...booklet.children];
    turned = at;
    draw();
  }
  function draw(moving) {
    const single = narrow.matches; const last = single ? leaves.length - 1 : leaves.length;
    leaves.forEach((leaf, i) => {
      leaf.classList.toggle('turned', i < turned);
      leaf.style.zIndex = leaf === moving ? leaves.length + 1 : i < turned ? i : leaves.length - i;
      // Ό,τι δεν φαίνεται δεν παίρνει ούτε κλικ ούτε εστίαση.
      leaf.querySelector('.recto').inert = i !== turned;
      leaf.querySelector('.verso').inert = i !== turned - 1;
    });
    spread.dataset.at = turned === 0 ? 'front' : !single && turned === last ? 'back' : 'open';
    const focused = document.activeElement;
    for (const b of root.querySelectorAll('[data-turn]')) b.disabled = turned === (b.dataset.turn === '-1' ? 0 : last);
    // Το κουμπί που πατήθηκε μπορεί να έσβησε: κρατάμε την εστίαση στο διαβατήριο, για να δουλεύουν τα βελάκια.
    if (focused?.disabled && root.contains(focused)) root.focus({ preventScroll: true });
    root.querySelector('.turner [data-turn="1"]').textContent = turned === 0 ? 'Άνοιξέ το' : 'Επόμενη';
    const shown = single ? [pages[turned]] : [pages[turned * 2 - 1], pages[turned * 2]].filter(Boolean);
    root.querySelector('.where').textContent = [...new Set(shown.map((p) => p.name))].join(' και ');
  }
  function turn(step) {
    const to = turned + step;
    if (to < 0 || to > (narrow.matches ? leaves.length - 1 : leaves.length)) return;
    const moving = leaves[step > 0 ? turned : to];
    turned = to;
    draw(moving);
    setTimeout(() => { if (turned === to) draw(); }, 700);
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-turn]');
    if (button) { turn(Number(button.dataset.turn)); return; }
    if (event.target.closest('a')) return;
    const page = event.target.closest('.face');
    if (page) turn(page.classList.contains('verso') ? -1 : 1);
  });
  root.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[event.key];
    if (step) { event.preventDefault(); turn(step); }
  });
  let from = null;
  booklet.addEventListener('touchstart', (event) => { from = event.touches[0]; }, { passive: true });
  booklet.addEventListener('touchend', (event) => {
    if (!from) return;
    const dx = event.changedTouches[0].clientX - from.clientX; const dy = event.changedTouches[0].clientY - from.clientY;
    from = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { event.preventDefault(); turn(dx < 0 ? 1 : -1); }
  });
  narrow.addEventListener('change', build);
  build();
  return { leave: () => narrow.removeEventListener('change', build), keep: () => ({ page: narrow.matches ? turned : turned * 2 }) };
}

/** Η στιγμή που πέφτουν οι σφραγίδες: πρώτα η μεγάλη, αν η εποχή είναι καινούργια, και μετά η μικρή του βιβλίου. */
let clearHits = () => {};
export function stampHit({ era = null, book = null }, parent = document.body) {
  clearHits();
  const el = document.createElement('div');
  parent.append(el);
  const timers = [];
  clearHits = () => { timers.forEach(clearTimeout); el.remove(); };
  const small = () => {
    const wrap = document.createElement('div');
    wrap.className = 'stamp-hit small';
    wrap.innerHTML = html`<div class="pad"><div ${bookLook(book)}>${bookFace({ readAt: Date.now(), ...book })}</div></div>`;
    el.replaceChildren(wrap);
    timers.push(setTimeout(clearHits, 1900));
  };
  if (!era) { small(); return; }
  el.innerHTML = html`<div class="stamp-hit">${eraStamp(era, { at: Date.now() })}</div>`;
  timers.push(setTimeout(book ? small : clearHits, 1900));
}
