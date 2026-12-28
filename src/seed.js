// Γεμίζει μια άδεια βάση με την αρχική βιβλιοθήκη και τους δοκιμαστικούς αναγνώστες.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { SEED_BOOKS } from '../data/seed-books.js';
import { DEMO_READERS, DEMO_FOLLOWS, DEMO_CHAT } from '../data/demo-readers.js';
import { importEditions, insertBook, workKey } from './catalog.js';
import { PUBLISHERS } from '../data/publishers.js';
import { ensureRoom } from './rooms.js';
import { normalize, toLatin, userKey } from './text.js';

// Για όσα βρέθηκαν στο Open Library, κρατάμε και τα στοιχεία μιας πραγματικής έκδοσης (εκδότης, ISBN, εξώφυλλο).
const EDITIONS = JSON.parse(readFileSync(new URL('../data/seed-editions.json', import.meta.url), 'utf8'));
const HOUR = 3_600_000;

export function seed(db, { demo = true } = {}) {
  if (db.prepare('SELECT 1 FROM books LIMIT 1').get()) return;
  db.exec('BEGIN');
  try {
    for (const name of PUBLISHERS) ensureRoom(db, 'publisher', name);
    const idByTitle = new Map();
    for (const [title, author, firstYear, genre, era, place, description] of SEED_BOOKS) {
      const id = insertBook(db, {
        extId: `seed:${workKey(title, author)}`, ...EDITIONS[title], title, author, firstYear, genre, era, place, description, source: 'seed',
      });
      idByTitle.set(title, id);
    }
    importEditions(db);
    if (demo) seedReaders(db, idByTitle);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function seedReaders(db, idByTitle) {
  const now = Date.now();
  const userIds = new Map();
  const addUser = db.prepare(`INSERT INTO users (username, handle, name, bio, city, hue, password, is_demo, search, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`);
  const addMark = db.prepare(`INSERT INTO marks (user_id, book_id, status, rating, review, recommend, updated_at, read_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, CASE ?3 WHEN 'read' THEN ?7 END)`);

  DEMO_READERS.forEach((r, i) => {
    // Τυχαίος «κωδικός» που δεν είναι έγκυρο hash: κανείς δεν μπορεί να συνδεθεί ως δοκιμαστικός.
    const { lastInsertRowid } = addUser.run(r.username, userKey(r.username), r.name, r.bio, r.city, r.hue, randomBytes(16).toString('hex'),
      `${normalize(`${r.name} ${r.username} ${r.city}`)} ${toLatin(`${r.name} ${r.city}`)}`, now - 90 * 24 * HOUR);
    userIds.set(r.username, lastInsertRowid);
    r.marks.forEach(([title, rating, review, recommend], j) => {
      addMark.run(lastInsertRowid, idByTitle.get(title), 'read', rating, review, recommend ? 1 : 0, now - (j * 31 + i * 5 + 2) * HOUR);
    });
    r.want.forEach((title, j) => addMark.run(lastInsertRowid, idByTitle.get(title), 'want', null, '', 0, now - (j * 40 + i * 7 + 9) * HOUR));
  });
  const follow = db.prepare('INSERT INTO follows VALUES (?, ?)');
  for (const [a, b] of DEMO_FOLLOWS) follow.run(userIds.get(a), userIds.get(b));

  const join = db.prepare('INSERT OR IGNORE INTO members VALUES (?, ?)');
  const say = db.prepare('INSERT INTO messages (room_id, user_id, book_id, body, created_at) VALUES (?, ?, ?, ?, ?)');
  DEMO_CHAT.forEach(({ kind, room, lines }, i) => {
    const roomId = ensureRoom(db, kind, room);
    lines.forEach(([username, body, title], j) => {
      join.run(roomId, userIds.get(username));
      say.run(roomId, userIds.get(username), title ? idByTitle.get(title) : null, body, now - (i * 6 + 3) * HOUR + j * 7 * 60_000);
    });
  });
}
