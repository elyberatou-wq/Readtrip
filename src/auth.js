// Λογαριασμοί και συνδέσεις. Οι κωδικοί δεν αποθηκεύονται ποτέ όπως είναι:
// κρατάμε μόνο ένα «αποτύπωμα» (scrypt hash) με τυχαίο αλάτι.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const SESSION_MS = 1000 * 60 * 60 * 24 * 30;
const sha = (s) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function checkPassword(password, stored) {
  const [salt, key] = stored.split(':');
  if (!key) return false;
  const candidate = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(candidate, Buffer.from(key, 'hex'));
}

export function createSession(db, userId) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(token), userId, Date.now() + SESSION_MS);
  return { token, maxAge: SESSION_MS / 1000 };
}

export function userFromToken(db, token) {
  if (!token) return null;
  return db.prepare(`
    SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(token), Date.now()) ?? null;
}

export function endSession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
}

/** Απλό όριο προσπαθειών: 10 αποτυχίες ανά 10 λεπτά για κάθε όνομα χρήστη. */
export function createLimiter(max = 10, windowMs = 600_000) {
  const hits = new Map();
  return {
    blocked(key) {
      const recent = (hits.get(key) ?? []).filter((t) => t > Date.now() - windowMs);
      recent.length ? hits.set(key, recent) : hits.delete(key);
      return recent.length >= max;
    },
    fail(key) { hits.set(key, [...(hits.get(key) ?? []), Date.now()]); },
    clear(key) { hits.delete(key); },
  };
}
