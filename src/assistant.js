// Ο βοηθός. Διαβάζει την ερώτηση, ψάχνει στον κατάλογο και στις οδηγίες της εφαρμογής, και απαντά μόνο με ό,τι βρήκε.
// Δουλεύει με κανόνες και όχι με μοντέλο AI: είναι δωρεάν, δεν θέλει κλειδί και δεν στέλνει τίποτα έξω από την εφαρμογή.
import { ERAS, ERA_BY_ID } from '../public/js/eras.js';
import { shopsFor } from './shops.js';
import { GENRES, searchClause } from './catalog.js';
import { MOODS } from '../data/moods.js';
import { HELP } from '../data/help.js';
import { toLatin } from './text.js';

const SHOW = 3; // πόσα βιβλία προτείνει κάθε φορά
const GENRE_WORDS = {
  'Αστυνομικό': ['αστυνομικ', 'νουαρ', 'εγκλημα', 'μυστηρι', 'ντετεκτιβ', 'θριλερ'], 'Επιστημονική φαντασία': ['επιστημονικη φαντασια', 'επιστημονικησ φαντασια', 'sci fi', 'scifi', 'διαστημ', 'ρομποτ '],
  'Φαντασία': ['βιβλιο φαντασια', 'βιβλια φαντασια', 'λογοτεχνια φαντασια', 'fantasy', 'δρακουσ', 'μαγουσ'], 'Τρόμου': ['τρομου', 'τρομακτικ', 'τρομο ', 'horror', 'βρικολακ'], 'Θέατρο': ['θεατρ', 'τραγωδι'],
  'Ποίηση': ['ποιηση', 'ποιημα', 'ποιητικ'], 'Βιογραφία': ['βιογραφ', 'αληθινη ιστορια', 'αληθινεσ ιστορι', 'πραγματικη ιστορια'], 'Παιδικό και εφηβικό': ['παιδικ', 'εφηβ', 'για παιδι', 'για το παιδι', 'για ενα παιδι', 'για τα παιδι'],
  'Κόμικς': ['κομικ', 'comic', 'graphic novel'], 'Φιλοσοφία': ['φιλοσοφ'], 'Ιστορικό': ['ιστορικο', 'ιστορικα', 'ιστορικη'], 'Διηγήματα': ['διηγημα'], 'Κλασικό': ['κλασικ', 'κλασσικ'],
  'Ψυχολογία': ['ψυχολογι'], 'Μυθιστόρημα': ['μυθιστορ'], 'Ταξιδιωτικό': ['ταξιδιωτικ'], 'Επιστήμη': ['για επιστημη', 'επιστημονικα', 'φυσικη '],
};
const ERA_WORDS = [
  [['ancient'], ['αρχαι']], [['middle'], ['βυζαντ', 'μεσαιων']], [['future'], ['στο μελλον', 'μελλοντ', 'για το μελλον', 'του μελλοντ']], [['1800'], ['1821', 'ελληνικη επανασταση']], [['1800', '1850'], ['19ου αιωνα', '19ο αιωνα', 'δεκατο ενατο αιωνα']],
  [['1920', '1930'], ['μεσοπολεμ']], [['1940'], ['κατοχη', 'εμφυλι', 'αντιστασ', 'δευτερο παγκοσμιο', 'δευτερου παγκοσμιου', 'β παγκοσμι']], [['1910'], ['πρωτο παγκοσμιο', 'πρωτου παγκοσμιου', 'α παγκοσμι']],
  [['1960', '1970'], ['χουντα', 'πολυτεχνει']], [['2010', '2020'], ['σημερινη εποχη', 'συγχρον', 'σημερα γινεται']],
];
const WHERE = ['που θα το βρω', 'που το βρισκω', 'που να το βρω', 'που μπορω να το βρω', 'που βρισκω', 'που να βρω', 'που θα βρω', 'που μπορω να βρω', 'που αγοραζ', 'να αγορασ', 'να το αγορασ', 'να το παρω', 'που υπαρχει', 'που πουλ', 'δανειστ', 'να το δανειστ', 'σε βιβλιοθηκ'];
const WANT = ['προτειν', 'προτασ', 'θελω', 'ψαχνω', 'ψαξε', 'βρεσ', 'δωσε', 'δωσ μου', 'πεσ μου ενα', 'εχετε', 'εχεισ', 'υπαρχ', 'δειξε', 'βιβλι', 'κατι', 'διαβασω', 'συστην', 'συστησ', 'λεσ να'];
const HOW = ['πωσ ', 'που βλεπω', 'που ειναι τ', 'μπορω να', 'γινεται να', 'δεν μπορω', 'τι ειναι τ', 'τι σημαινει', 'εξηγησ', 'τι κανει τ', 'τι κανουν τ', 'για να'];
const NOISE = new Set(`ο η το οι τα τον την τη του τησ των τουσ τισ στο στη στην στον στα στουσ στισ ενα εναν ενασ μια μιασ ενοσ και κι αν να θα δε δεν μη μην με σε για απο που πωσ ποσο ποσα ποιοσ ποια ποιο τι ειναι εχει εχεισ εχετε εχω
  μου σου μασ εγω εσυ αυτο αυτη αυτα κατι καποιο καποια βιβλιο βιβλια βιβλιου βιβλιων θελω ψαχνω ψαξε βρεσ δωσε δειξε πεσ πειτε προτεινε προτεινεισ προτεινετε προταση προτασεισ διαβασω διαβασα διαβαζω διαβασει μπορω μπορεισ παρακαλω γραψει εγραψε γραφει
  συγγραφεασ συγγραφεα συγγραφεων ξερεισ υπαρχει υπαρχουν καλο καλα ωραιο ωραια πολυ λιγο ομωσ τωρα σημερα γεια καλησπερα καλημερα ναι οχι σχετικα θεμα ιστορια ιστοριεσ λεγεται τιτλο τιτλοσ`.split(/\s+/).map(toLatin));

const list = (value) => (Array.isArray(value) ? value : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(-60);
const joinGreek = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} και ${items.at(-1)}`);
const point = (n) => String(n).replace('.', ',');
const pickOne = (options) => options[Math.floor(Math.random() * options.length)];

/** Η ίδια λέξη σε άλλη πτώση: «Κρήτη» και «Κρήτης», «Καζαντζάκης» και «Καζαντζάκη». */
function same(a, b) {
  if (a === b) return true;
  const [x, y] = a.length < b.length ? [a, b] : [b, a];
  if (x.length < 5 || /\d/.test(a)) return x.length >= 3 && y === `${x}s`;
  let common = 0;
  while (common < x.length && x[common] === y[common]) common += 1;
  return y.length - x.length <= (x.length < 7 ? 1 : 2) && common >= Math.max(4, x.length - 2);
}

export function createAssistant({ all, one, BOOK, STATS, unread, visited, suggest }) {
  /** Όλα τα βιβλία με τις λέξεις τους σε λατινική μορφή. Ξαναφτιάχνεται μόνο όταν μπουν καινούρια στον κατάλογο. */
  let index = { size: -1 };
  function catalogue() {
    const size = one('SELECT COUNT(*) AS n FROM books').n;
    if (size === index.size) return index;
    const books = all('SELECT id, work, title, author, place, description FROM books').map((b) => {
      const words = toLatin(b.title).split(' ');
      const article = /^(o|i|to|ta|oi|the|la|el)$/.test(words[0]) && words.length > 1 ? words[0] : null;
      return { ...b, latin: words.join(' '), article, words: article ? words.slice(1) : words };
    });
    const places = new Map();
    for (const b of books) for (const p of (b.place ?? '').split(/\s+/)) if (/^\p{Lu}/u.test(p) && p.length > 3) places.set(toLatin(p), p);
    // Ονόματα μέσα στους τίτλους: ο «Ζορμπάς» ή η «Άννα Φρανκ» αρκούν για να καταλάβουμε ποιο βιβλίο είναι.
    const names = new Map();
    const often = new Map();
    for (const b of books) for (const w of new Set(b.title.split(/\s+/))) often.set(w, (often.get(w) ?? 0) + 1);
    for (const b of books) for (const w of b.title.split(/[^\p{L}\p{N}᾿']+/u).slice(1)) {
      if (!/^\p{Lu}\p{Ll}{4,}/u.test(w) || !(b.description || often.get(w) > 3)) continue;
      const key = toLatin(w);
      if (![...places.keys()].some((p) => same(p, key))) names.set(key, [...(names.get(key) ?? []), b.id]);
    }
    const authors = [...new Set(books.map((b) => b.author))].filter((a) => !/γνωστος|Συλλογικ|Various/u.test(a)).map((name) => ({ name, words: toLatin(name.split(',')[0]).split(' ').filter((w) => w.length > 2) }));
    index = { size, books, places, names, authors };
    return index;
  }

  const byIds = (ids) => {
    if (!ids.length) return [];
    const rows = new Map(all(`SELECT ${BOOK}, b.work, b.description, ${STATS} FROM books b WHERE b.id IN (${ids.map(() => '?').join(',')})`, ...ids).map((b) => [b.id, b]));
    return ids.map((id) => rows.get(id)).filter(Boolean);
  };

  /** Ποιος τίτλος υπάρχει μέσα στην ερώτηση. Οι μονολεκτικοί τίτλοι θέλουν το άρθρο τους ή εισαγωγικά, για να μη μπερδεύονται με απλές λέξεις. */
  function findTitle(raw, latin, words) {
    const { books, names } = catalogue();
    const quoted = toLatin(/[«"“]([^»"”]{1,120})[»"”]/.exec(raw)?.[1] ?? '');
    const exact = books.filter((b) => b.latin === (quoted || latin.trim()) || b.words.join(' ') === (quoted || latin.trim()));
    if (exact.length) return exact;
    let best = null;
    for (const b of books) {
      const n = b.words.length; const size = b.words.join('').length;
      if (size < 4) continue;
      for (let i = 0; i + n <= words.length; i += 1) {
        if (!b.words.every((w, k) => same(w, words[i + k]))) continue;
        const led = b.article && /^(o|i|to|ta|oi|ton|tin|ti|tu|tis|ton|sto|stin|sti|ston)$/.test(words[i - 1] ?? '');
        const capital = !b.article && new RegExp(`(^|[^\\p{L}])${b.title.slice(0, Math.max(4, b.title.length - 2))}`, 'u').test(raw);
        if (n === 1 && !(b.description && (size > 6 || led || capital))) continue;
        if (n === 2 && size < 9 && !b.description) continue;
        if (!best || size > best.size) best = { size, hits: [b] }; else if (size === best.size) best.hits.push(b);
      }
    }
    if (best) return best.hits;
    for (const [name, ids] of names) if (words.some((w) => w.length > 4 && same(w, name))) return ids.map((id) => books.find((b) => b.id === id));
    return [];
  }

  function findAuthor(words) {
    let best = null;
    for (const a of catalogue().authors) {
      const hits = a.words.filter((w) => w.length > 3 && words.some((x) => same(w, x)));
      const last = a.words.at(-1);
      if (!last || !hits.includes(last)) continue;
      if (!best || hits.length > best.hits) best = { ...a, hits: hits.length };
    }
    return best;
  }

  function findEras(latin, said) {
    const eras = new Set();
    for (const [ids, stems] of ERA_WORDS) if (said(...stems)) ids.forEach((id) => eras.add(id));
    const fromYear = (y) => (y >= 1500 && y < 1800 ? '1500' : y < 1850 ? '1800' : y < 1900 ? '1850' : y < 2030 ? String(Math.floor(y / 10) * 10) : null);
    for (const [, y] of latin.matchAll(/ (1[5-9]\d\d|20[0-2]\d)(?= |$)/g)) eras.add(fromYear(Number(y)));
    const short = /(?:dekaetia tu|dekaetias tu|sta|ta|tu) ([2-9]0)(?: s)?(?= |$)/.exec(latin);
    if (short) eras.add(`19${short[1]}`);
    return ERAS.map((e) => e.id).filter((id) => eras.has(id));
  }

  /** Τι ζητάει για βιβλίο: είδος, εποχή, τόπο, διάθεση. */
  function findWish(latin, words, said) {
    const genres = Object.keys(GENRE_WORDS).filter((g) => said(...GENRE_WORDS[g]));
    const moods = Object.keys(MOODS).filter((m) => said(...MOODS[m].say));
    const place = [...catalogue().places].find(([key]) => words.some((w) => same(key, w)))?.[1] ?? null;
    const wish = { genre: genres[0] ?? null, eras: findEras(latin, said), mood: moods.find((m) => m !== 'gripping' || !genres.length) ?? null, place };
    return { ...wish, empty: !wish.genre && !wish.eras.length && !wish.mood && !wish.place };
  }
  const wishText = (w) => [w.genre?.toLowerCase(), w.mood && MOODS[w.mood].name, w.place, ...w.eras.map((id) => ERA_BY_ID[id].name)].filter(Boolean).join(', ');
  const cleanWish = (w) => {
    if (!w || typeof w !== 'object') return null;
    const wish = { genre: GENRES.includes(w.genre) ? w.genre : null, eras: (Array.isArray(w.eras) ? w.eras : []).filter((id) => Object.hasOwn(ERA_BY_ID, id)).slice(0, 19),
      mood: Object.hasOwn(MOODS, w.mood) ? w.mood : null, place: [...catalogue().places.values()].includes(w.place) ? w.place : null };
    return wish.genre || wish.eras.length || wish.mood || wish.place ? wish : null;
  };

  /** Αδιάβαστα βιβλία που ταιριάζουν σε όλα όσα ζήτησε. Πρώτα όσα έχουν περιγραφή, μετά ο βαθμός, και λίγη τύχη. */
  function matching(wish, user, skip) {
    const inMood = wish.mood && new Set(MOODS[wish.mood].books);
    const place = wish.place && toLatin(wish.place);
    const works = new Set();
    return unread(user?.id ?? 0)
      .filter((b) => !skip.includes(b.id) && (!wish.genre || b.genre === wish.genre) && (!wish.eras.length || wish.eras.includes(b.era))
        && (!inMood || inMood.has(b.title)) && (!place || toLatin(b.place ?? '').split(' ').some((p) => same(p, place))))
      .map((b) => ({ b, points: (b.description ? 10 : 0) + (b.average ?? 6) / 2 + Math.random() * 2 }))
      .sort((x, y) => y.points - x.points).map(({ b }) => b)
      .filter((b) => { const key = `${b.title} ${b.author}`; return !works.has(key) && works.add(key); });
  }

  const about = (b) => b.description || [b.genre, b.era && ERA_BY_ID[b.era].name, b.place].filter(Boolean).join(', ') || null;
  const sentence = (t) => (t && !/[.!;…]$/.test(t) ? `${t}.` : t);
  const card = (b, why) => ({ id: b.id, title: b.title, author: b.author, cover: b.cover, why: why ?? about(b) });
  const say = (text, { books = [], links = [], chips = [], wish = null, about: topic = null } = {}) => ({ text, books, links: links.map(([href, label]) => ({ href, label })), chips, wish, about: topic });

  /** again: ζήτησε «κι άλλα», άρα δεν ξαναδείχνουμε τα ίδια. */
  function offer(wish, user, seen, again = false) {
    let found = matching(wish, user, seen);
    if (!found.length && !again) found = matching(wish, user, []);
    const label = wishText(wish);
    if (found.length) {
      return say(`Έψαξα για: ${label}. ${found.length === 1 ? 'Βρήκα ένα που ταιριάζει.' : 'Αυτά ταιριάζουν.'}`,
        { books: found.slice(0, SHOW).map((b) => card(b)), wish, chips: [found.length > SHOW && 'Δείξε μου κι άλλα', 'Πού θα το βρω;'].filter(Boolean) });
    }
    if (again && matching(wish, user, []).length) return say(`Δεν έχω άλλα για: ${label}. Αν θέλεις, άλλαξε κάτι, π.χ. την εποχή ή το είδος.`, { wish, chips: ['Κάτι στην τύχη', 'Κάτι σύντομο'] });
    // Τίποτα δεν τα έχει όλα: αφήνουμε ένα από τα ζητούμενα και λέμε ποιο.
    const parts = [['mood', null], ['place', null], ['genre', null], ['eras', []]].filter(([k]) => (Array.isArray(wish[k]) ? wish[k].length : wish[k]));
    if (parts.length > 1) for (const [key, none] of parts) {
      const less = { ...wish, [key]: none };
      found = matching(less, user, seen);
      if (found.length) return say(`Δεν βρήκα βιβλίο που να τα έχει όλα (${label}). Πιο κοντά είναι αυτά, για: ${wishText(less)}.`, { books: found.slice(0, SHOW).map((b) => card(b)), wish: less });
    }
    return say(`Δεν βρήκα αδιάβαστο βιβλίο στον κατάλογο για: ${label}. Αν ξέρεις κάποιο, μπορείς να το προσθέσεις.`, { links: [['/vivlia', 'Όλα τα βιβλία'], ['/prosthiki', 'Πρόσθεσε βιβλίο']], chips: ['Τι να διαβάσω;'] });
  }

  function forYou(user, seen, random) {
    const books = []; const skip = [...seen];
    while (books.length < (random ? 1 : SHOW)) {
      const next = suggest(user, { random, skip });
      if (!next?.book) break;
      skip.push(next.book.id);
      if (next.book.description || random || books.length || skip.length > seen.length + 12) books.push(card(next.book, [sentence(about(next.book)), ...next.reasons].filter(Boolean).join(' ')));
    }
    if (!books.length) return say('Δεν έχω άλλη πρόταση αυτή τη στιγμή. Πες μου μια εποχή ή ένα είδος.', { chips: ['Αστυνομικό', 'Κάτι στο 1920'] });
    const intro = random ? 'Στην τύχη, λοιπόν:' : user && Object.keys(visited(user.id)).length ? 'Κοίταξα τι έχεις διαβάσει και πού δεν έχεις πάει. Σου προτείνω:' : 'Δεν ξέρω ακόμα το γούστο σου, οπότε διάλεξα στην τύχη. Πες μου τι σου αρέσει, π.χ. ένα είδος, μια εποχή ή πώς νιώθεις.';
    return say(intro, { books, chips: random ? ['Άλλο ένα'] : ['Κι άλλα', 'Κάτι αστείο', 'Αστυνομικό στην Αθήνα'] });
  }

  function alike(book, user) {
    const moods = Object.entries(MOODS).filter(([id, m]) => !['short', 'light', 'start'].includes(id) && m.books.includes(book.title)).map(([, m]) => m);
    const found = unread(user?.id ?? 0).filter((b) => b.title !== book.title).map((b) => {
      const why = [];
      if (b.author === book.author) why.push([2, 'έχουν τον ίδιο συγγραφέα']);
      if (b.genre && b.genre === book.genre) why.push([b.genre === 'Μυθιστόρημα' ? 0.5 : 2, 'είναι του ίδιου είδους']);
      if (b.era && b.era === book.era) why.push([1.5, 'γίνονται στην ίδια εποχή']);
      if (b.place && b.place === book.place) why.push([1.5, 'γίνονται στον ίδιο τόπο']);
      const shared = moods.find((m) => m.books.includes(b.title));
      if (shared) why.push([2, `έχουν κοινό θέμα: ${shared.name}`]);
      return { b, why: why.map(([, t]) => t), points: why.reduce((s, [p]) => s + p, 0) + (b.description ? 0.8 : 0) + (b.average ?? 6) / 20 };
    }).filter((x) => x.why.length).sort((x, y) => y.points - x.points).slice(0, SHOW);
    if (!found.length) return say(`Δεν βρήκα κάτι που να μοιάζει με: «${book.title}».`, { chips: ['Τι να διαβάσω;'] });
    return say(`Αν σου άρεσε «${book.title}», δες κι αυτά:`, { books: found.map(({ b, why }) => card(b, `${sentence(about(b)) ?? ''} Τα δύο βιβλία ${joinGreek(why)}.`.trim())) });
  }

  function where(book, said) {
    const shops = shopsFor(book);
    const [kind, places] = said('audio', 'ακουσ', 'ηχητικ') ? ['audiobook', shops.audio] : said('ebook', 'e book', 'ηλεκτρονικ', 'kindle', 'pdf') ? ['e-book', shops.ebook] : ['βιβλίο', shops.print];
    return say(places.length ? `«${book.title}», σε ${kind}: θα το βρεις εδώ. Το ελέγξαμε στις ${shops.checked}.` : `Δεν βρήκαμε πού υπάρχει τώρα «${book.title}» σε ${kind}.`,
      { about: book.id, links: [...places.map((p) => [p.url, p.name]), [`/vivlia/${book.id}`, 'Η σελίδα του βιβλίου']], chips: ['βιβλίο', 'e-book', 'audiobook'].filter((k) => k !== kind).map((k) => (k === 'βιβλίο' ? 'Πού θα το βρω;' : `Πού θα το βρω σε ${k};`)) });
  }

  function describe(b, user) {
    const mine = user && one("SELECT status, rating FROM marks WHERE user_id = ? AND book_id = ?", user.id, b.id);
    const facts = [`«${b.title}», ${b.author}.`];
    if (b.description) facts.push(b.description);
    if (b.era) facts.push(`Η ιστορία σε πάει ${ERA_BY_ID[b.era].to}${b.place ? ` (${b.place})` : ''}.`);
    if (b.average) facts.push(`Μέσος βαθμός ${point(b.average)} στα 10, από όσους το βαθμολόγησαν εδώ.`);
    if (mine) facts.push(mine.status === 'want' ? 'Το έχεις στη λίστα σου.' : `Το έχεις ήδη διαβάσει${mine.rating ? ` και του έβαλες ${mine.rating}` : ''}.`);
    if (!b.description && !b.era) facts.push('Δεν έχω περιγραφή του στον κατάλογο.');
    return say(facts.join(' '), { books: [card(b, null)].map((c) => ({ ...c, why: [b.genre, b.publisher, b.firstYear && `πρώτη έκδοση ${b.firstYear}`].filter(Boolean).join(', ') })), chips: ['Πού θα το βρω;', 'Κάτι παρόμοιο'] });
  }

  function byAuthor(author, user, seen) {
    const rows = byIds(catalogue().books.filter((b) => b.author === author.name && !seen.includes(b.id)).map((b) => b.id)).sort((a, b) => Boolean(b.description) - Boolean(a.description) || (b.average ?? 0) - (a.average ?? 0));
    const room = one("SELECT id FROM rooms WHERE kind = 'author' AND name = ?", author.name);
    if (!rows.length) return say(`Δεν έχω άλλα βιβλία στον κατάλογο. Συγγραφέας: ${author.name}.`, { links: room ? [[`/chat/${room.id}`, 'Μπες στο chat room']] : [] });
    return say(`Συγγραφέας: ${author.name}. ${rows.length === 1 ? 'Έχω ένα βιβλίο στον κατάλογο.' : `Έχω ${rows.length} βιβλία στον κατάλογο${rows.length > SHOW ? ', ξεκινώ με τρία' : ''}.`}`,
      { books: rows.slice(0, SHOW).map((b) => card(b)), links: [...(rows.length > SHOW ? [[`/vivlia?q=${encodeURIComponent(author.name)}`, 'Δες τα όλα']] : []), ...(room ? [[`/chat/${room.id}`, 'Μπες στο chat room']] : [])], chips: ['Πού θα το βρω;'] });
  }

  /** Ερωτήσεις για τον ίδιο τον αναγνώστη: πόσα, πού, τι έχει στη λίστα. */
  function aboutMe(said, user) {
    const kind = said('που δεν εχω παει', 'εποχεσ μου λειπ', 'μου λειπουν', 'εποχεσ δεν εχω', 'που εχω παει', 'εποχεσ εχω παει', 'σε ποσεσ εποχεσ', 'ποσεσ εποχεσ εχω') ? 'eras'
      : said('ποσα βιβλια εχω', 'ποσα εχω διαβασ', 'ποσα διαβασα', 'τι εχω διαβασ', 'τα στατιστικα μου', 'ποσα βιβλια διαβασα') ? 'read'
        : said('στη λιστα μου', 'η λιστα μου', 'τη λιστα μου') && said('τι εχω', 'τι ειναι στη', 'δειξε', 'ποια', 'δεσ') ? 'want'
          : said('μου αρεσαν πιο πολυ', 'αγαπημενα μου', 'αγαπημενο μου', 'τα καλυτερα μου') ? 'loved' : null;
    if (!kind) return null;
    if (!user) return say('Αυτό μπορώ να σου το πω μόλις συνδεθείς, γιατί κοιτάζω το διαβατήριό σου.', { links: [['/syndesi', 'Σύνδεση'], ['/eggrafi', 'Φτιάξε λογαριασμό']] });
    const mine = all(`SELECT ${BOOK}, b.work, m.rating, m.status FROM marks m JOIN books b ON b.id = m.book_id WHERE m.user_id = ? ORDER BY m.rating DESC, m.updated_at DESC`, user.id);
    const read = mine.filter((m) => m.status === 'read');
    const been = visited(user.id);
    const missing = ERAS.filter((e) => !been[e.id]);
    if (kind === 'want') {
      const want = mine.filter((m) => m.status === 'want');
      return want.length ? say(`Έχεις ${want.length === 1 ? 'ένα βιβλίο' : `${want.length} βιβλία`} στη λίστα σου.`, { books: byIds(want.slice(0, 5).map((b) => b.id)).map((b) => card(b)), links: [[`/anagnostes/${user.username}`, 'Το προφίλ μου']] })
        : say('Η λίστα σου είναι άδεια. Όταν δεις κάτι που σε ενδιαφέρει, πάτα «Στη λίστα μου» στη σελίδα του.', { chips: ['Τι να διαβάσω;'] });
    }
    if (!read.length) return say('Δεν έχεις βάλει ακόμα κανένα βιβλίο. Πρόσθεσε ένα που έχεις ήδη διαβάσει, για να πάρεις την πρώτη σου σφραγίδα.', { links: [['/', 'Πρόσθεσε έναν σταθμό']] });
    if (kind === 'loved') return say('Αυτά έχουν τους πιο ψηλούς βαθμούς σου:', { books: read.filter((b) => b.rating).slice(0, SHOW).map((b) => card(b, `Έβαλες ${b.rating} στα 10.`)), chips: ['Τι να διαβάσω;'] });
    const rated = read.filter((b) => b.rating);
    const trip = `Έχεις πάει σε ${ERAS.length - missing.length} από τις ${ERAS.length} εποχές.`;
    if (kind === 'read') return say(`Έχεις τελειώσει ${read.length === 1 ? 'ένα βιβλίο' : `${read.length} βιβλία`}. ${trip}${rated.length ? ` Ο μέσος βαθμός που βάζεις είναι ${point(Math.round(10 * rated.reduce((s, b) => s + b.rating, 0) / rated.length) / 10)}.` : ''}`, { links: [['/taxidi', 'Άνοιξε το διαβατήριο']], chips: ['Πού δεν έχω πάει;'] });
    return say(missing.length ? `${trip} Σου λείπουν: ${joinGreek(missing.map((e) => e.name))}.` : `Έχεις πάει και στις ${ERAS.length} εποχές. Μπράβο!`, { links: [['/taxidi', 'Δες το χρονοδιάγραμμα']], chips: missing.length ? [`Κάτι για: ${missing[0].name}`, 'Τι να διαβάσω;'] : ['Τι να διαβάσω;'] });
  }

  function helpFor(said) {
    let best = null;
    for (const topic of HELP) if (topic.when.every((group) => said(...group)) && (!best || topic.when.length > best.when.length)) best = topic;
    return best;
  }
  const help = (t) => say(t.answer, { links: t.links, chips: t.chips });

  function smallTalk(raw, said, count) {
    if (said('εισαι ai', 'εισαι ρομποτ', 'εισαι ανθρωπ', 'εισαι αληθιν', 'εισαι chatgpt', 'εισαι claude', 'ποιοσ εισαι', 'τι εισαι', 'τεχνητη νοημοσυνη', 'εισαι bot', 'ποιοσ σε εφτιαξ', 'πωσ δουλευεισ')) {
      return say('Είμαι ο βοηθός του Readtrip. Δεν είμαι άνθρωπος, ούτε μοντέλο σαν το ChatGPT: καταλαβαίνω λέξεις όπως τίτλους, εποχές και είδη, και απαντώ μόνο με όσα υπάρχουν στον κατάλογο και στην εφαρμογή.', { chips: ['Τι μπορείς να κάνεις;', 'Τι να διαβάσω;'] });
    }
    if (said('τι μπορεισ να κανεισ', 'σε τι μπορεισ', 'με τι μπορεισ', 'τι ξερεισ να', 'πωσ μπορεισ να με βοηθησ', 'βοηθεια', 'help', 'χρειαζομαι βοηθεια')) {
      return say('Μπορώ να σου προτείνω βιβλίο με βάση το είδος, την εποχή, τον τόπο ή τη διάθεσή σου, να σου πω για ένα βιβλίο ή έναν συγγραφέα, πού να το ψάξεις, και πώς γίνονται όλα στην εφαρμογή.', { chips: ['Κάτι αστείο', 'Αστυνομικό στην Αθήνα', 'Πώς φτιάχνω παρέα;', 'Πώς ανεβάζω story;'] });
    }
    if (count > 5) return null;
    if (said('ευχαριστ', 'σ ευχαριστ', 'thanks', 'τελεια', 'σουπερ', 'ωραια', 'μπραβο')) return say(pickOne(['Χαρά μου! Καλό διάβασμα.', 'Να είσαι καλά! Ό,τι άλλο χρειαστείς, εδώ είμαι.']));
    if (said('αντιο', 'τα λεμε', 'καληνυχτα', 'bye')) return say('Καλό ταξίδι και καλό διάβασμα!');
    if (said('τι κανεισ', 'πωσ εισαι', 'πωσ παει ', 'ολα καλα')) return say('Καλά, ανάμεσα σε βιβλία! Εσύ, ψάχνεις κάτι να διαβάσεις;', { chips: ['Τι να διαβάσω;', 'Κάτι ανάλαφρο'] });
    if (/^\s*(γε[ιί]|geia|yeia)/i.test(raw) || said('καλημερα', 'καλησπερα', 'χαιρετ', 'hello', 'hi ', 'hey', 'καλωσ')) return say('Γεια σου! Πες μου τι σου αρέσει να διαβάζεις, ή ρώτα με ό,τι θέλεις για το Readtrip.', { chips: ['Τι να διαβάσω;', 'Τι είναι το Readtrip;', 'Πώς παίρνω σφραγίδα;'] });
    return null;
  }

  /** Οι κανόνες, με τη σειρά. Ο πρώτος που ταιριάζει δίνει την απάντηση. */
  function rules(raw, user, memory) {
    const latin = ` ${toLatin(raw)} `;
    const words = latin.trim().split(' ');
    const said = (...stems) => stems.some((s) => latin.includes(` ${toLatin(s)}${s.endsWith(' ') ? ' ' : ''}`));
    const seen = memory.seen;

    if (said('αυτοκτον', 'να πεθανω', 'να αυτοκτονησω', 'να σκοτωθω', 'να κανω κακο στον εαυτο', 'δεν θελω να ζω', 'δε θελω να ζω') && !said('βιβλι', 'μυθιστορ')) {
      return say('Λυπάμαι που περνάς κάτι τόσο δύσκολο. Εγώ ξέρω μόνο από βιβλία, αλλά δεν χρειάζεται να το περάσεις χωρίς βοήθεια. Στην Ελλάδα μπορείς να καλέσεις το 1018, τη γραμμή παρέμβασης για την αυτοκτονία, όποια ώρα κι αν είναι. Αν κινδυνεύεις τώρα, κάλεσε το 112.', { links: [['tel:1018', 'Κάλεσε το 1018'], ['tel:112', 'Κάλεσε το 112']] });
    }

    const titles = findTitle(raw, latin, words);
    const wish = findWish(latin, words, said);
    const how = said(...HOW);
    const topic = helpFor(said);
    const current = byIds([memory.book ?? memory.shown[0]].filter(Boolean))[0];
    const wantsPlace = said(...WHERE) || (said('audio', 'ebook', 'e book') && Boolean(titles.length || (current && words.length < 8)) && !how);
    const wantsAlike = said('παρομοι', 'σαν το ', 'σαν τη ', 'σαν την ', 'σαν τον ', 'μοιαζ', 'αντιστοιχ', 'αλλο τετοι', 'μου αρεσε τ', 'αρεσε πολυ', 'μ αρεσε', 'αγαπησα τ');
    const talk = smallTalk(raw, said, words.length);

    const me = aboutMe(said, user);
    if (me) return me;

    // Συνέχεια της κουβέντας: «κι άλλα», «πού θα το βρω;», «το δεύτερο»
    if (!titles.length) {
      const nth = words.length < 9 ? [['πρωτο ', 'πρωτησ'], ['δευτερο '], ['τριτο ']].findIndex((s) => said(...s)) : -1;
      const chosen = nth >= 0 && wish.empty && memory.shown.length > nth ? byIds([memory.shown[nth]])[0] : null;
      if (wantsPlace && (chosen ?? current) && !said('αναγνωστ', 'παρεα')) return where(chosen ?? current, said);
      if (chosen) return wantsAlike ? alike(chosen, user) : describe(chosen, user);
      if (wantsAlike && current && wish.empty) return alike(current, user);
      if (words.length < 8 && wish.empty && !topic && said('κι αλλ', 'και αλλ', 'αλλο ενα', 'αλλα', 'αλλο ', 'κατι αλλο', 'δειξε μου κι', 'περισσοτερ', 'επομενο ', 'δεν μου αρεσ', 'δε μου αρεσ', 'το εχω διαβασ', 'τα εχω διαβασ')) {
        return memory.author ? byAuthor(memory.author, user, seen) : memory.wish ? offer(memory.wish, user, seen, true) : forYou(user, seen, false);
      }
    }

    if (talk && !titles.length && wish.empty) return talk;
    if (topic && !titles.length && (how || topic.when.length > 1) && !(wish.genre || wish.eras.length || wish.place)) return help(topic);

    if (titles.length) {
      const found = byIds(titles.slice(0, 5).map((b) => b.id)).sort((a, b) => Boolean(b.description) - Boolean(a.description));
      const rated = found[0];
      if (topic && how && !wantsPlace) return { ...help(topic), books: [card(rated)] };
      if (wantsPlace) return where(rated, said);
      if (wantsAlike) return alike(rated, user);
      if (found.length > 1 && found[0].title !== found[1].title) return say('Νομίζω ότι μιλάς για κάποιο από αυτά:', { books: found.map((b) => card(b)), chips: ['Πού θα το βρω;'] });
      return describe(rated, user);
    }

    const author = findAuthor(words);
    if (author && !(topic && how && topic.when.length > 1)) return { ...byAuthor(author, user, []), author: author.name };
    if (said('στην τυχη', 'τυχαιο', 'οτιδηποτε', 'οτι να ναι', 'εκπληξε', 'εκπληξη')) return forYou(user, seen, true);
    if (said('βαριεμ', 'δεν ξερω τι', 'διαφορετικ', 'αλλιωτικ') && wish.empty) return forYou(user, seen, false);
    if (topic && wish.empty) return help(topic);
    if (!wish.empty && (!topic || said(...WANT) || !how)) {
      // «Και στην Αθήνα;»: η καινούρια λεπτομέρεια προστίθεται σε ό,τι είχε ζητήσει πριν.
      const more = memory.wish && words.length < 6 && /^(ke|ala|omos|isos)$/.test(words[0]);
      return offer(more ? { genre: wish.genre ?? memory.wish.genre, mood: wish.mood ?? memory.wish.mood, place: wish.place ?? memory.wish.place, eras: wish.eras.length ? wish.eras : memory.wish.eras } : wish, user, seen);
    }
    if (topic) return help(topic);
    if (said('δημοφιλ', 'πιο διαβασμεν', 'καλυτερα βιβλια', 'καλυτερο βιβλιο', 'ψηλουσ βαθμουσ', 'καλυτερη βαθμολ')) {
      const top = all(`SELECT ${BOOK}, b.description, ${STATS} FROM books b WHERE EXISTS (SELECT 1 FROM marks m WHERE m.book_id = b.id) ORDER BY average DESC, readers DESC LIMIT ?`, SHOW);
      return say('Αυτά έχουν τους πιο ψηλούς βαθμούς εδώ:', { books: top.map((b) => card(b, `${b.average ? `Μέσος βαθμός ${point(b.average)}. ` : ''}${about(b) ?? ''}`)), links: [['/vivlia?sort=rating', 'Δες κι άλλα']] });
    }

    // Ό,τι άλλο έγραψε, το ψάχνουμε στους τίτλους και στους συγγραφείς.
    const terms = raw.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !NOISE.has(toLatin(w)));
    if (terms.length && terms.length < 7) {
      const c = searchClause(terms.join(' '), 'b.search');
      const hits = all(`SELECT b.id FROM books b WHERE ${c.sql} ORDER BY b.description = '', b.id LIMIT 4`, ...c.params).map((b) => b.id);
      if (hits.length) return say(hits.length === 1 ? 'Βρήκα αυτό στον κατάλογο:' : 'Βρήκα αυτά στον κατάλογο:', { books: byIds(hits.slice(0, SHOW)).map((b) => card(b)), links: hits.length > SHOW ? [[`/vivlia?q=${encodeURIComponent(terms.join(' '))}`, 'Δες τα όλα']] : [], chips: ['Πού θα το βρω;', 'Κάτι παρόμοιο'] });
    }
    if (!terms.length || said('τι να διαβασω', 'προτεινε', 'προταση', 'προτεινεισ')) if (said(...WANT)) return forYou(user, seen, false);
    if (talk) return talk;
    const looksLikeBook = terms.length > 0 && terms.length < 6 && (said(...WANT) || terms.some((w) => /^\p{Lu}/u.test(w)));
    return say('Αυτό δεν το κατάλαβα καλά, ή δεν το έχω. Δοκίμασε να μου πεις ένα είδος, μια εποχή, έναν τίτλο ή τι θέλεις να κάνεις στην εφαρμογή.', {
      links: looksLikeBook ? [[`/vivlia?q=${encodeURIComponent(terms.join(' '))}`, `Ψάξε «${terms.join(' ')}» και στο Open Library`]] : [], chips: ['Τι μπορείς να κάνεις;', 'Τι να διαβάσω;'] });
  }

  return {
    reply(raw, { user, memory }) {
      const m = memory && typeof memory === 'object' ? memory : {};
      const book = Number(m.book); // το βιβλίο που έχει ανοιχτό στη σελίδα του
      const past = { shown: list(m.shown).slice(-5), seen: list(m.seen), wish: cleanWish(m.wish), author: catalogue().authors.find((a) => a.name === m.author) ?? null, book: Number.isInteger(book) && book > 0 ? book : null };
      const { wish, author, about: topic, ...answer } = rules(raw, user, past);
      const shown = topic ? [topic] : answer.books.map((b) => b.id);
      return { ...answer, memory: {
        shown: shown.length ? shown : past.shown, seen: [...new Set([...past.seen, ...shown])].slice(-60),
        wish: wish ?? (author ? null : past.wish), author: author ?? (wish ? null : past.author?.name ?? null),
      } };
    },
  };
}
