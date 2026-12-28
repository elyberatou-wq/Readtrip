// Μικρά εργαλεία που χρησιμοποιούν όλες οι σελίδες.

class Safe { constructor(value) { this.value = value; } toString() { return this.value; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const put = (v) => {
  if (v instanceof Safe) return v.value;
  if (Array.isArray(v)) return v.map(put).join('');
  if (v === null || v === undefined || v === false) return '';
  return String(v).replace(/[&<>"']/g, (c) => ESC[c]);
};
/** html`<p>${κείμενο}</p>`: ό,τι έρχεται από χρήστες «καθαρίζεται» αυτόματα, ώστε να μην τρέχει ως κώδικας. */
export const html = (parts, ...values) => new Safe(parts.reduce((out, part, i) => out + put(values[i - 1]) + part));

export async function api(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
  } catch {
    throw Object.assign(new Error('Δεν υπάρχει σύνδεση με την εφαρμογή. Έλεγξε το δίκτυο και δοκίμασε ξανά.'), { status: 0 });
  }
  const data = await response.json().catch(() => ({ error: 'Η απάντηση δεν διαβάζεται. Δοκίμασε ξανά.' }));
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}

let timer;
export function toast(message, undo) {
  const box = document.getElementById('toast');
  box.innerHTML = html`<span>${message}</span>${undo && html`<button type="button">Αναίρεση</button>`}`;
  box.classList.add('on');
  box.querySelector('button')?.addEventListener('click', () => { box.classList.remove('on'); undo(); });
  clearTimeout(timer);
  timer = setTimeout(() => { box.classList.remove('on'); box.textContent = ''; }, undo ? 7000 : 3200);
}

const relative = new Intl.RelativeTimeFormat('el', { numeric: 'auto' });
export function ago(time) {
  const minutes = Math.round((time - Date.now()) / 60_000);
  if (minutes > -1) return 'μόλις τώρα';
  if (minutes > -60) return relative.format(minutes, 'minute');
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), 'hour');
  if (minutes > -60 * 24 * 30) return relative.format(Math.round(minutes / 1440), 'day');
  return new Date(time).toLocaleDateString('el', { day: 'numeric', month: 'long', year: 'numeric' });
}
export const count = (n, single, plural) => `${n.toLocaleString('el')} ${n === 1 ? single : plural}`;
export const decimal = (n) => n.toLocaleString('el', { maximumFractionDigits: 1 });
export const query = (params) => new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
