// Όλες οι λειτουργίες της εφαρμογής, ως ένας πίνακας: «μέθοδος διαδρομή» → συνάρτηση.
import { hashPassword, checkPassword, createSession, endSession, createLimiter } from './auth.js';
import { insertBook, searchClause, GENRES, workKey } from './catalog.js';
import { ERAS, ERA_BY_ID } from '../public/js/eras.js';
import { recommend, lucky } from './recommend.js';
import { normalize, toLatin, cleanIsbn, userKey } from './text.js';
import { circleRoutes, arrivals } from './circles.js';
import { createAssistant } from './assistant.js';
import { shopsFor } from './shops.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new ApiError(status, message); };
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const whole = (value) => (Number.isInteger(Number(value)) && value !== null && value !== '' ? Number(value) : null);
/** undefined: καμία αλλαγή, null: αφαίρεση, αλλιώς τα bytes μιας εικόνας JPEG. */
function readPhoto(value) {
  if (value === undefined || value === null) return value;
  const data = typeof value === 'string' && value.length < 300_000 && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(value)?.[1];
  const bytes = Buffer.from(data || '', 'base64');
  return bytes.subarray(0, 3).toString('hex') === 'ffd8ff' ? bytes : fail(400, 'Αυτή η φωτογραφία δεν μπορεί να αποθηκευτεί.');
}
const PAGE = 30;
const REPORTS_TO_HIDE = 3; // τόσοι διαφορετικοί αναγνώστες κρύβουν ένα μήνυμα από όλους

const BOOK = `b.id, b.title, b.author, b.genre, b.first_year AS firstYear, b.publisher, b.edition_year AS editionYear, b.isbn, b.cover,
  b.era, b.place, b.source`;
const STATS = `(SELECT COUNT(*) FROM marks m WHERE m.book_id = b.id AND m.status = 'read') AS readers,
  (SELECT ROUND(AVG(m.rating), 1) FROM marks m WHERE m.book_id = b.id) AS average`;
const PERSON = "u.id AS userId, u.username, u.name, u.city, u.hue, u.is_demo AS demo, '/api/photos/' || u.id || '?v=' || u.photo AS photo";

export function createApi({ db, openLibrary }) {
  const limiter = createLimiter();
  const chatLimiter = createLimiter(20, 60_000);
  const all = (sql, ...params) => db.prepare(sql).all(...params);
  const one = (sql, ...params) => db.prepare(sql).get(...params);
  const run = (sql, ...params) => db.prepare(sql).run(...params);

  const needUser = (ctx) => ctx.user ?? fail(401, 'Χρειάζεται να συνδεθείς πρώτα.');
  const needBook = (id) => one('SELECT * FROM books WHERE id = ?', whole(id) ?? -1) ?? fail(404, 'Δεν βρέθηκε αυτό το βιβλίο.');
  const needReader = (username) => one('SELECT * FROM users WHERE handle = ?', userKey(username))
    ?? fail(404, 'Δεν βρέθηκε αυτός ο αναγνώστης.');
  const publicUser = (u) => u && ({ id: u.id, username: u.username, name: u.name, bio: u.bio, city: u.city, hue: u.hue, photo: u.photo && `/api/photos/${u.id}?v=${u.photo}`, demo: u.is_demo, since: u.created_at });
  const userSearch = (u) => { const s = `${u.name} ${u.username} ${u.city}`; return `${normalize(s)} ${toLatin(s)}`; };

  /** Κριτικές και βαθμολογίες, με το ποιος τις έγραψε και πόσοι τις ξεχώρισαν. */
  const activity = (where, params, me, limit = PAGE) => all(`
    SELECT m.id AS markId, m.status, m.rating, m.review, m.spoiler, m.recommend, m.updated_at AS at, m.read_at AS readAt, m.times, m.heard, ${BOOK}, ${PERSON},
      (SELECT COUNT(*) FROM likes l WHERE l.mark_id = m.id) AS likes,
      EXISTS (SELECT 1 FROM likes l WHERE l.mark_id = m.id AND l.user_id = ?) AS liked
    FROM marks m JOIN books b ON b.id = m.book_id JOIN users u ON u.id = m.user_id
    WHERE ${where} ORDER BY m.updated_at DESC LIMIT ?`, me?.id ?? 0, ...params, limit);

  /** Σε ποιες εποχές έχει ταξιδέψει ένας αναγνώστης και με πόσα βιβλία: { 1920: 3, middle: 1 } */
  const visited = (userId) => Object.fromEntries(all(`
    SELECT b.era, COUNT(DISTINCT b.work) AS n FROM marks m JOIN books b ON b.id = m.book_id
    WHERE m.user_id = ? AND m.status = 'read' AND b.era IS NOT NULL GROUP BY b.era`, userId).map((r) => [r.era, r.n]));

  /** Ταίριασμα 0-100: όσο πιο κοντά οι βαθμοί στα κοινά βιβλία, τόσο ψηλότερο. Θέλει τουλάχιστον 2 κοινά. */
  const matches = (userId) => new Map(all(`
    WITH r AS (SELECT m.user_id, b.work, AVG(m.rating) AS rating FROM marks m JOIN books b ON b.id = m.book_id
               WHERE m.rating IS NOT NULL GROUP BY m.user_id, b.work)
    SELECT o.user_id AS id, COUNT(*) AS common, AVG(ABS(o.rating - mine.rating)) AS diff
    FROM r mine JOIN r o ON o.work = mine.work AND o.user_id <> mine.user_id
    WHERE mine.user_id = ? GROUP BY o.user_id HAVING common >= 2`, userId)
    .map((m) => [m.id, { common: m.common, percent: Math.round(100 * Math.max(0, 1 - m.diff / 5)) }]));

  const needRoom = (id) => one('SELECT * FROM rooms WHERE id = ?', whole(id) ?? -1) ?? fail(404, 'Δεν βρέθηκε αυτό το chat room.');
  const isMember = (roomId, user) => Boolean(user && one('SELECT 1 FROM members WHERE room_id = ? AND user_id = ?', roomId, user.id));
  /** Η κουβέντα είναι ίδια στα δημόσια rooms και στις παρέες. Αλλάζει μόνο ο πίνακας όπου γράφονται τα μηνύματα. */
  const chat = (table, place) => {
    // Κρύβεται ό,τι σβήστηκε, ό,τι ανέφερα εγώ ή αρκετοί άλλοι, και ό,τι έγραψε κάποιος που έχω αποκλείσει.
    const hidden = `(x.deleted = 1 OR EXISTS (SELECT 1 FROM blocks k WHERE k.user_id = ?1 AND k.blocked_id = x.user_id)
      OR EXISTS (SELECT 1 FROM reports r WHERE r.place = '${table}' AND r.message_id = x.id AND r.user_id = ?1)
      OR (SELECT COUNT(*) FROM reports r WHERE r.place = '${table}' AND r.message_id = x.id) >= ${REPORTS_TO_HIDE})`;
    return {
    /** Τα τελευταία 100 μηνύματα μετά από ένα id, και ποια πρόσφατα έχουν σβηστεί. */
    after: (placeId, after, user) => ({
      messages: all(`SELECT * FROM (SELECT x.id, x.body, x.created_at AS at, x.book_id AS bookId, b.title AS bookTitle, ${PERSON}
        FROM ${table} x JOIN users u ON u.id = x.user_id LEFT JOIN books b ON b.id = x.book_id
        WHERE x.${place} = ?2 AND x.id > ?3 AND NOT ${hidden} ORDER BY x.id DESC LIMIT 100) ORDER BY id`, user?.id ?? 0, placeId, after),
      deleted: all(`SELECT x.id FROM ${table} x WHERE x.${place} = ?2 AND ${hidden} ORDER BY x.id DESC LIMIT 50`, user?.id ?? 0, placeId).map((m) => m.id),
    }),
    say(placeId, user, body, bookId = null) {
      if (chatLimiter.blocked(user.id)) fail(429, 'Γράφεις πολύ γρήγορα. Περίμενε λίγο.');
      const words = text(body, 1000) || fail(400, 'Γράψε ένα μήνυμα.');
      chatLimiter.fail(user.id);
      run(`INSERT INTO ${table} (${place}, user_id, book_id, body, created_at) VALUES (?, ?, ?, ?, ?)`, placeId, user.id, bookId, words, Date.now());
    },
    erase(id, user) {
      const { changes } = run(`UPDATE ${table} SET deleted = 1, body = '' WHERE id = ? AND user_id = ?`, whole(id) ?? -1, user.id);
      if (!changes) fail(404, 'Αυτό το μήνυμα δεν είναι δικό σου ή έχει ήδη σβηστεί.');
      return { ok: true };
    },
    /** canSee: αν ο αναγνώστης έχει πρόσβαση στον χώρο όπου γράφτηκε το μήνυμα. */
    report(id, user, on, canSee = () => true) {
      const m = one(`SELECT id, user_id, ${place} AS place FROM ${table} WHERE id = ? AND deleted = 0`, whole(id) ?? -1);
      if (!m || !canSee(m.place, user)) fail(404, 'Αυτό το μήνυμα δεν υπάρχει πια.');
      if (m.user_id === user.id) fail(400, 'Το δικό σου μήνυμα μπορείς να το διαγράψεις.');
      if (on) run('INSERT OR IGNORE INTO reports VALUES (?, ?, ?, ?)', table, m.id, user.id, Date.now());
      else run('DELETE FROM reports WHERE place = ? AND message_id = ? AND user_id = ?', table, m.id, user.id);
      return { reported: on };
    },
    };
  };
  const roomChat = chat('messages', 'room_id');
  const messagesAfter = roomChat.after;

  /** Μία πρόταση για τον αναγνώστη, με τους λόγους της. Χωρίς σύνδεση, ή με random, βγαίνει στην τύχη. */
  const unread = (me) => all(`SELECT ${BOOK}, b.description, ${STATS} FROM books b
    WHERE b.work NOT IN (SELECT x.work FROM marks m JOIN books x ON x.id = m.book_id WHERE m.user_id = ? AND m.status = 'read')`, me);
  const suggest = (user, { random = false, skip = [] } = {}) => {
    const me = user?.id ?? 0;
    const candidates = unread(me).filter((b) => !skip.includes(b.id));
    if (!me || random) return lucky({ candidates, been: me ? new Set(Object.keys(visited(me))) : null });
    const mine = all(`SELECT b.title, b.author, b.genre, b.era, m.rating FROM marks m JOIN books b ON b.id = m.book_id WHERE m.user_id = ? AND m.status = 'read'`, me);
    const fans = new Map();
    for (const [id, { percent }] of [...matches(me)].filter(([, m]) => m.percent >= 70).sort((x, y) => x[1].percent - y[1].percent)) {
      const { name, demo } = one('SELECT name, is_demo AS demo FROM users WHERE id = ?', id);
      for (const m of all('SELECT book_id, rating FROM marks WHERE user_id = ? AND rating >= 8', id)) fans.set(m.book_id, { name, demo, percent, rating: m.rating });
    }
    return recommend({ mine, candidates, fans });
  };
  const helpLimiter = createLimiter(20, 60_000);
  const guestLimiter = createLimiter(60, 60_000);
  const assistant = createAssistant({ all, one, BOOK, STATS, unread, visited, suggest });

  const login = (ctx, userId) => { ctx.setSession(createSession(db, userId)); };

  return {
    'GET /api/meta': () => ({ genres: GENRES }),
    'GET /api/me': (ctx) => ({ user: publicUser(ctx.user), visited: ctx.user ? visited(ctx.user.id) : {} }),

    async 'POST /api/signup'(ctx) {
      const username = text(ctx.body.username, 60).normalize('NFC').replace(/\s+/g, ' ');
      const handle = userKey(username);
      const name = text(ctx.body.name, 60);
      const password = typeof ctx.body.password === 'string' ? ctx.body.password : '';
      if (username.length < 2 || username.length > 30) fail(400, 'Το όνομα χρήστη θέλει από 2 έως 30 χαρακτήρες.');
      if (!/^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(username) || !/[\p{L}\p{N}]/u.test(username)) fail(400, 'Στο όνομα χρήστη βάλε γράμματα, αριθμούς, κενά, τελείες ή παύλες.');
      if (!name) fail(400, 'Γράψε το όνομα που θα βλέπουν οι άλλοι.');
      if (password.length < 8 || password.length > 200) fail(400, 'Ο κωδικός θέλει τουλάχιστον 8 χαρακτήρες.');
      const hash = await hashPassword(password);
      if (one('SELECT 1 FROM users WHERE handle = ?', handle)) fail(409, 'Αυτό το όνομα χρήστη υπάρχει ήδη. Δοκίμασε κάποιο άλλο.');
      const city = text(ctx.body.city, 60);
      const { lastInsertRowid: id } = run(`INSERT INTO users (username, handle, name, city, hue, password, search, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        username, handle, name, city, Math.floor(Math.random() * 6), hash, userSearch({ username, name, city }), Date.now());
      login(ctx, id);
      return { user: publicUser(one('SELECT * FROM users WHERE id = ?', id)), visited: {} };
    },

    async 'POST /api/login'(ctx) {
      const handle = userKey(text(ctx.body.username, 60));
      if (limiter.blocked(handle)) fail(429, 'Πολλές αποτυχημένες προσπάθειες. Δοκίμασε ξανά σε 10 λεπτά.');
      const user = one('SELECT * FROM users WHERE handle = ?', handle);
      if (!user || !(await checkPassword(String(ctx.body.password ?? ''), user.password))) {
        limiter.fail(handle);
        fail(401, 'Το όνομα χρήστη ή ο κωδικός δεν είναι σωστά.');
      }
      limiter.clear(handle);
      login(ctx, user.id);
      return { user: publicUser(user), visited: visited(user.id) };
    },

    'POST /api/logout'(ctx) { endSession(db, ctx.token); ctx.setSession(null); return { ok: true }; },

    /** Σβήνει τον λογαριασμό και ό,τι έγραψε. Θέλει τον κωδικό, για να μη γίνει κατά λάθος ή από άλλον. */
    async 'DELETE /api/me'(ctx) {
      const user = needUser(ctx);
      const key = `delete ${user.id}`;
      if (limiter.blocked(key)) fail(429, 'Πολλές αποτυχημένες προσπάθειες. Δοκίμασε ξανά σε 10 λεπτά.');
      if (!(await checkPassword(String(ctx.body.password ?? ''), user.password))) { limiter.fail(key); fail(403, 'Ο κωδικός δεν είναι σωστός.'); }
      run('DELETE FROM users WHERE id = ?', user.id); // οι υπόλοιποι πίνακες καθαρίζουν μόνοι τους (ON DELETE CASCADE)
      run('DELETE FROM circles WHERE id NOT IN (SELECT circle_id FROM circle_members)');
      ctx.setSession(null);
      return { ok: true };
    },

    'PATCH /api/me'(ctx) {
      const user = needUser(ctx);
      const next = { username: user.username, name: text(ctx.body.name, 60) || fail(400, 'Το όνομα δεν μπορεί να είναι κενό.'), city: text(ctx.body.city, 60) };
      const hue = whole(ctx.body.hue);
      const photo = readPhoto(ctx.body.photo);
      run('UPDATE users SET name = ?, bio = ?, city = ?, hue = ?, search = ? WHERE id = ?', next.name, text(ctx.body.bio, 240), next.city,
        hue !== null && hue >= 0 && hue < 6 ? hue : user.hue, userSearch(next), user.id);
      if (photo) run('INSERT INTO photos (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data', user.id, photo);
      if (photo === null) run('DELETE FROM photos WHERE user_id = ?', user.id);
      if (photo !== undefined) run('UPDATE users SET photo = ? WHERE id = ?', photo && Date.now(), user.id);
      return { user: publicUser(one('SELECT * FROM users WHERE id = ?', user.id)) };
    },

    'GET /api/photos/:id'(ctx) {
      const photo = one('SELECT data FROM photos WHERE user_id = ?', whole(ctx.params.id) ?? -1) ?? fail(404, 'Δεν υπάρχει φωτογραφία.');
      return Buffer.from(photo.data);
    },

    'GET /api/home'(ctx) {
      return {
        popular: all(`SELECT ${BOOK}, ${STATS} FROM books b WHERE EXISTS (SELECT 1 FROM marks m WHERE m.book_id = b.id)
          ORDER BY readers + (b.cover IS NOT NULL) DESC, average DESC, b.id LIMIT 12`),
        reviews: activity("(m.review <> '' OR m.rating IS NOT NULL)", [], ctx.user, 6),
      };
    },

    /** Πρόταση για μια εποχή όπου δεν έχει πάει ακόμα ο αναγνώστης. */
    'GET /api/suggestion'(ctx) {
      const me = ctx.user?.id ?? 0;
      const been = me ? visited(me) : {};
      const options = new Map(all(`SELECT ${BOOK}, b.description, ${STATS} FROM books b
        WHERE b.era IS NOT NULL AND b.work NOT IN (SELECT x.work FROM marks m JOIN books x ON x.id = m.book_id WHERE m.user_id = ? AND m.status = 'read')
        ORDER BY average, readers`, me).filter((b) => !been[b.era]).map((b) => [b.era, b]));
      const wanted = ctx.query.get('era');
      if (wanted) return { suggestion: options.get(wanted) ?? null };
      // Χωρίς συγκεκριμένη εποχή ξεκινά από το 1920 και προχωρά στις επόμενες άδειες.
      const order = ERAS.map((e) => e.id).filter((id) => options.has(id));
      return { suggestion: options.get(order[Math.max(order.indexOf('1920'), 0)]) ?? null };
    },

    /** «Πρότεινέ μου ένα ταξίδι»: τυχαίο αδιάβαστο, ή ό,τι ταιριάζει σε εποχή όπου δεν έχει πάει. Το not έχει όσα μόλις προτάθηκαν. */
    'GET /api/recommend': (ctx) => suggest(ctx.user, { random: ctx.query.get('mode') === 'random', skip: String(ctx.query.get('not') ?? '').split(',').map(Number) })
      ?? { book: null, reasons: [] },

    /** Ο βοηθός. Ό,τι γράφει κανείς εδώ δεν αποθηκεύεται πουθενά στον server. */
    'POST /api/assistant'(ctx) {
      const who = ctx.user ? `user ${ctx.user.id}` : 'guests';
      const limit = ctx.user ? helpLimiter : guestLimiter;
      if (limit.blocked(who)) fail(429, 'Μου γράφεις πολύ γρήγορα. Περίμενε λίγο.');
      const question = text(ctx.body.text, 500) || fail(400, 'Γράψε μια ερώτηση.');
      limit.fail(who);
      return assistant.reply(question, { user: ctx.user, memory: ctx.body.memory });
    },

    'GET /api/books'(ctx) {
      const where = []; const params = [];
      const q = text(ctx.query.get('q'), 120);
      if (q) { const c = searchClause(q, 'b.search'); where.push(c.sql); params.push(...c.params); }
      const era = ctx.query.get('era');
      if (era) { where.push('b.era = ?'); params.push(era); }
      const genre = ctx.query.get('genre');
      if (genre) { where.push('b.genre = ?'); params.push(genre); }
      const sort = { popular: 'readers DESC, average DESC', rating: 'average DESC, readers DESC', title: 'b.title', old: 'b.first_year IS NULL, b.first_year',
        new: 'b.created_at DESC' }[ctx.query.get('sort')] ?? 'readers DESC, average DESC';
      const page = Math.min(Math.max(whole(ctx.query.get('page')) ?? 1, 1), 1000);
      const clause = where.join(' AND ') || '1';
      return {
        total: one(`SELECT COUNT(*) AS n FROM books b WHERE ${clause}`, ...params).n,
        books: all(`SELECT ${BOOK}, ${STATS} FROM books b WHERE ${clause} ORDER BY ${sort}, b.id LIMIT ? OFFSET ?`, ...params, PAGE, (page - 1) * PAGE),
        pageSize: PAGE,
      };
    },

    /** Ζωντανή αναζήτηση στο Open Library. Ό,τι βρεθεί μπαίνει στον κατάλογο, ώστε να έχει δική του σελίδα. */
    async 'GET /api/books/online'(ctx) {
      const q = text(ctx.query.get('q'), 120);
      let found;
      try { found = await openLibrary(q); } catch (error) {
        console.warn('Αναζήτηση Open Library:', error.message);
        fail(502, 'Ο ανοιχτός κατάλογος δεν απαντά αυτή τη στιγμή.');
      }
      const ids = [...new Set(found.map((b) => insertBook(db, b)))];
      if (!ids.length) return { books: [] };
      const rows = new Map(all(`SELECT ${BOOK}, ${STATS} FROM books b WHERE b.id IN (${ids.map(() => '?').join(',')})`, ...ids).map((b) => [b.id, b]));
      return { books: ids.map((id) => rows.get(id)) };
    },

    'POST /api/books'(ctx) {
      const user = needUser(ctx);
      const title = text(ctx.body.title, 200) || fail(400, 'Γράψε τον τίτλο του βιβλίου.');
      const author = text(ctx.body.author, 200) || fail(400, 'Γράψε τον συγγραφέα.');
      const isbn = text(ctx.body.isbn, 30) ? cleanIsbn(ctx.body.isbn) ?? fail(400, 'Το ISBN δεν είναι σωστό. Έλεγξε τα ψηφία ή άφησέ το κενό.') : null;
      const publisher = text(ctx.body.publisher, 150);
      const existing = isbn ? one('SELECT id FROM books WHERE isbn = ?', isbn)
        : one('SELECT id FROM books WHERE work = ? AND publisher = ?', workKey(title, author), publisher);
      if (existing) fail(409, 'Αυτή η έκδοση υπάρχει ήδη στον κατάλογο. Αναζήτησέ τη για να τη βρεις.');
      const year = whole(ctx.body.editionYear);
      if (year !== null && (year < 1450 || year > new Date().getFullYear() + 1)) fail(400, 'Το έτος έκδοσης δεν είναι σωστό.');
      const cover = typeof ctx.body.cover === 'string' && ctx.body.cover ? ctx.body.cover : null;
      if (cover && (cover.length > 400_000 || !/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(cover))) fail(400, 'Η εικόνα του εξωφύλλου δεν μπορεί να αποθηκευτεί.');
      const id = insertBook(db, { title, author, isbn, publisher, editionYear: year, cover, source: 'reader', addedBy: user.id,
        genre: GENRES.includes(ctx.body.genre) ? ctx.body.genre : '', era: Object.hasOwn(ERA_BY_ID, ctx.body.era) ? ctx.body.era : null,
        place: text(ctx.body.place, 80), description: text(ctx.body.description, 800) });
      return { id };
    },

    'GET /api/books/:id'(ctx) {
      const { id, work } = needBook(ctx.params.id);
      const book = one(`SELECT ${BOOK}, b.description, ${STATS}, (SELECT COUNT(*) FROM marks m WHERE m.book_id = b.id AND m.status = 'want') AS wanted,
        (SELECT COUNT(*) FROM marks m WHERE m.book_id = b.id AND m.recommend = 1) AS recommended,
        (SELECT COUNT(*) FROM marks m WHERE m.book_id = b.id AND m.status = 'read' AND m.heard = 1) AS listeners FROM books b WHERE b.id = ?`, id);
      const spread = Array(10).fill(0);
      for (const r of all('SELECT rating, COUNT(*) AS n FROM marks WHERE book_id = ? AND rating IS NOT NULL GROUP BY rating', id)) spread[r.rating - 1] = r.n;
      return {
        book, shops: shopsFor(book), spread,
        mine: ctx.user ? one('SELECT status, rating, review, spoiler, recommend, times, heard FROM marks WHERE book_id = ? AND user_id = ?', id, ctx.user.id) ?? null : null,
        reviews: activity("m.book_id = ? AND m.status = 'read'", [id], ctx.user, 50),
        rooms: all('SELECT r.id, r.kind, r.name FROM book_rooms br JOIN rooms r ON r.id = br.room_id WHERE br.book_id = ? ORDER BY r.kind, r.id', id),
        editions: all(`SELECT ${BOOK} FROM books b WHERE b.work = ? AND b.id <> ? LIMIT 12`, work, id),
        sightings: all(`SELECT s.id, s.place, s.city, s.created_at AS at, ${PERSON} FROM sightings s JOIN users u ON u.id = s.user_id
          WHERE s.book_id = ? ORDER BY s.created_at DESC LIMIT 20`, id),
      };
    },

    /** Όταν λείπει το είδος, το συμπληρώνουν οι αναγνώστες. */
    'POST /api/books/:id/genre'(ctx) {
      needUser(ctx);
      const book = needBook(ctx.params.id);
      if (book.genre) fail(409, 'Το είδος έχει ήδη συμπληρωθεί.');
      if (!GENRES.includes(ctx.body.genre)) fail(400, 'Διάλεξε είδος.');
      run('UPDATE books SET genre = ? WHERE id = ?', ctx.body.genre, book.id);
      return { ok: true };
    },

    /** Όταν ένα βιβλίο δεν έχει εποχή, οι αναγνώστες μπορούν να το βάλουν στο χρονοδιάγραμμα. */
    'POST /api/books/:id/era'(ctx) {
      needUser(ctx);
      const book = needBook(ctx.params.id);
      if (book.era) fail(409, 'Το βιβλίο είναι ήδη στο χρονοδιάγραμμα.');
      if (!Object.hasOwn(ERA_BY_ID, ctx.body.era)) fail(400, 'Διάλεξε εποχή.');
      run('UPDATE books SET era = ? WHERE id = ?', ctx.body.era, book.id);
      return { ok: true };
    },

    'PUT /api/books/:id/mark'(ctx) {
      const user = needUser(ctx);
      const book = needBook(ctx.params.id);
      const { status } = ctx.body;
      if (status === null) { run('DELETE FROM marks WHERE user_id = ? AND book_id = ?', user.id, book.id); return { mine: null, visited: visited(user.id) }; }
      if (status !== 'read' && status !== 'want') fail(400, 'Άγνωστη επιλογή.');
      const rating = ctx.body.rating == null ? null : whole(ctx.body.rating);
      if (ctx.body.rating != null && (rating === null || rating < 1 || rating > 10)) fail(400, 'Ο βαθμός είναι από 1 έως 10.');
      const times = ctx.body.times == null ? 1 : whole(ctx.body.times);
      if (times === null || times < 1 || times > 99) fail(400, 'Οι φορές είναι από 1 έως 99.');
      const read = status === 'read';
      run(`INSERT INTO marks (user_id, book_id, status, rating, review, spoiler, recommend, updated_at, read_at, times, heard) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (user_id, book_id) DO UPDATE SET status = excluded.status, rating = excluded.rating, review = excluded.review,
          spoiler = excluded.spoiler, recommend = excluded.recommend, updated_at = excluded.updated_at, times = excluded.times, heard = excluded.heard,
          read_at = CASE excluded.status WHEN 'read' THEN COALESCE(marks.read_at, excluded.read_at) END`,
        user.id, book.id, status, read ? rating : null, read ? text(ctx.body.review, 4000) : '', read && ctx.body.spoiler ? 1 : 0, read && ctx.body.recommend ? 1 : 0, Date.now(), read ? Date.now() : null, read ? times : 1, read && ctx.body.heard ? 1 : 0);
      return { mine: one('SELECT status, rating, review, spoiler, recommend, times, heard FROM marks WHERE book_id = ? AND user_id = ?', book.id, user.id), visited: visited(user.id),
        arrived: read ? arrivals(db, user.id) : [] };
    },

    'POST /api/books/:id/sightings'(ctx) {
      const user = needUser(ctx);
      const book = needBook(ctx.params.id);
      const place = text(ctx.body.place, 80) || fail(400, 'Γράψε το βιβλιοπωλείο ή τη βιβλιοθήκη.');
      run('INSERT INTO sightings (book_id, user_id, place, city, created_at) VALUES (?, ?, ?, ?, ?)', book.id, user.id, place, text(ctx.body.city, 60), Date.now());
      return { ok: true };
    },
    'DELETE /api/sightings/:id'(ctx) {
      run('DELETE FROM sightings WHERE id = ? AND user_id = ?', whole(ctx.params.id) ?? -1, needUser(ctx).id);
      return { ok: true };
    },

    'PUT /api/reviews/:id/like'(ctx) {
      const user = needUser(ctx);
      const mark = one('SELECT id FROM marks WHERE id = ?', whole(ctx.params.id) ?? -1) ?? fail(404, 'Αυτή η κριτική δεν υπάρχει πια.');
      if (ctx.body.on) run('INSERT OR IGNORE INTO likes VALUES (?, ?)', user.id, mark.id);
      else run('DELETE FROM likes WHERE user_id = ? AND mark_id = ?', user.id, mark.id);
      return { likes: one('SELECT COUNT(*) AS n FROM likes WHERE mark_id = ?', mark.id).n, liked: ctx.body.on ? 1 : 0 };
    },

    'GET /api/readers'(ctx) {
      const me = ctx.user?.id ?? 0;
      const q = text(ctx.query.get('q'), 60);
      const c = q ? searchClause(q, 'u.search') : { sql: '1', params: [] };
      const match = me ? matches(me) : new Map();
      const readers = all(`SELECT ${PERSON}, u.bio,
          (SELECT COUNT(*) FROM marks m WHERE m.user_id = u.id AND m.status = 'read') AS books,
          (SELECT COUNT(*) FROM follows f WHERE f.followed_id = u.id) AS followers,
          EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.followed_id = u.id) AS following
        FROM users u WHERE ${c.sql} AND u.id <> ? ORDER BY followers DESC, books DESC LIMIT 200`, me, ...c.params, me)
        .map((r) => ({ ...r, match: match.get(r.userId) ?? null }));
      readers.sort((a, b) => (b.match?.percent ?? -1) - (a.match?.percent ?? -1));
      return { readers: readers.slice(0, 60).map((r) => ({ ...r, visited: visited(r.userId) })) };
    },

    'GET /api/readers/:username'(ctx) {
      const u = needReader(ctx.params.username);
      const me = ctx.user?.id ?? 0;
      const people = (sql) => all(sql, u.id);
      return {
        reader: publicUser(u), visited: visited(u.id),
        marks: activity('m.user_id = ?', [u.id], ctx.user, 1000),
        followers: people(`SELECT ${PERSON} FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followed_id = ?`),
        following: people(`SELECT ${PERSON} FROM follows f JOIN users u ON u.id = f.followed_id WHERE f.follower_id = ?`),
        isMe: me === u.id,
        iFollow: Boolean(one('SELECT 1 FROM follows WHERE follower_id = ? AND followed_id = ?', me, u.id)),
        iBlock: Boolean(one('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', me, u.id)),
        match: me && me !== u.id ? matches(me).get(u.id) ?? null : null,
      };
    },

    'PUT /api/readers/:username/follow'(ctx) {
      const me = needUser(ctx);
      const u = needReader(ctx.params.username);
      if (u.id === me.id) fail(400, 'Δεν μπορείς να ακολουθήσεις τον εαυτό σου.');
      if (ctx.body.on && one('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', me.id, u.id)) fail(400, 'Έχεις αποκλείσει αυτόν τον αναγνώστη.');
      if (ctx.body.on) run('INSERT OR IGNORE INTO follows VALUES (?, ?)', me.id, u.id);
      else run('DELETE FROM follows WHERE follower_id = ? AND followed_id = ?', me.id, u.id);
      return { iFollow: Boolean(ctx.body.on) };
    },

    /** Αποκλεισμός: κρύβει τα μηνύματά του σε όλα τα chat και σταματά το ακολούθημα και από τις δύο πλευρές. */
    'PUT /api/readers/:username/block'(ctx) {
      const me = needUser(ctx);
      const u = needReader(ctx.params.username);
      if (u.id === me.id) fail(400, 'Δεν μπορείς να αποκλείσεις τον εαυτό σου.');
      if (ctx.body.on) {
        run('INSERT OR IGNORE INTO blocks VALUES (?, ?)', me.id, u.id);
        run('DELETE FROM follows WHERE (follower_id = ?1 AND followed_id = ?2) OR (follower_id = ?2 AND followed_id = ?1)', me.id, u.id);
      } else run('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?', me.id, u.id);
      return { iBlock: Boolean(ctx.body.on) };
    },
    'GET /api/blocks'(ctx) { return { readers: all(`SELECT ${PERSON} FROM blocks k JOIN users u ON u.id = k.blocked_id WHERE k.user_id = ? ORDER BY u.name`, needUser(ctx).id) }; },

    /* ---- Chat rooms ---- */
    'GET /api/rooms'(ctx) {
      const me = ctx.user?.id ?? 0;
      const kind = ctx.query.get('kind') === 'publisher' ? 'publisher' : 'author';
      const q = text(ctx.query.get('q'), 60);
      const c = q ? searchClause(q, 'r.search') : { sql: '1', params: [] };
      const ROOM = `r.id, r.kind, r.name, (SELECT COUNT(*) FROM members m WHERE m.room_id = r.id) AS members,
        (SELECT COUNT(*) FROM book_rooms br WHERE br.room_id = r.id) AS books,
        (SELECT MAX(created_at) FROM messages x WHERE x.room_id = r.id AND x.deleted = 0) AS lastAt`;
      return {
        mine: all(`SELECT ${ROOM} FROM rooms r JOIN members me ON me.room_id = r.id AND me.user_id = ? ORDER BY lastAt DESC NULLS LAST, r.name`, me),
        total: one(`SELECT COUNT(*) AS n FROM rooms r WHERE r.kind = ? AND ${c.sql}`, kind, ...c.params).n,
        rooms: all(`SELECT ${ROOM} FROM rooms r WHERE r.kind = ? AND ${c.sql} ORDER BY members DESC, lastAt DESC NULLS LAST, books DESC, r.name LIMIT 60`, kind, ...c.params),
      };
    },
    'GET /api/rooms/:id'(ctx) {
      const room = needRoom(ctx.params.id);
      return {
        room: { id: room.id, kind: room.kind, name: room.name },
        joined: isMember(room.id, ctx.user),
        members: all(`SELECT ${PERSON} FROM members m JOIN users u ON u.id = m.user_id WHERE m.room_id = ? ORDER BY u.name LIMIT 100`, room.id),
        books: all(`SELECT ${BOOK}, ${STATS} FROM book_rooms br JOIN books b ON b.id = br.book_id WHERE br.room_id = ? ORDER BY readers DESC, b.cover IS NULL, b.title LIMIT 100`, room.id),
        ...messagesAfter(room.id, 0, ctx.user),
      };
    },
    'PUT /api/rooms/:id/membership'(ctx) {
      const user = needUser(ctx); const room = needRoom(ctx.params.id);
      if (ctx.body.on) run('INSERT OR IGNORE INTO members VALUES (?, ?)', room.id, user.id);
      else run('DELETE FROM members WHERE room_id = ? AND user_id = ?', room.id, user.id);
      return { joined: Boolean(ctx.body.on) };
    },
    /** Ο browser ρωτά κάθε λίγα δευτερόλεπτα «τι νέο υπάρχει μετά το μήνυμα Χ;». */
    'GET /api/rooms/:id/messages'(ctx) { return messagesAfter(needRoom(ctx.params.id).id, whole(ctx.query.get('after')) ?? 0, ctx.user); },
    'POST /api/rooms/:id/messages'(ctx) {
      const user = needUser(ctx); const room = needRoom(ctx.params.id);
      if (!isMember(room.id, user)) fail(403, 'Μπες πρώτα στο room για να γράψεις.');
      const bookId = whole(ctx.body.bookId);
      if (bookId !== null && !one('SELECT 1 FROM book_rooms WHERE book_id = ? AND room_id = ?', bookId, room.id)) fail(400, 'Αυτό το βιβλίο δεν ανήκει στο room.');
      roomChat.say(room.id, user, ctx.body.body, bookId);
      return messagesAfter(room.id, whole(ctx.body.after) ?? 0, user);
    },
    'DELETE /api/messages/:id'(ctx) { return roomChat.erase(ctx.params.id, needUser(ctx)); },
    'PUT /api/messages/:id/report'(ctx) { return roomChat.report(ctx.params.id, needUser(ctx), Boolean(ctx.body.on)); },

    ...circleRoutes({ db, all, one, run, fail, text, whole, needUser, needBook, BOOK, PERSON, STATS, chat: chat('circle_messages', 'circle_id') }),

    'GET /api/feed'(ctx) {
      const me = needUser(ctx);
      return { items: activity('m.user_id IN (SELECT followed_id FROM follows WHERE follower_id = ?)', [me.id], me, 60) };
    },
  };
}
