// Η είσοδος σε μια εποχή: η σελίδα που βλέπουμε γυρίζει σαν σελίδα βιβλίου, από πίσω είναι η εποχή και τα χρόνια περνούν ώσπου να φτάσουμε.
// Κρατά λίγο πάνω από ένα δευτερόλεπτο, κόβεται με ένα πάτημα και δεν παίζει σε όποιον έχει ζητήσει λιγότερη κίνηση.
import { html } from './lib.js';
import { ERA_BY_ID } from './eras.js';
import { scene, motif, eraGround } from './scenes.js';

const YEAR = { ancient: -450, middle: 1100, 1500: 1500, 1800: 1800, 1850: 1850, future: 2150 };
const yearOf = (id) => YEAR[id] ?? Number(id);
const written = (year) => (year < 0 ? `${-year} π.Χ.` : String(year));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const FULL = 'inset(0px 0px 0px 0px round 0px)';
const soft = 'cubic-bezier(.5, 0, .2, 1)';

/** Η εποχή όπου οδηγεί ένας σύνδεσμος, αν οδηγεί σε εποχή. */
export function eraOfLink(href) {
  const url = new URL(href, location.origin);
  const id = url.pathname === '/taxidi' ? url.searchParams.get('epoxi') : url.pathname === '/vivlia' ? url.searchParams.get('era') : null;
  return ERA_BY_ID[id] ?? null;
}

/** Η σελίδα όπως ήταν όταν πατήθηκε ο σύνδεσμος, για να μη φανεί η επόμενη πριν γυρίσει η σελίδα. */
export function snapshot(view) {
  const { left, top, width } = view.getBoundingClientRect();
  const from = Math.max(0, document.getElementById('top').getBoundingClientRect().bottom); // κάτω από το μενού, πάνω από τις καρτέλες του κινητού
  const tabs = document.getElementById('tabs').offsetHeight;
  const copy = document.createElement('div');
  copy.className = 'before'; copy.inert = true;
  copy.style.cssText = `top:${from}px;bottom:${tabs}px`;
  copy.innerHTML = `<div style="position:absolute;left:${left}px;top:${top - from}px;width:${width}px">${view.innerHTML.replaceAll('look-page', 'look-before')}</div>`;
  const shade = document.createElement('div'); shade.className = 'shade'; copy.append(shade);
  const sides = [...view.querySelectorAll('.timeline-scroll')].map((el) => el.scrollLeft);
  return { copy, shade, clip: `inset(${from}px 0px ${tabs}px 0px round 0px)`, settle: () => copy.querySelectorAll('.timeline-scroll').forEach((el, i) => { el.scrollLeft = sides[i]; }) };
}

let stop = () => {};
/** Αν ο αναγνώστης πατήσει «πίσω» στη μέση, το εφέ φεύγει αμέσως. */
export const leaveEra = () => stop();
/**
 * Παίζει το εφέ πάνω από τη σελίδα που στο μεταξύ φορτώνει. ready: πότε η σελίδα είναι έτοιμη.
 * Όταν είμαστε ήδη μέσα σε μια εποχή (here), γυρίζουν μόνο τα χρόνια.
 */
export async function enterEra(era, { here, ready, before }) {
  stop();
  if (still.matches || !Element.prototype.animate) return;
  const el = document.createElement('div');
  el.className = 'portal';
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--ground', eraGround(era));
  el.innerHTML = html`<div class="inside">${scene(era, 'portal')}<div class="passing"></div><div class="plate">${motif(era)}<b></b></div></div>`;
  el[here ? 'prepend' : 'append'](before.copy);
  document.body.append(el);
  before.settle();

  let over = false; let frame = 0; let skip;
  const skipped = new Promise((done) => { skip = done; });
  const end = () => { if (over) return; over = true; cancelAnimationFrame(frame); removeEventListener('keydown', skip); el.remove(); };
  stop = end;
  el.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
  const $ = (s) => el.querySelector(s);
  const play = (target, frames, options) => target.animate(frames, { fill: 'both', easing: soft, ...options });
  const inside = $('.inside'); const plate = $('.plate'); const year = $('.plate b');

  const start = here ? yearOf(here.id) : new Date().getFullYear(); const goal = yearOf(era.id);
  const roll = (length) => new Promise((done) => {
    const began = performance.now();
    const tick = (now) => {
      if (over) return;
      const t = Math.min(1, Math.max(0, now - began) / length); const eased = 1 - (1 - t) ** 3;
      year.textContent = t < 1 ? written(Math.round(start + (goal - start) * eased)) : era.short;
      if (t < 1) frame = requestAnimationFrame(tick); else { plate.classList.add('there'); done(); }
    };
    frame = requestAnimationFrame(tick);
  });
  // Τα χρόνια που προσπερνάμε έρχονται από το βάθος και φεύγουν δίπλα μας.
  const rush = (count, length) => {
    for (let i = 0; i < count; i += 1) {
      const mark = document.createElement('span');
      mark.textContent = written(Math.round(start + ((goal - start) * (i + 0.5)) / count));
      $('.passing').append(mark);
      const angle = i * 2.4 + 0.6; const x = Math.cos(angle) * 46; const y = Math.sin(angle) * 40;
      play(mark, [{ opacity: 0, transform: `translate(-50%, -50%) translate(${x * 0.25}vw, ${y * 0.25}vh) scale(.25)` }, { opacity: 0.85, offset: 0.45 }, { opacity: 0, transform: `translate(-50%, -50%) translate(${x * 1.25}vw, ${y * 1.25}vh) scale(2.6)` }],
        { duration: length * 0.5, delay: (i * length * 0.5) / count, easing: 'cubic-bezier(.6, 0, .9, .6)' });
    }
  };

  const story = async () => {
    if (here) {
      play(inside, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      rush(4, 700);
      await roll(700);
      return;
    }
    // Η σελίδα γυρίζει γύρω από την αριστερή της άκρη, και σκουραίνει λίγο όσο σηκώνεται.
    play(before.copy, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-96deg)' }], { duration: 760, easing: 'cubic-bezier(.2, .5, .6, 1)' });
    play(before.shade, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-in' });
    play(inside, [{ clipPath: before.clip }, { clipPath: FULL }], { duration: 420, delay: 420 });
    play(plate, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120 });
    year.textContent = written(start);
    await wait(170);
    if (over) return;
    rush(5, 760);
    await roll(760);
    await wait(90);
  };
  await Promise.race([Promise.all([story(), ready]), skipped]);
  await ready;
  if (over) return;
  before.copy.remove();
  // Στο τέλος η εικόνα μαζεύεται και γίνεται η κεφαλίδα της σελίδας.
  const head = document.querySelector('.era-head')?.getBoundingClientRect();
  year.textContent = era.short;
  el.classList.add('leaving');
  play(plate, [{ opacity: 0 }], { duration: 90 });
  play(inside, head?.height ? [{ opacity: 1, clipPath: FULL }, { opacity: 1, offset: 0.8 }, { opacity: 0, clipPath: `inset(${Math.max(0, head.top)}px ${Math.max(0, innerWidth - head.right)}px ${Math.max(0, innerHeight - head.bottom)}px ${Math.max(0, head.left)}px round 4px)` }] : [{ opacity: 1, clipPath: FULL }, { opacity: 0, clipPath: FULL }], { duration: head?.height ? 340 : 200 });
  await wait(head?.height ? 340 : 200);
  end();
}
