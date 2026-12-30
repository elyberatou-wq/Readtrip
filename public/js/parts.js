// Κομμάτια διεπαφής που επαναλαμβάνονται: εξώφυλλο, κάρτα βιβλίου, κριτική, χρονοδιάγραμμα.
import { html, ago, decimal } from './lib.js';
import { ERAS } from './eras.js';

const PATHS = {
  star: 'M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z',
  heart: 'M12 20.5C5 15.6 2.8 12.3 2.8 8.9 2.8 6.1 5 4.2 7.4 4.2c1.9 0 3.5 1 4.6 2.8 1.1-1.8 2.7-2.8 4.6-2.8 2.4 0 4.6 1.9 4.6 4.7 0 3.4-2.2 6.7-9.2 11.6z',
  tablet: 'M6.500 2.500h11A1.500 1.500 0 0119 4v16a1.500 1.500 0 01-1.500 1.500h-11A1.500 1.500 0 015 20V4a1.500 1.500 0 011.500-1.500zM8.500 7h7M8.500 10.500h7M8.500 14h4M11 18.500h2',
  ears: 'M4 17v-3.500a8 8 0 0116 0V17M4 15h3.500v6H5.500A1.500 1.500 0 014 19.500zM20 15h-3.500v6h2a1.500 1.500 0 001.500-1.500z',
  check: 'M4.5 12.5l5 5 10-11', plus: 'M12 5v14M5 12h14', search: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20.5 20.5',
  home: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z', time: 'M3 12h18M6 8v8M12 5v14M18 8v8', chat: 'M4 5h16v11H11l-5 4v-4H4z',
  image: 'M7 3h10a1.5 1.5 0 011.5 1.5v15A1.5 1.5 0 0117 21H7a1.5 1.5 0 01-1.5-1.5v-15A1.5 1.5 0 017 3zM6 17l4-4.5 3 3 2-2 3 3M14.5 8.5h.01',
  film: 'M7 3h10a1.5 1.5 0 011.5 1.5v15A1.5 1.5 0 0117 21H7a1.5 1.5 0 01-1.5-1.5v-15A1.5 1.5 0 017 3zM10 8.7l5 3.3-5 3.3z',
  group: 'M5 4.5h10.5A1.5 1.5 0 0117 6v13.5H6.5A1.5 1.5 0 015 18zM19.5 7v14.5H9M11 14.5s-3-1.8-3-3.7a1.6 1.6 0 013-.8 1.6 1.6 0 013 .8c0 1.9-3 3.7-3 3.7z',
  people: 'M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 010 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5',
  camera: 'M4.500 7.500h3l1.500-2.500h6l1.500 2.500h3A1.500 1.500 0 0121 9v9a1.500 1.500 0 01-1.500 1.500h-15A1.500 1.500 0 013 18V9a1.500 1.500 0 011.500-1.500zM12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z',
  feed: 'M5 5h14M5 12h14M5 19h9', book: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11', out: 'M7 17L17 7M9 7h8v8', thumb: 'M7 11l4-7.5c1.5 0 2.5 1 2.5 2.5V9.5h5a2 2 0 012 2.3l-1.1 6.5a2 2 0 01-2 1.7H7zM3.5 11H7v9H3.5z',
};
export const icon = (name, solid) => html`<svg class="icon ${solid ? 'solid' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

const HUES = 6;
export const hueOf = (text) => [...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) % 9973, 7) % HUES;

/** Αν δεν υπάρχει φωτογραφία, το εξώφυλλο σχεδιάζεται σαν παλιό πανόδετο βιβλίο με ετικέτα. */
export function cover(book, eager) {
  const word = Math.max(...book.title.split(/\s+/).map((w) => w.length));
  const size = book.title.length > 34 || word > 11 ? 'long' : book.title.length > 16 || word > 9 ? 'mid' : 'short';
  return html`<span class="cover hue-${hueOf(book.author)}"><span class="label ${size}" aria-hidden="true"><b>${book.title}</b><i>${book.author}</i></span>
    ${book.cover && html`<img src="${book.cover.startsWith('https:') ? `${book.cover}?default=false` : book.cover}" alt="Εξώφυλλο: ${book.title}" ${eager ? '' : html`loading="lazy"`}>`}</span>`;
}

export const score = (value) => value != null && html`<span class="score">${icon('star', true)}${decimal(value)}<span class="sr"> στα 10</span></span>`;

export const bookCard = (b) => html`<li class="book-card"><a href="/vivlia/${b.id}">${cover(b)}
  <span class="t">${b.title}</span><span class="a">${b.author}</span>
  <span class="m">${score(b.average)}${b.publisher && html`<span class="pub">${b.publisher}${b.editionYear && html`, ${b.editionYear}`}</span>`}</span></a></li>`;
export const bookGrid = (books) => html`<ul class="grid">${books.map(bookCard)}</ul>`;

export const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
export const avatar = (p) => html`<span class="avatar hue-${p.hue}" aria-hidden="true">${initials(p.name)}${p.photo && html`<img src="${p.photo}" alt="" loading="lazy">`}</span>`;
export const demoTag = (p) => p.demo ? html`<span class="demo">δοκιμαστικό προφίλ</span>` : '';

/** Τα δέκα αστέρια που πατιούνται. */
export const starsInput = (rating, legend, id) => html`<fieldset class="stars"><legend>${legend}</legend><span class="row">${Array.from({ length: 10 }, (_, i) => html`<label title="${i + 1}"><input type="radio" name="rating" value="${i + 1}" ${rating === i + 1 ? html`checked` : ''}>${icon('star', true)}<span class="sr">${i + 1} στα 10</span></label>`)}</span><output ${id && html`id="${id}"`}>${rating ? `${rating}/10` : 'Πάτα ένα αστέρι'}</output></fieldset>`;

/** Πόσες φορές διαβάστηκε: πλην, αριθμός, συν. */
export const timesInput = (times = 1, heard = 0) => html`<div class="times"><label for="times">Πόσες φορές το ${heard ? 'άκουσα' : 'διάβασα'}</label><span><button type="button" data-step="-1" aria-label="Μία φορά λιγότερη">−</button><input id="times" name="times" type="number" inputmode="numeric" min="1" max="99" value="${times}"><button type="button" data-step="1" aria-label="Μία φορά περισσότερη">+</button></span></div>`;
/** Πώς έφτασε σε μας η ιστορία: με τα μάτια ή με τα αυτιά. */
export const howInput = (heard) => html`<fieldset class="how"><legend class="sr">Το διάβασα ή το άκουσα</legend>${[[0, 'book', 'Το διάβασα'], [1, 'ears', 'Το άκουσα']].map(([value, sign, name]) => html`<label><input type="radio" name="heard" value="${value}" ${heard === value ? html`checked` : ''}>${icon(sign)}${name}</label>`)}</fieldset>`;
export function stepTimes(event) {
  const step = event.target.closest('[data-step]');
  if (!step) return;
  const input = step.parentElement.querySelector('input');
  const next = Math.min(99, Math.max(1, (Number(input.value) || 1) + Number(step.dataset.step)));
  if (next === Number(input.value)) return;
  input.value = next;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Κριτική μόνο με αστέρια: δείχνουμε και τα δέκα, για να φαίνεται ο βαθμός χωρίς κείμενο. */
const starRow = (n) => n != null && html`<span class="star-row" role="img" aria-label="${n} στα 10">${Array.from({ length: 10 }, (_, i) => html`<span class="${i < n ? 'lit' : ''}">${icon('star', true)}</span>`)}<b>${n}</b></span>`;

export function reviewCard(r, { withBook = true, me } = {}) {
  const verb = r.status === 'want' ? 'θέλει να διαβάσει' : r.recommend ? 'προτείνει' : r.heard ? 'άκουσε' : 'διάβασε';
  return html`<li class="review">
    ${withBook && html`<a class="mini" href="/vivlia/${r.id}" tabindex="-1" aria-hidden="true">${cover(r)}</a>`}
    <div>
      <p class="who"><a class="person" href="/anagnostes/${r.username}">${avatar(r)}<b>${r.name}</b></a> ${withBook ? html`${verb} <a class="work" href="/vivlia/${r.id}">${r.title}</a>` : r.recommend ? html`<span class="rec">${icon('thumb')} Το προτείνει</span>` : ''}</p>
      <p class="meta">${r.review ? score(r.rating) : starRow(r.rating)}${r.heard > 0 && html`<span class="heard">${icon('ears')}Το άκουσε</span>`}<time>${ago(r.at)}</time>${demoTag(r)}</p>
      ${r.review && (r.spoiler ? html`<details class="spoiler"><summary>Αποκαλύπτει την πλοκή. Δείξε την κριτική</summary><p class="text">${r.review}</p></details>` : html`<p class="text">${r.review}</p>`)}
      ${(r.review || r.rating) && html`<button class="like" type="button" data-like="${r.markId}" aria-pressed="${r.liked ? 'true' : 'false'}" ${me && me.username === r.username ? html`disabled` : ''}>${icon('heart')}<span>${r.likes}</span><span class="sr"> άτομα ξεχώρισαν αυτή την κριτική</span></button>`}
    </div></li>`;
}

/**
 * Το χρονοδιάγραμμα: μία μπάρα με μια στάση για κάθε εποχή.
 * Το visited λέει πόσα βιβλία έχει διαβάσει κανείς από κάθε εποχή, και το χρώμα δυναμώνει όσο ανεβαίνει ο αριθμός.
 */
const strength = (n) => (n >= 4 ? 4 : n);
export function timeline({ visited = {}, link, current, label }) {
  return html`<div class="timeline-scroll"><ol class="timeline" aria-label="${label}">${ERAS.map((e) => {
    const n = visited[e.id] ?? 0;
    return html`<li class="${e.decade ? '' : 'wide'}"><a href="${link(e.id)}" class="seg s${strength(n)}" title="${e.name}" ${e.id === current ? html`aria-current="true"` : ''}
      aria-label="${e.name}: ${n ? `${n} ${n === 1 ? 'διαβασμένο βιβλίο' : 'διαβασμένα βιβλία'}` : 'κανένα διαβασμένο ακόμα'}"><span class="fill">${n > 0 && n}</span><span class="tick">${e.short}</span></a></li>`;
  })}</ol></div>`;
}
/** Το ράφι της αρχικής: κάθε εποχή είναι μια ράχη που χρωματίζεται όταν διαβάσεις βιβλίο της. Χωρίς visited φαίνονται όλες χρωματιστές. */
export const HEIGHTS = [88, 74, 95, 81, 100, 70, 86, 93, 77, 98, 83, 72, 91, 80, 96, 75, 89, 82, 94];
export function eraShelf({ visited, link, current, label }) {
  return html`<div class="timeline-scroll"><ol class="spines" aria-label="${label}">${ERAS.map((e, i) => {
    const n = visited ? visited[e.id] ?? 0 : 0;
    return html`<li style="--tall:${HEIGHTS[i]}%"><a href="${link(e.id)}" class="seg spine hue-${(i * 5 + 2) % HUES} ${visited && !n ? 'blank' : ''}" title="${e.name}" ${e.id === current ? html`aria-current="true"` : ''}
      aria-label="${e.name}${visited ? `: ${n ? `${n} ${n === 1 ? 'διαβασμένο βιβλίο' : 'διαβασμένα βιβλία'}` : 'κανένα διαβασμένο ακόμα'}` : ''}"><span>${e.short}</span>${n > 0 && html`<b>${n}</b>`}</a></li>`;
  })}</ol></div>`;
}
const STEMS = html`<path d="M60 190C58 140 50 90 34 40M60 190C62 130 66 80 62 14M60 190C64 140 80 90 98 46" fill="none" stroke="currentColor" stroke-width="2"/>${[
  [34, 40, -20], [38, 54, 40], [30, 60, -65], [45, 78, 45], [38, 88, -60], [50, 108, 45], [62, 14, 0], [68, 34, 40], [57, 40, -40], [69, 60, 42], [58, 68, -42], [68, 90, 42], [57, 98, -42], [98, 46, 25], [84, 56, -35], [94, 70, 60], [76, 82, -30], [84, 98, 60]]
  .map(([x, y, a]) => html`<ellipse cx="${x}" cy="${y}" rx="4.6" ry="11" fill="currentColor" transform="rotate(${a} ${x} ${y})"/>`)}`;
export const sprig = html`<svg viewBox="0 0 120 190" aria-hidden="true">${STEMS}</svg>`;
export const vase = html`<svg class="vase" viewBox="0 0 120 280" aria-hidden="true"><g color="#9a6a2c">${STEMS}</g><path d="M50 172h20c-1 16 2 22 12 34 13 16 13 46-2 74H40c-15-28-15-58-2-74 10-12 13-18 12-34z" fill="#b5573a"/><path d="M50 172h8c-1 20-3 26-12 38-11 15-12 42-2 70h-4c-15-28-15-58-2-74 10-12 13-18 12-34z" fill="#fff" opacity=".16"/><path d="M31 226c18 6 40 6 58 0" fill="none" stroke="#f3dcb8" stroke-width="2.5"/></svg>`;
/** Μικρή εκδοχή χωρίς κουμπιά, για τις κάρτες αναγνωστών. */
export const miniTimeline = (visited) => html`<span class="mini-timeline" role="img" aria-label="Έχει ταξιδέψει σε ${Object.keys(visited).length} από τις ${ERAS.length} εποχές">${ERAS.map((e) => html`<i class="s${strength(visited[e.id] ?? 0)}"></i>`)}</span>`;
/** Σε κινητό η μπάρα κυλά: τη φέρνουμε στη στάση που ενδιαφέρει. */
export function centerTimeline(box) {
  box.querySelectorAll('.timeline-scroll').forEach((el) => {
    const target = el.querySelector('[aria-current]') ?? [...el.querySelectorAll('.seg:not(.s0)')].at(-1) ?? el.querySelectorAll('.seg')[7];
    el.scrollLeft = target.offsetLeft - (el.clientWidth - target.offsetWidth) / 2;
  });
}

export const empty = (title, body, action) => html`<div class="empty"><h2>${title}</h2><p>${body}</p>${action}</div>`;
export const loading = html`<div class="loading" role="status"><span class="sr">Φορτώνει</span></div>`;

export const eraOptions = (selected) => ERAS.map((e) => html`<option value="${e.id}" ${e.id === selected ? html`selected` : ''}>${e.name}</option>`);

/** Οι δύο τρόποι να μοιραστεί κάποιος το διαβατήριό του, ή το κοινό μιας παρέας. */
export const shareLinks = (parea) => { const to = `/anaskopisi${parea ? `?parea=${parea}` : ''}`; return html`<a class="btn" href="${to}">${icon('image')}Story για Instagram</a><a class="btn" href="${to}#video">${icon('film')}Βίντεο για TikTok</a>`; };
export const shareStrip = (title, parea) => html`<section class="share-strip"><div><h2>${title}</h2><p>Βγαίνει έτοιμο, στο μέγεθος του κινητού.</p></div><p class="actions">${shareLinks(parea)}</p></section>`;
