// Η βάση δεδομένων: ένα αρχείο SQLite, χωρίς εγκατάσταση τίποτα επιπλέον.
import { DatabaseSync } from 'node:sqlite';
import { userKey } from './text.js';

export function openDatabase(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY,
      username   TEXT NOT NULL UNIQUE,
      handle     TEXT, -- το όνομα χωρίς τόνους και κεφαλαία: πρέπει να είναι μοναδικό
      name       TEXT NOT NULL,
      bio        TEXT NOT NULL DEFAULT '',
      city       TEXT NOT NULL DEFAULT '',
      hue        INTEGER NOT NULL DEFAULT 0,
      photo      INTEGER, -- πότε μπήκε η φωτογραφία, ή κενό αν δεν έχει
      password   TEXT NOT NULL,
      is_demo    INTEGER NOT NULL DEFAULT 0,
      search     TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    -- Χωριστά από τους χρήστες, για να μη διαβάζεται η εικόνα σε κάθε αίτημα.
    CREATE TABLE IF NOT EXISTS photos (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data    BLOB NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    -- Κάθε γραμμή είναι μία ΕΚΔΟΣΗ. Το work ενώνει εκδόσεις του ίδιου έργου.
    CREATE TABLE IF NOT EXISTS books (
      id           INTEGER PRIMARY KEY,
      ext_id       TEXT UNIQUE,
      work         TEXT NOT NULL,
      title        TEXT NOT NULL,
      author       TEXT NOT NULL,
      genre        TEXT NOT NULL DEFAULT '',
      first_year   INTEGER,
      publisher    TEXT NOT NULL DEFAULT '',
      edition_year INTEGER,
      isbn         TEXT,
      cover        TEXT,
      era          TEXT,
      place        TEXT NOT NULL DEFAULT '',
      description  TEXT NOT NULL DEFAULT '',
      source       TEXT NOT NULL,
      added_by     INTEGER REFERENCES users(id) ON DELETE SET NULL,
      search       TEXT NOT NULL,
      created_at   INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS books_work ON books(work);
    CREATE INDEX IF NOT EXISTS books_era ON books(era);

    -- Η σχέση ενός αναγνώστη με ένα βιβλίο: το διάβασε ή το έχει στη λίστα του.
    CREATE TABLE IF NOT EXISTS marks (
      id         INTEGER PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      status     TEXT NOT NULL CHECK (status IN ('read', 'want')),
      rating     INTEGER CHECK (rating BETWEEN 1 AND 10),
      review     TEXT NOT NULL DEFAULT '',
      spoiler    INTEGER NOT NULL DEFAULT 0,
      recommend  INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      read_at    INTEGER, -- πότε μπήκε στα διαβασμένα: η ημερομηνία της σφραγίδας
      times      INTEGER NOT NULL DEFAULT 1, -- πόσες φορές το διάβασε
      heard      INTEGER NOT NULL DEFAULT 0, -- 1 όταν το άκουσε σε audiobook. Μετράει όπως το διάβασμα
      UNIQUE (user_id, book_id)
    );
    CREATE INDEX IF NOT EXISTS marks_book ON marks(book_id);

    CREATE TABLE IF NOT EXISTS likes (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mark_id INTEGER NOT NULL REFERENCES marks(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, mark_id)
    );

    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      followed_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (follower_id, followed_id),
      CHECK (follower_id <> followed_id)
    );

    -- «Το είδα εδώ»: πού βρήκε κάποιος αναγνώστης το βιβλίο.
    CREATE TABLE IF NOT EXISTS sightings (
      id         INTEGER PRIMARY KEY,
      book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      place      TEXT NOT NULL,
      city       TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    -- Chat rooms: ένα για κάθε συγγραφέα και κάθε εκδοτικό οίκο. Φτιάχνονται μόνα τους όταν μπαίνει βιβλίο.
    CREATE TABLE IF NOT EXISTS rooms (
      id     INTEGER PRIMARY KEY,
      kind   TEXT NOT NULL CHECK (kind IN ('author', 'publisher')),
      key    TEXT NOT NULL,
      name   TEXT NOT NULL,
      search TEXT NOT NULL,
      UNIQUE (kind, key)
    );
    CREATE TABLE IF NOT EXISTS book_rooms (
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      PRIMARY KEY (book_id, room_id)
    );
    CREATE INDEX IF NOT EXISTS book_rooms_room ON book_rooms(room_id);
    CREATE TABLE IF NOT EXISTS members (
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (room_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id    INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    INTEGER REFERENCES books(id) ON DELETE SET NULL,
      body       TEXT NOT NULL,
      deleted    INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS messages_room ON messages(room_id, id);

    -- Παρέες: ιδιωτικές ομάδες με κοινό διαβατήριο, κοινό επόμενο σταθμό (stop_book) και δικό τους chat.
    CREATE TABLE IF NOT EXISTS circles (
      id         INTEGER PRIMARY KEY,
      name       TEXT NOT NULL,
      code       TEXT NOT NULL UNIQUE, -- ο κωδικός της πρόσκλησης
      stop_book  INTEGER REFERENCES books(id) ON DELETE SET NULL,
      demo       INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS circle_members (
      circle_id INTEGER NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
      user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (circle_id, user_id)
    );
    -- Οι σταθμοί όπου έφτασαν όλα τα μέλη μαζί.
    CREATE TABLE IF NOT EXISTS circle_stops (
      circle_id INTEGER NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
      book_id   INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      done_at   INTEGER NOT NULL,
      PRIMARY KEY (circle_id, book_id)
    );
    CREATE TABLE IF NOT EXISTS circle_messages (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      circle_id  INTEGER NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id    INTEGER REFERENCES books(id) ON DELETE SET NULL,
      body       TEXT NOT NULL,
      deleted    INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS circle_messages_circle ON circle_messages(circle_id, id);

    -- Αποκλεισμός: ο user_id δεν βλέπει στα chat τα μηνύματα του blocked_id.
    CREATE TABLE IF NOT EXISTS blocks (
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, blocked_id),
      CHECK (user_id <> blocked_id)
    );
    -- Αναφορές μηνυμάτων. place: σε ποιον πίνακα είναι το μήνυμα (messages ή circle_messages).
    CREATE TABLE IF NOT EXISTS reports (
      place      TEXT NOT NULL,
      message_id INTEGER NOT NULL,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (place, message_id, user_id)
    );
  `);
  // Στήλες που προστέθηκαν αργότερα: τις βάζουμε και στις παλιότερες βάσεις.
  const has = new Set(db.prepare('PRAGMA table_info(marks)').all().map((c) => c.name));
  if (!has.has('times')) db.exec('ALTER TABLE marks ADD COLUMN times INTEGER NOT NULL DEFAULT 1');
  if (!has.has('heard')) db.exec('ALTER TABLE marks ADD COLUMN heard INTEGER NOT NULL DEFAULT 0');
  if (!has.has('read_at')) {
    db.exec("ALTER TABLE marks ADD COLUMN read_at INTEGER; UPDATE marks SET read_at = updated_at WHERE status = 'read'");
  }
  const user = new Set(db.prepare('PRAGMA table_info(users)').all().map((c) => c.name));
  if (!user.has('photo')) db.exec('ALTER TABLE users ADD COLUMN photo INTEGER');
  if (!user.has('handle')) {
    db.exec('ALTER TABLE users ADD COLUMN handle TEXT');
    for (const u of db.prepare('SELECT id, username FROM users').all()) db.prepare('UPDATE users SET handle = ? WHERE id = ?').run(userKey(u.username), u.id);
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_handle ON users(handle)');
  // Ο παλιός λογαριασμός παραδείγματος και η παρέα του δεν υπάρχουν πια.
  db.exec("DELETE FROM users WHERE username = 'paradeigma' AND is_demo = 1; DELETE FROM circles WHERE demo = 1");
  return db;
}
