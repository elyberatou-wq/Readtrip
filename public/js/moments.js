// Κάθε βήμα στο ιστορικό του browser θυμάται πώς ήταν η σελίδα τη στιγμή που φύγαμε: πού είχαμε κυλήσει, τι είχαμε
// γράψει, τι ήταν ανοιχτό. Έτσι το «πίσω» μας γυρνά ακριβώς εκεί που ήμασταν. Οι κωδικοί δεν αποθηκεύονται ποτέ.
const STORE = 'readtrip:moments';
const LIMIT = 60;
const SCROLLERS = '.timeline-scroll, .shelf, .log';

let moments = new Map();
try { moments = new Map(JSON.parse(sessionStorage.getItem(STORE)) ?? []); } catch { /* ξεκινάμε χωρίς μνήμη */ }

export const newKey = () => Math.random().toString(36).slice(2);
export const recall = (key) => moments.get(key) ?? null;
export function remember(key, moment) {
  moments.delete(key); // για να μπει τελευταίο: πρώτα σβήνονται τα πιο παλιά
  moments.set(key, moment);
  while (moments.size > LIMIT) moments.delete(moments.keys().next().value);
  try { sessionStorage.setItem(STORE, JSON.stringify([...moments])); } catch { /* χωρίς χώρο, δουλεύει ως την ανανέωση */ }
}
export function forgetAll() { moments.clear(); try { sessionStorage.removeItem(STORE); } catch { /* δεν πειράζει */ } }

const fieldsOf = (box) => [...box.querySelectorAll('input, textarea, select')]
  .filter((el) => !el.closest('dialog') && !['password', 'file'].includes(el.type) && !['rating', 'times'].includes(el.name));
const nameOf = (el) => [el.form?.id, el.name || el.id, el.type === 'radio' && el.value].join('|');
const isTick = (el) => el.type === 'checkbox' || el.type === 'radio';
function touched(el) {
  if (isTick(el)) return el.checked !== el.defaultChecked;
  if (el.options) return el.value !== ([...el.options].find((o) => o.defaultSelected) ?? el.options[0])?.value;
  return el.value !== el.defaultValue;
}

/** Μια «φωτογραφία» της σελίδας. Το own το δίνει η ίδια η σελίδα, για όσα ξέρει μόνο εκείνη. */
export const capture = (box, own) => ({
  own, y: window.scrollY,
  sides: [...box.querySelectorAll(SCROLLERS)].map((el) => [el.scrollLeft, el.scrollTop]),
  folds: [...box.querySelectorAll('details')].map((el) => el.open),
  fields: fieldsOf(box).filter(touched).map((el) => [nameOf(el), isTick(el) ? el.checked : el.value]),
});

export function restore(box, moment) {
  const fields = new Map(moment.fields);
  for (const el of fieldsOf(box)) {
    const value = fields.get(nameOf(el));
    if (value !== undefined) el[isTick(el) ? 'checked' : 'value'] = value;
  }
  box.querySelectorAll('details').forEach((el, i) => { if (moment.folds[i] !== undefined) el.open = moment.folds[i]; });
  box.querySelectorAll(SCROLLERS).forEach((el, i) => { if (moment.sides[i]) [el.scrollLeft, el.scrollTop] = moment.sides[i]; });
  window.scrollTo(0, moment.y);
}
