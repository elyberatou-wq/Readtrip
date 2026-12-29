// Ο κατάλογος: τοπική αναζήτηση, και ζωντανή αναζήτηση ελληνικών εκδόσεων στο Open Library.
import { readFileSync } from 'node:fs';
import { BOOK_ERAS } from '../data/book-eras.js';
import { normalize, toLatin, cleanIsbn } from './text.js';
import { linkRooms, authorName, originalName, publisherName } from './rooms.js';

export const GENRES = ['Μυθιστόρημα', 'Κλασικό', 'Ιστορικό', 'Αστυνομικό', 'Διηγήματα', 'Νουβέλα', 'Αφήγημα', 'Επιστημονική φαντασία', 'Φαντασία', 'Τρόμου',
  'Ρομαντικό', 'Θέατρο', 'Ποίηση', 'Βιογραφία', 'Παιδικό και εφηβικό', 'Κόμικς', 'Δοκίμιο', 'Φιλοσοφία', 'Ιστορία', 'Επιστήμη', 'Ψυχολογία', 'Τέχνη', 'Ταξιδιωτικό', 'Άλλο'];

// Τα θέματα του Open Library είναι στα αγγλικά. Ο πρώτος κανόνας που ταιριάζει δίνει το είδος, αλλιώς μένει κενό.
const GENRE_RULES = [
  [/comic|graphic novel|cartoon/i, 'Κόμικς'], [/science fiction|dystopia/i, 'Επιστημονική φαντασία'], [/juvenile|children|young adult/i, 'Παιδικό και εφηβικό'],
  [/drama|theater|theatre|plays/i, 'Θέατρο'], [/poetry|poems/i, 'Ποίηση'], [/detective|mystery|crime|thriller|suspense|police/i, 'Αστυνομικό'], [/horror|ghost stor/i, 'Τρόμου'],
  [/fantasy|magic(?!al realism)|wizards/i, 'Φαντασία'], [/short stories/i, 'Διηγήματα'], [/historical fiction|fiction, historical/i, 'Ιστορικό'], [/romance fiction|love stories|fiction, romance/i, 'Ρομαντικό'],
  [/biograph|autobiograph|memoir|diaries|correspondence/i, 'Βιογραφία'], [/fiction|novel/i, 'Μυθιστόρημα'], [/philosoph|ethics/i, 'Φιλοσοφία'], [/psycholog|self-help/i, 'Ψυχολογία'],
  [/travel/i, 'Ταξιδιωτικό'], [/art|music|painting|photograph|cinema|architecture/i, 'Τέχνη'], [/physics|mathemat|science|biology|medicine|cosmology/i, 'Επιστήμη'], [/history|histor/i, 'Ιστορία'],
];
export const genreFrom = (subjects = []) => { const all = subjects.slice(0, 40).join(' | '); return GENRE_RULES.find(([rule]) => rule.test(all))?.[1] ?? ''; };

export const workKey = (title, author) => `${normalize(title)}|${normalize(author).split(' ').sort().join(' ')}`;

/** Η εποχή ενός βιβλίου που ήρθε χωρίς: από τη λίστα μας, ή από άλλη έκδοση του ίδιου έργου που την έχει ήδη. */
const eraOf = (db, extId, work) => BOOK_ERAS[extId] ?? db.prepare('SELECT era FROM books WHERE work = ? AND era IS NOT NULL LIMIT 1').get(work)?.era ?? null;

/** Συμπληρώνει εποχές και στις βάσεις που φτιάχτηκαν πριν μπουν στη λίστα. Όσες έβαλαν οι αναγνώστες μένουν. */
export function fillEras(db) {
  const set = db.prepare('UPDATE books SET era = ? WHERE id = ?');
  for (const b of db.prepare('SELECT id, ext_id, work FROM books WHERE era IS NULL').all()) {
    const era = eraOf(db, b.ext_id, b.work);
    if (era) set.run(era, b.id);
  }
}

export function insertBook(db, raw) {
  const b = { ...raw, author: raw.author.split(',').map(authorName).join(', '), publisher: raw.publisher ? publisherName(raw.publisher) : '' };
  const words = [b.title, b.author, ...b.author.split(', ').map(originalName), b.publisher, b.place].filter(Boolean).join(' ');
  const search = `${normalize(words)} ${toLatin(words)} ${b.isbn ?? ''}`;
  db.prepare(`INSERT INTO books (ext_id, work, title, author, genre, first_year, publisher, edition_year, isbn, cover, era, place,
      description, source, added_by, search, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (ext_id) DO NOTHING`)
    .run(b.extId ?? null, workKey(b.title, b.author), b.title, b.author, b.genre ?? '', b.firstYear ?? null, b.publisher ?? '',
      b.editionYear ?? null, b.isbn ?? null, b.cover ?? null, b.era ?? eraOf(db, b.extId, workKey(b.title, b.author)), b.place ?? '', b.description ?? '', b.source,
      b.addedBy ?? null, search, Date.now());
  const { id } = b.extId
    ? db.prepare('SELECT id FROM books WHERE ext_id = ?').get(b.extId)
    : db.prepare('SELECT last_insert_rowid() AS id').get();
  linkRooms(db, id, b.author, b.publisher);
  return id;
}

/** Βάζει στη βάση τις ελληνικές εκδόσεις που μαζέψαμε από το Open Library (scripts/fetch-editions.mjs). */
export function importEditions(db) {
  const editions = JSON.parse(readFileSync(new URL('../data/editions.json', import.meta.url), 'utf8'));
  for (const b of editions) insertBook(db, { ...b, source: 'openlibrary' });
}

/** Φτιάχνει το WHERE για αναζήτηση: κάθε λέξη πρέπει να υπάρχει, σε ελληνικά ή greeklish. */
export function searchClause(query, column = 'search') {
  const isbn = cleanIsbn(query);
  const words = isbn ? [isbn] : normalize(query).split(' ').filter(Boolean).slice(0, 8);
  return {
    sql: words.map(() => `(${column} LIKE ? OR ${column} LIKE ?)`).join(' AND ') || '1',
    // Το τελικό σ φεύγει, ώστε το «Ζορμπάς» να βρίσκει και το «Ζορμπά».
    params: words.map((w) => (w.length > 4 && !isbn ? w.replace(/[σs]$/, '') : w)).flatMap((w) => [`%${w}%`, `%${isbn ? w : toLatin(w)}%`]),
  };
}

export const OL_FIELDS = ['key', 'title', 'author_name', 'first_publish_year', 'subject', 'editions', 'editions.key', 'editions.title', 'editions.cover_i',
  'editions.isbn', 'editions.publisher', 'editions.publish_date', 'editions.language'].join(',');

/** Μετατρέπει την απάντηση του Open Library σε δικές μας εγγραφές. Κρατά μόνο ελληνικές εκδόσεις. */
export function parseOpenLibrary(json) {
  const books = [];
  for (const doc of json?.docs ?? []) {
    const ed = doc.editions?.docs?.[0];
    if (!ed?.key || !ed.language?.includes('gre')) continue;
    const isbns = (ed.isbn ?? []).map(cleanIsbn).filter(Boolean);
    const year = /\b(1[5-9]\d\d|20\d\d)\b/.exec([ed.publish_date].flat().join(' '))?.[1];
    books.push({
      extId: `ol:${ed.key.split('/').pop()}`,
      title: String(ed.title ?? doc.title).slice(0, 300),
      author: (doc.author_name ?? []).slice(0, 3).join(', ').slice(0, 200) || 'Άγνωστος συγγραφέας',
      firstYear: Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null,
      publisher: String(ed.publisher?.[0] ?? '').slice(0, 150),
      editionYear: year ? Number(year) : null,
      isbn: isbns.find((i) => i.length === 13) ?? isbns[0] ?? null,
      cover: Number.isInteger(ed.cover_i) && ed.cover_i > 0 ? `https://covers.openlibrary.org/b/id/${ed.cover_i}-L.jpg` : null,
      genre: genreFrom(doc.subject),
      source: 'openlibrary',
    });
  }
  return books;
}

export function createOpenLibrary({ fetchImpl = fetch, base = 'https://openlibrary.org' } = {}) {
  const cache = new Map();
  return async function search(query) {
    const isbn = cleanIsbn(query);
    const q = isbn ?? normalize(query);
    if (q.length < 3) return [];
    const hit = cache.get(q);
    if (hit && hit.at > Date.now() - 6 * 3_600_000) return hit.books;
    const params = new URLSearchParams({ q: isbn ? `isbn:${isbn}` : `${q} language:gre`, fields: OL_FIELDS, lang: 'el', limit: '24' });
    const ask = () => fetchImpl(`${base}/search.json?${params}`, { headers: { 'User-Agent': 'Readtrip/1.0 (student project)' }, signal: AbortSignal.timeout(9000) });
    const response = await ask().catch(ask); // μία δεύτερη προσπάθεια, αν κοπεί η σύνδεση
    if (!response.ok) throw new Error(`Open Library: ${response.status}`);
    const books = parseOpenLibrary(await response.json());
    if (cache.size > 500) cache.delete(cache.keys().next().value);
    cache.set(q, { at: Date.now(), books });
    return books;
  };
}
