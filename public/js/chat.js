// Η συζήτηση: ίδια στα chat rooms συγγραφέων και εκδοτών και στις ιδιωτικές παρέες.
import { html, api, toast, ago } from './lib.js';
import { avatar } from './parts.js';
import { onSubmit } from './forms.js';
import { state, show } from './app.js';

export const chatBox = (books) => html`<section class="chat" aria-label="Συζήτηση"><ul class="log" id="log" tabindex="0" aria-live="polite" aria-label="Μηνύματα"></ul>
  <form class="compose" id="say">${books.length > 0 && html`<label class="sr" for="about">Για ποιο βιβλίο</label><select id="about" name="bookId"><option value="">Γενική κουβέντα</option>${books.map((b) => html`<option value="${b.id}">Για: ${b.title}</option>`)}</select>`}
    <div class="line"><label class="sr" for="body">Μήνυμα</label><textarea id="body" name="body" maxlength="1000" rows="1" required></textarea><button class="btn" type="submit">Στείλε</button></div><p class="form-error" role="alert"></p></form></section>`;

const line = (m) => { const own = m.username === state.me?.username; return html`<li class="msg ${own ? 'me' : ''}" data-id="${m.id}" data-by="${m.username}">${!own && avatar(m)}<div class="bubble">${m.bookId && html`<a class="about" href="/vivlia/${m.bookId}">${m.bookTitle}</a>`}<span class="body">${m.body}</span></div>
  <span class="by">${own ? '' : html`<a class="person" href="/anagnostes/${m.username}">${m.name}</a>${m.demo ? ' (δοκιμαστικό προφίλ)' : ''}, `}${ago(m.at)}${own && html` <button class="linky" type="button" data-erase="${m.id}">Διαγραφή</button>`}${!own && state.me && html` <details class="more"><summary aria-label="Επιλογές για το μήνυμα">⋯</summary><button class="linky" type="button" data-report="${m.id}">Αναφορά</button><button class="linky" type="button" data-block="${m.username}" data-name="${m.name}">Αποκλεισμός</button></details>`}</span></li>`; };

/** url: πού διαβάζονται και στέλνονται τα μηνύματα, erase: πού σβήνονται, first: όσα ήρθαν μαζί με τη σελίδα. */
export function mountChat(box, { url, erase, first, joined = true }) {
  const log = box.querySelector('#log'); const form = box.querySelector('#say'); const field = form.elements.body;
  let last = 0; let stopped = false; let timer;
  const add = ({ messages, deleted }) => {
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    for (const id of deleted) log.querySelector(`[data-id="${id}"]`)?.remove();
    const fresh = messages.filter((m) => m.id > last);
    if (fresh.length) { log.querySelector('.none')?.remove(); log.insertAdjacentHTML('beforeend', fresh.map(line).join('')); last = fresh.at(-1).id; }
    if (!log.children.length) log.innerHTML = html`<li class="none muted">Ησυχία ακόμα. Πες το πρώτο γεια.</li>`;
    if (fresh.length && atEnd) log.scrollTop = log.scrollHeight;
  };
  const allow = (on) => { field.disabled = !on; form.querySelector('[type=submit]').disabled = !on; field.placeholder = on ? 'Γράψε μήνυμα' : 'Μπες στο room για να γράψεις'; };

  // Κάθε 3 δευτερόλεπτα ρωτάμε αν ήρθε κάτι νέο, μόνο όσο η σελίδα είναι ανοιχτή και φαίνεται.
  const poll = async () => {
    if (stopped) return;
    if (!document.hidden) { try { const news = await api('GET', `${url}?after=${last}`); if (!stopped) add(news); } catch { /* θα ξαναδοκιμάσει */ } }
    timer = setTimeout(poll, 3000);
  };
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  onSubmit(form, async (body) => { const news = await api('POST', url, { ...body, bookId: body.bookId || null, after: last }); field.value = ''; add(news); log.scrollTop = log.scrollHeight; field.focus(); });
  log.addEventListener('click', async (e) => {
    const { erase: id, report, block, name } = e.target.dataset;
    const undo = (path) => async () => { try { await api('PUT', path, { on: false }); if (!stopped) show({ keepScroll: true }); } catch (error) { toast(error.message); } };
    if (report) {
      const path = `${erase}/${report}/report`;
      try { await api('PUT', path, { on: true }); add({ messages: [], deleted: [report] }); toast('Το μήνυμα αναφέρθηκε και δεν θα το βλέπεις πια.', undo(path)); } catch (error) { toast(error.message); }
    }
    if (block) {
      const path = `/readers/${encodeURIComponent(block)}/block`;
      try {
        await api('PUT', path, { on: true });
        add({ messages: [], deleted: [...log.children].filter((li) => li.dataset.by === block).map((li) => li.dataset.id) });
        toast(`Δεν θα βλέπεις πια μηνύματα από: ${name}.`, undo(path));
      } catch (error) { toast(error.message); }
    }
    if (!id) return;
    try { await api('DELETE', `${erase}/${id}`); add({ messages: [], deleted: [Number(id)] }); } catch (error) { toast(error.message); }
  });
  allow(joined); add(first); log.scrollTop = log.scrollHeight;
  timer = setTimeout(poll, 3000);
  return { allow, focus: () => field.focus(), leave: () => { stopped = true; clearTimeout(timer); } };
}
