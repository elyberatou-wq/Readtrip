// Η ανασκόπηση: όσα διάβασε κάποιος, ή μια παρέα, σε εικόνες για story και σε ένα σύντομο βίντεο.
import { html, api, toast, count, query } from './lib.js';
import { ERAS, ERA_BY_ID } from './eras.js';
import { APP_NAME } from './config.js';
import { empty } from './parts.js';
import { button } from './forms.js';
import { cards, film, fontsReady, pictures, W, H } from './postcard.js';
import { MUSIC, canMakeVideo, makeVideo, musicFile } from './video.js';
import { state } from './app.js';

const MONTHS = ['Τον Ιανουάριο', 'Τον Φεβρουάριο', 'Τον Μάρτιο', 'Τον Απρίλιο', 'Τον Μάιο', 'Τον Ιούνιο', 'Τον Ιούλιο', 'Τον Αύγουστο', 'Τον Σεπτέμβριο', 'Τον Οκτώβριο', 'Τον Νοέμβριο', 'Τον Δεκέμβριο'];

/** Οι περίοδοι που έχουν έστω ένα βιβλίο. Τον Γενάρη και τον Φλεβάρη προτείνεται πρώτη η χρονιά που μόλις τελείωσε. */
export function periodsOf(read, now = new Date()) {
  const year = now.getFullYear(); const month = now.getMonth();
  const inYear = (y) => (at) => new Date(at).getFullYear() === y;
  const years = [...new Set(read.map((m) => new Date(m.readAt).getFullYear()))].sort((a, b) => b - a);
  const list = years.map((y) => ({ id: String(y), tab: String(y), title: `Το ${y}`, has: inYear(y) }));
  const thisMonth = (at) => inYear(year)(at) && new Date(at).getMonth() === month;
  if (read.some((m) => thisMonth(m.readAt))) list.push({ id: 'minas', tab: 'Αυτόν τον μήνα', title: MONTHS[month], has: thisMonth });
  if (read.length) list.push({ id: 'ola', tab: 'Από την αρχή', title: 'Μέχρι σήμερα', has: () => true });
  const wanted = String(month < 2 ? year - 1 : year);
  return { list, first: list.find((p) => p.id === wanted) ?? list[0] };
}

/** Μετρά μόνο όσα μπήκαν στο διαβατήριο μέσα στην περίοδο. */
export function sumUp(marks, period, { name, members }) {
  const books = marks.map((m) => {
    if (!m.who) return m;
    // Στην παρέα μετράει ποιος το διάβασε μέσα στην περίοδο, και ο βαθμός είναι ο μέσος όρος τους.
    const who = m.who.filter((w) => period.has(w.readAt));
    const rated = who.filter((w) => w.rating);
    return { ...m, who, readAt: who.length ? Math.min(...who.map((w) => w.readAt)) : 0, rating: rated.length ? rated.reduce((s, w) => s + w.rating, 0) / rated.length : null };
  }).filter((m) => (m.who ? m.who.length : period.has(m.readAt))).sort((a, b) => a.readAt - b.readAt);
  const perEra = new Map();
  for (const b of books) if (b.era) perEra.set(b.era, (perEra.get(b.era) ?? 0) + 1);
  const eras = ERAS.filter((e) => perEra.has(e.id));
  const [[topId, topN] = [], [, nextN] = []] = [...perEra].sort((a, b) => b[1] - a[1]);
  const best = books.filter((b) => b.rating).reduce((a, b) => (!a || b.rating >= a.rating ? b : a), null);
  return {
    period: period.title, name, books, eras, best, heard: books.filter((b) => b.heard).length,
    top: topN >= 2 && topN !== nextN ? { era: ERA_BY_ID[topId], n: topN } : null, // σε ισοπαλία δεν υπάρχει «πιο πολύ»
    members: members?.map((m) => ({ id: `member ${m.userId}`, cover: m.photo, name: m.name, hue: m.hue, n: books.filter((b) => b.who.some((w) => w.userId === m.userId)).length })).sort((a, b) => b.n - a.n),
  };
}

const save = (blob, name) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
};
const canShare = (file) => Boolean(navigator.canShare?.({ files: [file] }));
/** Το μενού κοινοποίησης του κινητού, όπου φαίνονται το Instagram και το TikTok. */
async function share(file) {
  try { await navigator.share({ files: [file] }); } catch (error) { if (error.name !== 'AbortError') toast('Δεν άνοιξε το μενού κοινοποίησης. Κατέβασέ το και ανέβασέ το από εκεί.'); }
}

export async function recap({ query: params }) {
  const parea = params.get('parea');
  if (!state.me) return { redirect: `/syndesi?${query({ meta: '/anaskopisi' })}` };
  const d = parea ? await api('GET', `/circles/${encodeURIComponent(parea)}`) : await api('GET', `/readers/${encodeURIComponent(state.me.username)}`);
  const marks = d.marks.filter((m) => m.status === 'read');
  // Για τις περιόδους της παρέας μετρά κάθε ανάγνωση κάθε μέλους.
  const { list, first } = periodsOf(parea ? marks.flatMap((m) => m.who) : marks);
  const title = parea ? `Ανασκόπηση: ${d.circle.name}` : 'Η ανασκόπησή μου';
  if (!first) return { title, body: html`<h1>${title}</h1>${empty('Δεν υπάρχει ακόμα κάτι να δείξουμε', 'Με το πρώτο βιβλίο που θα σημειώσεις ότι διάβασες, θα φτιαχτούν εδώ οι πρώτες εικόνες.', html`<a class="btn" href="/vivlia">Βρες ένα βιβλίο</a>`)}` };
  const period = list.find((p) => p.id === params.get('xronos')) ?? first;
  const story = { ...sumUp(marks, period, { name: parea ? d.circle.name : d.reader.name, members: parea && d.members }), pics: new Map() };
  const all = cards(story); const movie = film(story);
  const canvas = (id, alt) => html`<canvas id="${id}" width="${W}" height="${H}" role="img" aria-label="${alt}"></canvas>`;
  const actions = (id) => html`<p class="actions"><button class="btn small" type="button" data-share="${id}" hidden>Μοιράσου</button><button class="btn ghost small" type="button" data-save="${id}">Κατέβασε</button></p>`;
  return {
    title,
    body: html`<div class="section-head"><h1>${title}</h1>${parea && html`<a href="/parees/${d.circle.id}">Πίσω στην παρέα</a>`}</div>
      <nav class="switch" aria-label="Περίοδος">${list.map((p) => html`<a href="/anaskopisi?${query({ parea, xronos: p.id })}" ${p === period ? html`aria-current="page"` : ''}>${p.tab}</a>`)}</nav>
      <p class="lead">${count(story.books.length, 'βιβλίο', 'βιβλία')}${story.eras.length > 0 && `, ${count(story.eras.length, 'εποχή', 'εποχές')}`}. Κάθε εικόνα έχει το μέγεθος ενός story.</p>
      <ul class="cards">${all.map((x) => html`<li>${canvas(x.id, x.alt)}${actions(x.id)}</li>`)}</ul>
      <section class="film" id="video"><div class="screen">${canvas('film', 'Προεπισκόπηση του βίντεο')}<video id="ready" controls playsinline loop hidden></video></div>
        <div><h2>${parea ? 'Το ταξίδι μας σε βίντεο' : 'Το ταξίδι μου σε βίντεο'}</h2><p>Τα βιβλία ένα ένα, οι σφραγίδες και το ράφι που γεμίζει, σε ${movie.length} δευτερόλεπτα. Έτοιμο για TikTok και Instagram.</p>
          ${canMakeVideo() ? html`<fieldset class="music"><legend>Μουσική</legend>${MUSIC.map((m, i) => html`<label><input type="radio" name="music" value="${m.id}" ${i === 0 ? html`checked` : ''}><span><b>${m.name}</b><span class="muted">${m.about}</span></span><button class="btn ghost small" type="button" data-hear="${m.id}" aria-label="Άκουσε: ${m.name}">Άκουσε</button></label>`)}
              <label><input type="radio" name="music" value=""><span><b>Χωρίς μουσική</b><span class="muted">για να βάλεις τραγούδι από το TikTok</span></span></label></fieldset>
            <p class="actions"><button class="btn" type="button" id="shoot">Φτιάξε το βίντεο</button><button class="btn" type="button" id="film-share" hidden>Μοιράσου</button><button class="btn ghost" type="button" id="film-save" hidden>Κατέβασε</button></p>
            <progress id="done" max="1" value="0" aria-label="Πρόοδος του βίντεο" hidden></progress>
            <p class="muted tiny">Φτιάχνεται στη συσκευή σου. Μείνε σε αυτή τη σελίδα ώσπου να τελειώσει.</p>`
            : html`<p class="muted">Αυτός ο browser είναι πολύ παλιός για βίντεο. Οι εικόνες δουλεύουν κανονικά.</p>`}</div></section>
      <p class="muted tiny">Κάθε βιβλίο μετράει στην ημερομηνία που μπήκε η σφραγίδα του. Τίποτα δεν δημοσιεύεται μόνο του: εσύ διαλέγεις τι θα μοιραστείς.</p>`,
    mount(box) {
      const $ = (id) => box.querySelector(`#${id}`);
      const fileName = (id, ext) => `${APP_NAME.toLowerCase()}-${period.id}-${id}.${ext}`;
      const stop = new AbortController();
      let shooting = false; let clip = null;
      // Αν η προεπισκόπηση δεν ανοίξει με την πρώτη, ξαναδοκιμάζει. Αν δεν γίνεται, μένει η εικόνα: το αρχείο κατεβαίνει κανονικά.
      let tries = 0;
      $('ready')?.addEventListener('error', () => {
        if (!clip || stop.signal.aborted) return;
        tries += 1;
        if (tries <= 3) setTimeout(() => { if (!stop.signal.aborted) $('ready').load(); }, 300 * tries); else { $('ready').hidden = true; $('film').hidden = false; }
      });
      const paint = () => {
        for (const x of all) x.draw($(x.id).getContext('2d'));
        if (!shooting && !clip) movie.draw($('film').getContext('2d'), 1.8);
      };
      const files = new Map(); // έτοιμα από πριν: ο browser ανοίγει την κοινοποίηση μόνο αμέσως μετά το πάτημα
      const prepare = () => Promise.all(all.map((x) => new Promise((done) => {
        $(x.id).toBlob((blob) => {
          if (blob) { files.set(x.id, new File([blob], fileName(x.id, 'png'), { type: 'image/png' })); box.querySelector(`[data-share="${x.id}"]`).hidden = !canShare(files.get(x.id)); }
          done();
        }, 'image/png');
      })));
      const start = fontsReady().then(async () => {
        paint();
        story.pics = await pictures([...story.books, ...(story.members ?? [])]);
        if (stop.signal.aborted) return;
        paint();
        await prepare();
      }).catch((error) => { console.error(error); toast('Κάποια εικόνα δεν ζωγραφίστηκε. Κάνε ανανέωση και δοκίμασε ξανά.'); });

      button(box, '[data-share]', (el) => share(files.get(el.dataset.share)));
      button(box, '[data-save]', async (el) => { await start; const file = files.get(el.dataset.save); if (file) save(file, file.name); });
      const player = new Audio(); let hearing = null;
      const hush = () => { player.pause(); if (hearing) hearing.textContent = 'Άκουσε'; hearing = null; };
      player.addEventListener('ended', hush);
      button(box, '[data-hear]', async (el) => {
        const again = hearing === el;
        hush();
        if (again) return;
        el.closest('label').querySelector('input').checked = true;
        hearing = el; el.textContent = 'Σταμάτα';
        player.src = musicFile(el.dataset.hear, 10);
        try { await player.play(); } catch (error) { if (error.name !== 'AbortError') { hush(); toast('Η μουσική δεν έπαιξε. Δοκίμασε ξανά.'); } }
      });
      button(box, '#shoot', async (el) => {
        hush();
        const music = box.querySelector('[name=music]:checked').value;
        el.disabled = true; el.textContent = 'Φτιάχνεται…'; shooting = true;
        const bar = $('done'); bar.hidden = false;
        const video = $('ready'); video.hidden = true; $('film').hidden = false;
        await start;
        try {
          const blob = await makeVideo($('film'), movie, { music: music && musicFile(music, movie.length), signal: stop.signal, progress: (p) => { bar.value = p; } });
          if (clip) URL.revokeObjectURL(video.src);
          clip = new File([blob], fileName('video', 'mp4'), { type: blob.type });
          tries = 0;
          video.src = URL.createObjectURL(clip); video.hidden = false; $('film').hidden = true;
          $('film-share').hidden = !canShare(clip); $('film-save').hidden = false;
          el.classList.add('ghost'); el.textContent = 'Φτιάξ᾿ το ξανά';
          toast('Το βίντεο είναι έτοιμο.');
        } catch (error) {
          if (stop.signal.aborted) return;
          console.error(error); el.textContent = 'Δοκίμασε ξανά'; toast('Το βίντεο δεν ολοκληρώθηκε. Δοκίμασε ξανά.');
        }
        shooting = false; bar.hidden = true; el.disabled = false;
      });
      button(box, '#film-share', () => share(clip));
      button(box, '#film-save', () => save(clip, clip.name));
      if (location.hash === '#video') $('video').scrollIntoView();
      return { leave: () => { hush(); stop.abort(); if (clip) URL.revokeObjectURL($('ready').src); } };
    },
  };
}
