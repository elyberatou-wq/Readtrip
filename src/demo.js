// Στήνει από την αρχή τον λογαριασμό του παραδείγματος, ώστε ό,τι κι αν πατήσει ένας επισκέπτης, ο επόμενος να τον βρει γεμάτο.
import { randomBytes } from 'node:crypto';
import { DEMO_ACCOUNT as D } from '../data/demo-account.js';
import { newCode } from './circles.js';
import { normalize, toLatin, userKey } from './text.js';

const DAY = 86_400_000;

export function resetDemo(db, now = Date.now()) {
  const one = (sql, ...params) => db.prepare(sql).get(...params);
  const run = (sql, ...params) => db.prepare(sql).run(...params);
  const bookId = (title) => one("SELECT id FROM books WHERE title = ? AND source = 'seed'", title).id;
  const readerId = (username) => one('SELECT id FROM users WHERE username = ? AND is_demo = 1', username).id;

  db.exec('BEGIN');
  try {
    const search = `${normalize(`${D.name} ${D.username} ${D.city}`)} ${toLatin(`${D.name} ${D.city}`)}`;
    // Ο κωδικός δεν είναι έγκυρο hash: μπαίνει κανείς μόνο από το κουμπί.
    run(`INSERT INTO users (username, handle, name, password, is_demo, search, created_at) VALUES (?, ?, ?, ?, 1, ?, ?) ON CONFLICT DO NOTHING`,
      D.username, userKey(D.username), D.name, randomBytes(16).toString('hex'), search, now - 500 * DAY);
    const me = readerId(D.username);
    run('UPDATE users SET name = ?, bio = ?, city = ?, hue = ?, search = ? WHERE id = ?', D.name, D.bio, D.city, D.hue, search, me);
    for (const [table, column] of [['marks', 'user_id'], ['likes', 'user_id'], ['follows', 'follower_id'], ['follows', 'followed_id'], ['members', 'user_id'],
      ['messages', 'user_id'], ['sightings', 'user_id'], ['circle_messages', 'user_id'], ['circle_members', 'user_id'], ['blocks', 'user_id'], ['blocks', 'blocked_id'], ['reports', 'user_id']]) run(`DELETE FROM ${table} WHERE ${column} = ?`, me);
    run('DELETE FROM circles WHERE demo = 1 OR id NOT IN (SELECT circle_id FROM circle_members)');

    // Οι αναγνώσεις απλώνονται στη χρονιά που δείχνει πρώτη η ανασκόπηση: τον Γενάρη και τον Φλεβάρη είναι η περσινή.
    const today = new Date(now);
    const early = today.getMonth() < 2;
    const year = today.getFullYear() - (early ? 1 : 0);
    const from = new Date(year, 0, 4, 18).getTime();
    const to = Math.min(new Date(year, 11, 20, 18).getTime(), now - DAY);
    const read = db.prepare(`INSERT INTO marks (user_id, book_id, status, rating, review, recommend, updated_at, read_at, times, heard) VALUES (?1, ?2, 'read', ?3, ?4, ?5, ?6, ?6, ?7, ?8)`);
    const add = ([title, rating, times, review, recommend], at) => read.run(me, bookId(title), rating, review, recommend ? 1 : 0, Math.round(at), times, D.heard.includes(title) ? 1 : 0);
    D.year.forEach((entry, i) => add(entry, from + ((to - from) * i) / (D.year.length - 1)));
    D.before.forEach((entry, i) => add(entry, from - (40 + 45 * i) * DAY));
    add(D.recent, now - DAY);
    D.want.forEach((title, i) => run("INSERT INTO marks (user_id, book_id, status, updated_at) VALUES (?, ?, 'want', ?)", me, bookId(title), now - (i + 2) * DAY));
    for (const name of D.follows) run('INSERT INTO follows VALUES (?, ?)', me, readerId(name));

    const { lastInsertRowid: circle } = run('INSERT INTO circles (name, code, stop_book, demo, created_at) VALUES (?, ?, ?, 1, ?)', D.circle.name, newCode(), bookId(D.circle.stop), now - 200 * DAY);
    for (const name of [...D.circle.members, D.username]) run('INSERT INTO circle_members VALUES (?, ?)', circle, readerId(name));
    D.circle.lines.forEach(([who, body, title], i) => run('INSERT INTO circle_messages (circle_id, user_id, book_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
      circle, readerId(who), title ? bookId(title) : null, body, now - 5 * 3_600_000 + i * 6 * 60_000));
    db.exec('COMMIT');
    return me;
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}
