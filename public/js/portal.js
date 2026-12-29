// Η είσοδος σε μια εποχή: ένα βιβλίο ανοίγει, μπαίνουμε μέσα στη σελίδα του και τα χρόνια γυρίζουν ώσπου να φτάσουμε.
// Κρατά λίγο πάνω από ένα δευτερόλεπτο, κόβεται με ένα πάτημα και δεν παίζει σε όποιον έχει ζητήσει λιγότερη κίνηση.
import { html } from './lib.js';
import { ERA_BY_ID } from './eras.js';
import { scene, motif, eraGround } from './scenes.js';

const YEAR = { ancient: -450, middle: 1100, 1500: 1500, 1800: 1800, 1850: 1850, future: 2150 };
const yearOf = (id) => YEAR[id] ?? Number(id);
const written = (year) => (year < 0 ? `${-year} π.Χ.` : String(year));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const soft = 'cubic-bezier(.5, 0, .2, 1)';

/** Η εποχή όπου οδηγεί ένας σύνδεσμος, αν οδηγεί σε εποχή. */
export function eraOfLink(href) {
  const url = new URL(href, location.origin);
  const id = url.pathname === '/taxidi' ? url.searchParams.get('epoxi') : url.pathname === '/vivlia' ? url.searchParams.get('era') : null;
  return ERA_BY_ID[id] ?? null;
}

/** Η σελίδα όπως ήταν όταν πατήθηκε ο σύνδεσμος, για να μη φανεί η επόμενη πριν ανοίξει το βιβλίο. */
export function snapshot(view) {
  const { left, top, width } = view.getBoundingClientRect();
  const from = Math.max(0, document.getElementById('top').getBoundingClientRect().bottom); // κάτω από το μενού, πάνω από τις καρτέλες του κινητού
  const tabs = document.getElementById('tabs').offsetHeight;
  const copy = document.createElement('div');
  copy.className = 'before'; copy.inert = true;
  copy.style.cssText = `top:${from}px;bottom:${tabs}px`;
  copy.innerHTML = `<div style="position:absolute;left:${left}px;top:${top - from}px;width:${width}px">${view.innerHTML.replaceAll('look-page', 'look-before')}</div>`;
  const sides = [...view.querySelectorAll('.timeline-scroll')].map((el) => el.scrollLeft);
  return { copy, settle: () => copy.querySelectorAll('.timeline-scroll').forEach((el, i) => { el.scrollLeft = sides[i]; }) };
}

let stop = () => {};
/** Αν ο αναγνώστης πατήσει «πίσω» στη μέση, το εφέ φεύγει αμέσως. */
export const leaveEra = () => stop();
/**
 * Παίζει το εφέ πάνω από τη σελίδα που στο μεταξύ φορτώνει. from: το σημείο που πατήθηκε, ready: πότε η σελίδα είναι έτοιμη.
 * Όταν είμαστε ήδη μέσα σε μια εποχή (here), γυρίζουν μόνο τα χρόνια.
 */
export async function enterEra(era, { from, here, ready, before }) {
  stop();
  if (still.matches || !Element.prototype.animate) return;
  const el = document.createElement('div');
  el.className = 'portal';
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--ground', eraGround(era));
  el.innerHTML = html`<div class="veil"></div>
    ${!here && html`<div class="tome"><div class="leafs"><i class="board back"></i><i class="folio-leaf last"></i><i class="folio-leaf"></i><i class="folio-leaf"></i><i class="folio-leaf"></i><i class="board front"></i></div></div>`}
    <div class="inside">${scene(era, 'portal')}<div class="passing"></div><div class="plate">${motif(era)}<b></b></div></div>`;
  el.prepend(before.copy);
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
      play(inside, [{ opacity: 0 }, { opacity: 1 }], { duration: 110 });
      rush(5, 480);
      await roll(480);
      await wait(110);
      return;
    }
    const tome = $('.tome'); const box = tome.getBoundingClientRect();
    const dx = (from ? from.x : innerWidth / 2) - innerWidth / 2; const dy = (from ? from.y : innerHeight / 2) - innerHeight / 2;
    play($('.veil'), [{ opacity: 0 }, { opacity: 1 }], { duration: 110, easing: 'ease-out' });
    // Κλειστό, το βιβλίο κάθεται στη μέση. Καθώς ανοίγει, πάει δεξιά για να χωρέσουν οι σελίδες.
    play(tome, [{ opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(-8deg)` }, { opacity: 1, offset: 0.2 }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2, .7, .3, 1)' });
    play($('.leafs'), [{ transform: 'translateX(0) rotateX(14deg)' }, { transform: 'translateX(50%) rotateX(6deg)' }], { duration: 300, delay: 70 });
    [...el.querySelectorAll('.board.front, .folio-leaf:not(.last)')].reverse().forEach((leaf, i) => play(leaf, [{ transform: 'rotateY(0)' }, { transform: `rotateY(${-178 + i}deg)` }], { duration: 270, delay: 70 + i * 38 }));
    // Η δεξιά σελίδα είναι παράθυρο προς την εποχή, και το παράθυρο μεγαλώνει ώσπου να γεμίσει την οθόνη.
    const page = { left: box.left + box.width * 0.5 + box.width * 0.07, top: box.top + box.height * 0.06, width: box.width * 0.86, height: box.height * 0.88 };
    const hole = `inset(${page.top}px ${innerWidth - page.left - page.width}px ${innerHeight - page.top - page.height}px ${page.left}px round 3px)`;
    play(inside, [{ opacity: 0, clipPath: hole }, { opacity: 1, clipPath: hole, offset: 0.2, easing: 'cubic-bezier(.7, 0, .3, 1)' }, { opacity: 1, clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 400, delay: 300, easing: 'linear' });
    play(tome, [{ opacity: 1, transform: 'none' }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: `translate(${-box.width * 1.4}px, 0) scale(3.6)` }], { duration: 320, delay: 380, easing: 'cubic-bezier(.7, 0, .3, 1)', fill: 'forwards' });
    play(plate, [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: 460 });
    await wait(430);
    if (over) return;
    rush(7, 500);
    await roll(500);
    await wait(120);
  };
  await Promise.race([Promise.all([story(), ready]), skipped]);
  await ready;
  if (over) return;
  before.copy.remove();
  // Στο τέλος η εικόνα μαζεύεται και γίνεται η κεφαλίδα της σελίδας.
  const head = document.querySelector('.era-head')?.getBoundingClientRect();
  year.textContent = era.short;
  el.classList.add('leaving');
  play($('.veil'), [{ opacity: 0 }], { duration: 1 });
  $('.tome')?.remove();
  play(plate, [{ opacity: 0 }], { duration: 90 });
  play(inside, head?.height ? [{ opacity: 1, clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { opacity: 1, offset: 0.8 }, { opacity: 0, clipPath: `inset(${Math.max(0, head.top)}px ${Math.max(0, innerWidth - head.right)}px ${Math.max(0, innerHeight - head.bottom)}px ${Math.max(0, head.left)}px round 4px)` }] : [{ opacity: 1, clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { opacity: 0, clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: head?.height ? 260 : 180 });
  await wait(head?.height ? 260 : 180);
  end();
}
