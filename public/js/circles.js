// Παρέες: κοινό διαβατήριο, κοινός επόμενος σταθμός και ιδιωτική κουβέντα, μόνο για όσους έχουν πρόσκληση.
import { html, api, toast, count, query } from './lib.js';
import { icon, avatar, cover, bookGrid, demoTag, timeline, miniTimeline, centerTimeline, shareLinks, shareStrip } from './parts.js';
import { ERAS, ERA_BY_ID } from './eras.js';
import { passport, mountPassport } from './passport.js';
import { button, onSubmit } from './forms.js';
import { chatBox, mountChat } from './chat.js';
import { state, go, show, askLogin } from './app.js';

const faces = (members) => html`<span class="faces" aria-hidden="true">${members.slice(0, 5).map(avatar)}</span>`;
const erasOf = (visited) => `${Object.keys(visited).length} από τις ${ERAS.length} εποχές`;
export const arrivedNote = (list) => `Φτάσατε όλοι στον σταθμό! ${list.map((c) => c.name).join(', ')}`;

export async function circles() {
  const { circles: list } = state.me ? await api('GET', '/circles') : { circles: [] };
  return {
    title: 'Παρέες',
    body: html`<h1>Κοινό διαβατήριο με φίλους</h1><p class="lead">Φτιάξε παρέα με φίλους ή με τη λέσχη ανάγνωσής σου. Ό,τι διαβάζει ο καθένας σφραγίζει το κοινό σας διαβατήριο. Το μοιράζεστε σε story ή βίντεο, και μιλάτε στο δικό σας chat room.</p>
      ${list.length > 0 && html`<ul class="circles">${list.map((c) => html`<li><a href="/parees/${c.id}"><b>${c.name}</b>${faces(c.members)}<span class="muted">${count(c.members.length, 'μέλος', 'μέλη')}, ${erasOf(c.visited)}</span>${miniTimeline(c.visited)}${c.stop && html`<span>Επόμενος σταθμός: ${c.stop}</span>`}</a></li>`)}</ul>`}
      ${state.me ? html`<div class="two-forms"><form class="stack" id="make"><h2>Φτιάξε παρέα</h2><label>Όνομα παρέας<input name="name" required maxlength="50" placeholder="π.χ. Η λέσχη της Κυριακής"></label><p class="form-error" role="alert"></p><button class="btn" type="submit">Φτιάξε παρέα</button></form>
        <form class="stack" id="enter"><h2>Έχεις πρόσκληση;</h2><label>Κωδικός πρόσκλησης<input name="code" required maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="8 γράμματα και αριθμοί"></label><p class="form-error" role="alert"></p><button class="btn ghost" type="submit">Μπες στην παρέα</button></form></div>`
        : html`<aside class="missing"><p>Χρειάζεσαι λογαριασμό για να φτιάξεις παρέα ή να μπεις σε μία.</p><a class="btn" href="/syndesi?${query({ meta: '/parees' })}">Σύνδεση</a></aside>`}`,
    mount(box) {
      onSubmit(box.querySelector('#make'), async (body) => { const { id } = await api('POST', '/circles', body); toast('Η παρέα φτιάχτηκε. Στείλε την πρόσκληση.'); go(`/parees/${id}`); });
      onSubmit(box.querySelector('#enter'), async ({ code }) => { const { id } = await api('PUT', `/invites/${encodeURIComponent(code.trim())}`); toast('Καλώς ήρθες στην παρέα!'); go(`/parees/${id}`); });
    },
  };
}

export async function invite({ params }) {
  const path = `/invites/${encodeURIComponent(params.code)}`;
  const d = await api('GET', path);
  if (d.joined) return { redirect: `/parees/${d.id}` };
  return {
    title: `Πρόσκληση: ${d.name}`, className: 'narrow',
    body: html`<section class="invitation"><p>Σε καλούν σε ένα κοινό ταξίδι</p><h1>${d.name}</h1>${faces(d.members)}<p class="muted">${d.members.map((m) => m.name).join(', ')}</p>
      <p>Τα βιβλία που έχεις διαβάσει θα φαίνονται και στο κοινό διαβατήριο.</p><button class="btn" type="button" id="accept">Μπες στην παρέα</button></section>`,
    mount(box) {
      button(box, '#accept', async (el) => {
        if (askLogin()) return;
        el.disabled = true;
        try { const { id } = await api('PUT', path); toast('Καλώς ήρθες στην παρέα!'); go(`/parees/${id}`, true); } catch (error) { toast(error.message); el.disabled = false; }
      });
    },
  };
}

export async function circle({ params }) {
  const d = await api('GET', `/circles/${params.id}`);
  const c = d.circle;
  const link = `${location.origin}/prosklisi/${c.code}`;
  const about = d.stop ? [d.stop, ...d.marks.filter((m) => m.id !== d.stop.id)] : d.marks;
  return {
    title: c.name, className: 'circle',
    body: html`<header class="circle-head"><div><p class="muted"><a href="/parees">Παρέες</a></p><h1>${c.name}</h1><p class="with">${faces(d.members)}<span>${d.members.map((m) => m.name).join(', ')}</span></p></div>
        <p class="actions">${d.marks.length > 0 && shareLinks(c.id)}<button class="btn ghost" type="button" id="invite" aria-expanded="false">Κάλεσε κάποιον</button></p></header>
      <section class="missing" id="invitation" hidden><label class="grow">Στείλε αυτόν τον σύνδεσμο<input readonly value="${link}"></label><button class="btn" type="button" id="copy">Αντιγραφή</button><p class="muted">Ή δώσε τον κωδικό <b class="code">${c.code}</b>. Όποιος τον έχει μπορεί να μπει.</p></section>
      <section><h2>${Object.keys(d.visited).length ? `Έχετε ταξιδέψει μαζί σε ${erasOf(d.visited)}` : 'Το κοινό ταξίδι ξεκινά με το πρώτο βιβλίο'}</h2>${timeline({ visited: d.visited, link: (id) => `/vivlia?era=${id}`, label: `Το κοινό ταξίδι: ${c.name}` })}</section>
      <div class="circle-main"><section id="stop" aria-live="polite"></section><section><h2>Η κουβέντα μας</h2>${chatBox(about)}</section></div>
      ${passport(`Κοινό διαβατήριο: ${c.name}`)}
      ${d.marks.length > 0 && shareStrip('Μοιραστείτε το κοινό διαβατήριο', c.id)}
      <section><h2>Τι έφερε ο καθένας</h2><ul class="people">${d.members.map((m) => html`<li><a class="who" href="/anagnostes/${m.username}">${avatar(m)}<span><b>${m.name}</b><span class="muted">${count(m.books, 'βιβλίο', 'βιβλία')}, ${count(Object.keys(m.visited).length, 'εποχή', 'εποχές')}</span></span></a>${miniTimeline(m.visited)}<p class="tags">${demoTag(m)}</p></li>`)}</ul></section>
      ${d.done.length > 0 && html`<section><h2>Σταθμοί που φτάσαμε μαζί</h2>${bookGrid(d.done)}</section>`}
      <p><button class="linky" type="button" id="leave">Φύγε από την παρέα</button></p>`,
    mount(box, own) {
      centerTimeline(box);
      const $ = (s) => box.querySelector(s);
      const talk = mountChat(box, { url: `/circles/${c.id}/messages`, erase: '/circle-messages', first: d });
      const held = mountPassport(box, { marks: d.marks, circle: c, members: d.members }, own);

      button(box, '#invite', (el) => { const panel = $('#invitation'); panel.hidden = !panel.hidden; el.setAttribute('aria-expanded', String(!panel.hidden)); if (!panel.hidden) panel.querySelector('input').select(); });
      button(box, '#copy', async () => { try { await navigator.clipboard.writeText(link); toast('Αντέγραψα τον σύνδεσμο.'); } catch { $('#invitation input').select(); toast('Επίλεξα τον σύνδεσμο. Αντίγραψέ τον από εκεί.'); } });
      button(box, '#leave', async () => {
        try {
          await api('DELETE', `/circles/${c.id}/membership`);
          go('/parees');
          // Αν έφυγε και το τελευταίο μέλος, η παρέα έκλεισε και δεν γυρίζει πίσω.
          toast(`Έφυγες από την παρέα «${c.name}».`, d.members.length > 1 && (async () => { try { await api('PUT', `/invites/${c.code}`); go(`/parees/${c.id}`); } catch (error) { toast(error.message); } }));
        } catch (error) { toast(error.message); }
      });

      /* ----- Ο επόμενος κοινός σταθμός ----- */
      const stop = $('#stop');
      let seen = []; let wait; let turn = 0;
      const setStop = async (bookId) => { try { await api('PUT', `/circles/${c.id}/stop`, { bookId }); show({ keepScroll: true }); } catch (error) { toast(error.message); } };
      const drawStop = (b) => {
        stop.innerHTML = html`<h2>Επόμενος σταθμός</h2><div class="offer"><a href="/vivlia/${b.id}" tabindex="-1" aria-hidden="true">${cover(b, true)}</a><div><h3>${b.title}</h3><p class="muted">${b.author}${b.era && html`, ${ERA_BY_ID[b.era].name}`}</p>
            <ul class="who-read">${d.members.map((m) => { const read = b.readBy.includes(m.userId); return html`<li class="${read ? 'read' : ''}">${read ? icon('check') : icon('book')}<span>${m.name}<span class="muted">${read ? 'Έφτασε' : 'Στον δρόμο'}</span></span></li>`; })}</ul></div></div>
          <p class="muted">Μόλις το διαβάσετε όλοι, ο σταθμός κλείνει και μένει στην ιστορία της παρέας.</p>
          <p class="actions"><a class="btn" href="/vivlia/${b.id}">Δες το βιβλίο</a><button class="btn ghost" type="button" data-change>Άλλαξε σταθμό</button></p>`;
      };
      const choose = async () => {
        const mine = ++turn;
        try {
          const { book: b, fresh } = await api('GET', `/circles/${c.id}/suggestion?${query({ not: seen.join(',') })}`);
          if (mine !== turn) return;
          if (b) seen.push(b.id);
          stop.innerHTML = html`<h2>Πού πάμε μετά;</h2>
            ${b && html`<div class="offer"><a href="/vivlia/${b.id}" tabindex="-1" aria-hidden="true">${cover(b, true)}</a><div><h3>${b.title}</h3><p class="muted">${b.author}, ${ERA_BY_ID[b.era].name}</p><p>${b.description}</p><p class="why">${fresh ? `Κανείς από την παρέα δεν έχει πάει ακόμα ${ERA_BY_ID[b.era].to}.` : 'Κανείς από την παρέα δεν το έχει διαβάσει ακόμα.'}</p></div></div>
            <p class="actions"><button class="btn" type="button" data-go="${b.id}">Πάμε εδώ</button><button class="btn ghost" type="button" data-other>Πρότεινε άλλο</button></p>`}
            <label>Ή διάλεξε εσύ<input id="stop-find" type="search" autocomplete="off" placeholder="Τίτλος, συγγραφέας ή ISBN"></label><ul class="hits"></ul>`;
        } catch (error) { toast(error.message); }
      };
      const find = async (q) => {
        const mine = ++turn;
        const hits = stop.querySelector('.hits');
        if (q.length < 2) { hits.innerHTML = ''; return; }
        try {
          const { books } = await api('GET', `/books?${query({ q })}`);
          if (mine !== turn) return;
          hits.innerHTML = html`${books.slice(0, 5).map((b) => html`<li><button type="button" data-go="${b.id}"><span class="thumb">${cover(b, true)}</span><span><b>${b.title}</b><span class="muted">${b.author}</span></span></button></li>`)}${!books.length && html`<li class="muted">Δεν το βρήκα στον κατάλογό μας.</li>`}`;
        } catch (error) { toast(error.message); }
      };
      stop.addEventListener('click', (event) => {
        const el = event.target.closest('[data-go], [data-other], [data-change]');
        if (!el) return;
        clearTimeout(wait);
        if (el.dataset.go) setStop(Number(el.dataset.go)); else choose();
      });
      stop.addEventListener('input', (event) => { if (event.target.id !== 'stop-find') return; clearTimeout(wait); wait = setTimeout(() => find(event.target.value.trim()), 220); });
      if (d.stop) drawStop(d.stop); else choose();
      return { leave: () => { clearTimeout(wait); talk.leave(); held.leave?.(); }, keep: held.keep };
    },
  };
}
