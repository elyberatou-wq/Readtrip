// Ποια chat rooms ανήκουν σε ένα βιβλίο, και πώς αναγνωρίζουμε το ίδιο όνομα γραμμένο με διαφορετικό τρόπο.
import { normalize, toLatin } from './text.js';
import { PUBLISHERS } from '../data/publishers.js';

// «Εκδόσεις Ψυχογιός Α.Ε.», «Psichogios» και «Ψυχογιός» καταλήγουν στο ίδιο κλειδί, άρα στο ίδιο room.
const FILLER = new Set(['ekdosis', 'ekdotikos', 'ikos', 'organismos', 'ekd', 'e', 'a', 'ae', 'epe', 'publications', 'publishers', 'vivliopolion', 'vivliopolio', 'tis', 'to', 'i', 'hi']);
const ALIASES = { kastanioti: 'Καστανιώτης', pataki: 'Πατάκης', livani: 'Λιβάνης', kalenti: 'Καλέντης', okeanida: 'Ωκεανίδα', oceanida: 'Ωκεανίδα', psihogiu: 'Ψυχογιός',
  estia: 'Εστία', estias: 'Εστία', hestia: 'Εστία', hestias: 'Εστία', metaihmio: 'Μεταίχμιο', dioptra: 'Διόπτρα' };

export function publisherKey(name) {
  const words = toLatin(name).split(' ').filter((w) => w && !FILLER.has(w));
  const key = (words.length ? words.join(' ') : toLatin(name)).replace(/s$/, '');
  return key;
}
const KNOWN = Object.fromEntries(PUBLISHERS.map((p) => [publisherKey(p), p]));
export const publisherName = (name) => KNOWN[publisherKey(name)] ?? ALIASES[publisherKey(name)] ?? ALIASES[`${publisherKey(name)}s`] ?? String(name).replace(/^εκδόσεις\s+(?!του|καζαντζάκη)/i, '').replace(/\s*Α\.?Ε\.?$/, '').trim();
// Ξένοι συγγραφείς που το Open Library τους γράφει στα αγγλικά και εμείς στα ελληνικά.
const LATIN_NAMES = {
  'Victoria Hislop': 'Βικτόρια Χίσλοπ', 'Madeline Miller': 'Μάντλιν Μίλερ', 'Haruki Murakami': 'Χαρούκι Μουρακάμι', 'Umberto Eco': 'Ουμπέρτο Έκο', 'Orhan Pamuk': 'Ορχάν Παμούκ',
  'George Orwell': 'Τζορτζ Όργουελ', 'Elena Ferrante': 'Έλενα Φεράντε', 'Harper Lee': 'Χάρπερ Λι', 'Jane Austen': 'Τζέιν Όστεν', 'Ray Bradbury': 'Ρέι Μπράντμπερι',
  'Aldous Huxley': 'Άλντους Χάξλεϊ', 'Patrick Süskind': 'Πάτρικ Ζίσκιντ', 'Alexandre Dumas': 'Αλέξανδρος Δουμάς', 'F. Scott Fitzgerald': 'Φ. Σκοτ Φιτζέραλντ', 'Anne Frank': 'Άννα Φρανκ',
  'Steven Pressfield': 'Στίβεν Πρέσφιλντ', 'Louis De Bernières': 'Λουί ντε Μπερνιέρ', 'Gerald Durrell': 'Τζέραλντ Ντάρελ', 'Nikos Kazantzakis': 'Νίκος Καζαντζάκης',
  'Alexandros Papadiamantis': 'Αλέξανδρος Παπαδιαμάντης', 'J. K. Rowling': 'Τζ. Κ. Ρόουλινγκ', 'Mario Vargas Llosa': 'Μάριο Βάργκας Λιόσα', 'Gabriel García Márquez': 'Γκαμπριέλ Γκαρσία Μάρκες',
  'Isidoros Zourgos': 'Ισίδωρος Ζουργός', 'Lena Manta': 'Λένα Μαντά', 'Odysseas Elytis': 'Οδυσσέας Ελύτης', 'Stephen King': 'Στίβεν Κινγκ', 'Federico García Lorca': 'Φεδερίκο Γκαρσία Λόρκα',
};
const AUTHORS = Object.fromEntries(Object.entries(LATIN_NAMES).map(([from, to]) => [authorKeyOf(from), to]));
const ORIGINAL = Object.fromEntries(Object.entries(LATIN_NAMES).map(([from, to]) => [to, from]));
/** Το λατινικό όνομα ενός ξένου συγγραφέα, ώστε η αναζήτηση «orwell» να βρίσκει τον Όργουελ. */
export const originalName = (name) => ORIGINAL[name] ?? '';
function authorKeyOf(name) { return toLatin(name).split(' ').sort().join(' '); }
export const authorName = (name) => AUTHORS[authorKeyOf(name)] ?? name.trim();
export const authorKey = (name) => toLatin(name).split(' ').sort().join(' ');

export function ensureRoom(db, kind, rawName) {
  const name = kind === 'publisher' ? publisherName(rawName) : authorName(rawName);
  const key = kind === 'publisher' ? publisherKey(name) : authorKey(name);
  if (!key) return null;
  db.prepare('INSERT INTO rooms (kind, key, name, search) VALUES (?, ?, ?, ?) ON CONFLICT (kind, key) DO NOTHING')
    .run(kind, key, name, `${normalize(name)} ${toLatin(name)} ${toLatin(originalName(name))}`);
  return db.prepare('SELECT id FROM rooms WHERE kind = ? AND key = ?').get(kind, key).id;
}

export function linkRooms(db, bookId, authors, publisher) {
  const ids = String(authors).split(',').map((a) => a.trim()).filter((a) => a && a !== 'Άγνωστος συγγραφέας').map((a) => ensureRoom(db, 'author', a));
  if (publisher) ids.push(ensureRoom(db, 'publisher', publisher));
  const link = db.prepare('INSERT OR IGNORE INTO book_rooms VALUES (?, ?)');
  for (const id of ids) if (id) link.run(bookId, id);
}
