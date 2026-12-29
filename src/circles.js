// Παρέες: μια ιδιωτική ομάδα αναγνωστών που γεμίζει μαζί ένα κοινό διαβατήριο.
// Μπαίνει κανείς μόνο με πρόσκληση. Ό,τι διάβασε κάθε μέλος μετράει και για την παρέα.
import { randomInt } from 'node:crypto';

const MAX_MEMBERS = 30;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // χωρίς I, L, O, 0, 1, που μπερδεύονται όταν τα διαβάζεις σε κάποιον
export const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');

/** Έχουν διαβάσει όλα τα μέλη αυτό το βιβλίο, σε οποιαδήποτε έκδοση; */
const allRead = (db, circleId, bookId) => db.prepare(`SELECT COUNT(*) AS waiting FROM circle_members c WHERE c.circle_id = ? AND NOT EXISTS (
  SELECT 1 FROM marks m JOIN books b ON b.id = m.book_id WHERE m.user_id = c.user_id AND m.status = 'read' AND b.work = (SELECT work FROM books WHERE id = ?))`)
  .get(circleId, bookId).waiting === 0;

/** Αν όλα τα μέλη διάβασαν τον κοινό σταθμό, ο σταθμός κλείνει. Επιστρέφει true τη στιγμή που γίνεται. */
function settle(db, circle) {
  if (!circle.stop_book || !allRead(db, circle.id, circle.stop_book)) return false;
  db.prepare('INSERT OR IGNORE INTO circle_stops VALUES (?, ?, ?)').run(circle.id, circle.stop_book, Date.now());
  db.prepare('UPDATE circles SET stop_book = NULL WHERE id = ?').run(circle.id);
  return true;
}

/** Σε ποιες παρέες του αναγνώστη έφτασαν μόλις όλοι στον κοινό σταθμό. */
export const arrivals = (db, userId) => db.prepare('SELECT c.* FROM circles c JOIN circle_members m ON m.circle_id = c.id WHERE m.user_id = ?').all(userId)
  .filter((c) => settle(db, c)).map((c) => ({ id: c.id, name: c.name }));

export function circleRoutes({ db, all, one, run, fail, text, whole, needUser, needBook, BOOK, PERSON, STATS, chat }) {
  const isMember = (id, user) => Boolean(one('SELECT 1 FROM circle_members WHERE circle_id = ? AND user_id = ?', id, user.id));
  /** Ίδια απάντηση για «δεν υπάρχει» και «δεν είσαι μέλος», για να μη μαθαίνει κανείς ποιες παρέες υπάρχουν. */
  const needCircle = (ctx) => {
    const user = needUser(ctx);
    const circle = one('SELECT * FROM circles WHERE id = ?', whole(ctx.params.id) ?? -1);
    return circle && isMember(circle.id, user) ? circle : fail(404, 'Αυτή η παρέα δεν υπάρχει ή δεν είσαι μέλος της.');
  };
  const byCode = (code) => one('SELECT * FROM circles WHERE code = ?', text(code, 20).toUpperCase().replace(/[\s-]/g, '')) ?? fail(404, 'Δεν βρέθηκε παρέα με αυτή την πρόσκληση.');
  const membersOf = (id) => all(`SELECT ${PERSON} FROM circle_members c JOIN users u ON u.id = c.user_id WHERE c.circle_id = ? ORDER BY c.rowid`, id);
  const readsOf = (id) => all(`SELECT ${BOOK}, b.work, m.user_id AS userId, m.rating, m.read_at AS readAt, m.heard FROM circle_members c
    JOIN marks m ON m.user_id = c.user_id AND m.status = 'read' JOIN books b ON b.id = m.book_id WHERE c.circle_id = ? ORDER BY m.read_at`, id);
  const eraCounts = (reads) => {
    const works = new Map(reads.filter((r) => r.era).map((r) => [r.work, r.era]));
    const visited = {};
    for (const era of works.values()) visited[era] = (visited[era] ?? 0) + 1;
    return visited;
  };

  return {
    'GET /api/circles'(ctx) {
      const user = needUser(ctx);
      return {
        circles: all('SELECT c.id, c.name, c.stop_book AS stop FROM circles c JOIN circle_members m ON m.circle_id = c.id WHERE m.user_id = ? ORDER BY c.created_at DESC', user.id)
          .map((c) => ({ ...c, stop: c.stop && one('SELECT title FROM books WHERE id = ?', c.stop).title, members: membersOf(c.id), visited: eraCounts(readsOf(c.id)) })),
      };
    },
    'POST /api/circles'(ctx) {
      const user = needUser(ctx);
      const name = text(ctx.body.name, 50) || fail(400, 'Δώσε ένα όνομα στην παρέα.');
      const { lastInsertRowid: id } = run('INSERT INTO circles (name, code, created_at) VALUES (?, ?, ?)', name, newCode(), Date.now());
      run('INSERT INTO circle_members VALUES (?, ?)', id, user.id);
      return { id: Number(id) };
    },
    'GET /api/circles/:id'(ctx) {
      const { id } = needCircle(ctx);
      settle(db, needCircle(ctx)); // π.χ. έφυγε το τελευταίο μέλος που δεν το είχε διαβάσει
      const circle = one('SELECT * FROM circles WHERE id = ?', id);
      const members = membersOf(id);
      const reads = readsOf(id);
      const names = new Map(members.map((m) => [m.userId, m.name]));
      // Το κοινό διαβατήριο έχει μία σφραγίδα για κάθε έργο, με όσους το διάβασαν.
      const works = new Map();
      for (const { work, userId, rating, readAt, heard, ...book } of reads) {
        const seen = works.get(work) ?? { ...book, status: 'read', readAt, who: [] };
        if (!seen.who.some((w) => w.userId === userId)) seen.who.push({ userId, name: names.get(userId), rating, readAt, heard });
        seen.heard = seen.who.every((w) => w.heard) ? 1 : 0; // τα ακουστικά μπαίνουν όταν το άκουσαν όλοι
        works.set(work, seen);
      }
      const stop = circle.stop_book && one(`SELECT ${BOOK}, b.work, b.description, ${STATS} FROM books b WHERE b.id = ?`, circle.stop_book);
      return {
        circle: { id, name: circle.name, code: circle.code, since: circle.created_at, demo: circle.demo },
        members: members.map((m) => ({ ...m, visited: eraCounts(reads.filter((r) => r.userId === m.userId)), books: new Set(reads.filter((r) => r.userId === m.userId).map((r) => r.work)).size })),
        visited: eraCounts(reads),
        marks: [...works.values()],
        stop: stop ? { ...stop, readBy: [...new Set(reads.filter((r) => r.work === stop.work).map((r) => r.userId))] } : null,
        done: all(`SELECT ${BOOK}, s.done_at AS doneAt FROM circle_stops s JOIN books b ON b.id = s.book_id WHERE s.circle_id = ? ORDER BY s.done_at DESC`, id),
        ...chat.after(id, 0, ctx.user),
      };
    },
    /** Όποιος έχει την πρόσκληση βλέπει μόνο το όνομα και τα μέλη, για να αποφασίσει αν θα μπει. */
    'GET /api/invites/:code'(ctx) {
      const c = byCode(ctx.params.code);
      return { id: c.id, name: c.name, members: membersOf(c.id), joined: Boolean(ctx.user && isMember(c.id, ctx.user)) };
    },
    'PUT /api/invites/:code'(ctx) {
      const user = needUser(ctx);
      const c = byCode(ctx.params.code);
      if (!isMember(c.id, user) && membersOf(c.id).length >= MAX_MEMBERS) fail(409, `Η παρέα έχει ήδη ${MAX_MEMBERS} μέλη.`);
      run('INSERT OR IGNORE INTO circle_members VALUES (?, ?)', c.id, user.id);
      return { id: c.id };
    },
    'DELETE /api/circles/:id/membership'(ctx) {
      const { id } = needCircle(ctx);
      run('DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?', id, ctx.user.id);
      if (!membersOf(id).length) run('DELETE FROM circles WHERE id = ?', id);
      return { ok: true };
    },

    /** Πρόταση για τον επόμενο κοινό σταθμό: εποχή όπου δεν πήγε κανείς, βιβλίο που δεν διάβασε κανείς. */
    'GET /api/circles/:id/suggestion'(ctx) {
      const { id } = needCircle(ctx);
      const skip = new Set(String(ctx.query.get('not') ?? '').split(',').map(Number));
      const reads = readsOf(id);
      const works = new Set(reads.map((r) => r.work));
      const been = eraCounts(reads);
      const free = all(`SELECT ${BOOK}, b.work, b.description, ${STATS} FROM books b WHERE b.era IS NOT NULL AND b.description <> ''`).filter((b) => !works.has(b.work) && !skip.has(b.id));
      const fresh = free.filter((b) => !been[b.era]);
      const pool = fresh.length ? fresh : free;
      return { book: pool[randomInt(Math.max(pool.length, 1))] ?? null, fresh: fresh.length > 0 };
    },
    'PUT /api/circles/:id/stop'(ctx) {
      const circle = needCircle(ctx);
      const book = ctx.body.bookId == null ? null : needBook(ctx.body.bookId);
      if (book && allRead(db, circle.id, book.id)) fail(400, 'Αυτό το έχετε διαβάσει ήδη όλοι. Διάλεξε κάποιο άλλο.');
      run('UPDATE circles SET stop_book = ? WHERE id = ?', book?.id ?? null, circle.id);
      return { ok: true };
    },

    'GET /api/circles/:id/messages'(ctx) { return chat.after(needCircle(ctx).id, whole(ctx.query.get('after')) ?? 0, ctx.user); },
    'POST /api/circles/:id/messages'(ctx) {
      const { id } = needCircle(ctx);
      const bookId = whole(ctx.body.bookId);
      if (bookId !== null) needBook(bookId);
      chat.say(id, ctx.user, ctx.body.body, bookId);
      return chat.after(id, whole(ctx.body.after) ?? 0, ctx.user);
    },
    'DELETE /api/circle-messages/:id'(ctx) { return chat.erase(ctx.params.id, needUser(ctx)); },
    'PUT /api/circle-messages/:id/report'(ctx) { return chat.report(ctx.params.id, needUser(ctx), Boolean(ctx.body.on), isMember); },
  };
}
