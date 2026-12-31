// «Πού θα το βρω»: δίνει μόνο σελίδες που έχουν ελεγχθεί ότι έχουν το βιβλίο. Αν δεν ξέρουμε καμία, η λίστα είναι άδεια.
import { CHECKED, SAME_EDITION, OTHER_EDITION, DIGITAL } from '../data/shops.js';
import { normalize } from './text.js';

const NOTES = {
  'Ανοικτή Βιβλιοθήκη': 'Δωρεάν',
  'Ηλεκτρονικό Αναγνωστήριο': 'Δωρεάν από την Εθνική Βιβλιοθήκη, με εγγραφή',
  Bookvoice: 'Επί πληρωμή',
  JukeBooks: 'Με συνδρομή',
};
const key = (title, author) => normalize(`${title} | ${author}`);
const byIsbn = new Map(SAME_EDITION.map((page) => [page.slice(0, 13), page]));
const byTitle = new Map(OTHER_EDITION.map(([title, author, page]) => [key(title, author), page]));

export function shopsFor(book) {
  const id = key(book.title, book.author);
  const digital = (format) => DIGITAL.filter(([title, author, kind]) => kind === format && key(title, author) === id)
    .map(([, , , name, url]) => ({ name, note: NOTES[name], url }));
  const same = byIsbn.get(book.isbn);
  const page = same ?? byTitle.get(id);
  return {
    checked: CHECKED,
    print: page ? [{ name: 'Βιβλιοπωλείο Πολιτεία', note: same ? 'Η σελίδα του βιβλίου' : 'Η σελίδα του βιβλίου, σε άλλη έκδοση', url: `https://www.politeianet.gr/el/products/${page}` }] : [],
    ebook: digital('ebook'),
    audio: digital('audio'),
  };
}
