// Ο server του Readtrip: σερβίρει τις σελίδες και απαντά στα αιτήματα /api. Δεν χρειάζεται καμία εξωτερική βιβλιοθήκη.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './src/db.js';
import { seed } from './src/seed.js';
import { createApi, ApiError } from './src/api.js';
import { createOpenLibrary, fillEras } from './src/catalog.js';
import { userFromToken } from './src/auth.js';
import { APP_NAME } from './public/js/config.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = join(ROOT, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm', '.aac': 'audio/aac' };
const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob: https://covers.openlibrary.org https://archive.org https://*.archive.org; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export function createApp({ dbFile = ':memory:', demo = true, openLibrary = createOpenLibrary() } = {}) {
  const db = openDatabase(dbFile);
  seed(db, { demo });
  fillEras(db);
  const routes = Object.entries(createApi({ db, openLibrary })).map(([key, handler]) => {
    const [method, path] = key.split(' ');
    return { method, handler, pattern: new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`) };
  });

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://local');
      if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
      else await sendFile(req, res, url.pathname);
    } catch (error) {
      const known = error instanceof ApiError;
      if (!known) console.error(error);
      sendJson(res, known ? error.status : 500, { error: known ? error.message : 'Κάτι πήγε στραβά. Δοκίμασε ξανά.' });
    }
  });
  server.on('close', () => db.close());

  async function handleApi(req, res, url) {
    const path = decode(url.pathname);
    // Πρώτα οι ακριβείς διαδρομές και μετά όσες έχουν μεταβλητό κομμάτι, γιατί δηλώνονται με αυτή τη σειρά.
    const route = routes.find((r) => r.method === req.method && r.pattern.test(path));
    if (!route) throw new ApiError(404, 'Αυτή η διαδρομή δεν υπάρχει.');
    const token = /(?:^|;\s*)session=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
    const ctx = {
      token, user: userFromToken(db, token), query: url.searchParams, params: route.pattern.exec(path).groups ?? {},
      body: req.method === 'GET' ? {} : await readJson(req),
      setSession(session) {
        const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        res.setHeader('Set-Cookie', `session=${session?.token ?? ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${session?.maxAge ?? 0}${secure}`);
      },
    };
    const answer = await route.handler(ctx);
    // Μόνο οι φωτογραφίες προφίλ δεν είναι JSON. Η διεύθυνσή τους αλλάζει όταν αλλάξει η φωτογραφία.
    if (!Buffer.isBuffer(answer)) return sendJson(res, 200, answer);
    res.writeHead(200, { ...SECURITY, 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable' }).end(answer);
  }
  return server;
}

function decode(path) {
  try { return decodeURIComponent(path); } catch { throw new ApiError(400, 'Λάθος διεύθυνση.'); }
}

function sendJson(res, status, data) {
  res.writeHead(status, { ...SECURITY, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  // Μόνο JSON: έτσι μια ξένη σελίδα δεν μπορεί να στείλει φόρμα στο όνομα του χρήστη.
  if (!req.headers['content-type']?.startsWith('application/json')) throw new ApiError(415, 'Περίμενα JSON.');
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 600_000) throw new ApiError(413, 'Τα δεδομένα είναι πολύ μεγάλα.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (body && typeof body === 'object') return body;
  } catch { /* πέφτει στο σφάλμα από κάτω */ }
  throw new ApiError(400, 'Τα δεδομένα δεν διαβάζονται.');
}

async function sendFile(req, res, pathname) {
  const file = normalize(join(PUBLIC, decode(pathname)));
  // Ένα όνομα αναγνώστη μπορεί να έχει τελεία, χωρίς να είναι αρχείο.
  const isAsset = extname(file) !== '' && !pathname.startsWith('/anagnostes/');
  const target = isAsset && file.startsWith(PUBLIC + sep) ? file : join(PUBLIC, 'index.html');
  try {
    let data = await readFile(target);
    if (extname(target) === '.html') data = data.toString().replaceAll('{{APP_NAME}}', APP_NAME);
    res.writeHead(200, { ...SECURITY, 'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream',
      'Cache-Control': extname(target) === '.woff2' ? 'public, max-age=31536000' : 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ERR_INVALID_ARG_VALUE') throw error;
    res.writeHead(404, { ...SECURITY, 'Content-Type': 'text/plain; charset=utf-8' }).end('Δεν βρέθηκε.');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  const dbFile = process.env.DB_FILE || join(ROOT, 'data', 'readtrip.db');
  const server = createApp({ dbFile, demo: process.env.DEMO !== '0' });
  server.on('error', (error) => {
    if (error.code !== 'EADDRINUSE') throw error;
    console.log(`Η θύρα ${port} χρησιμοποιείται ήδη. Αν το ${APP_NAME} τρέχει σε άλλο τερματικό, άνοιξε το http://localhost:${port}`);
    process.exit(1);
  });
  server.listen(port, () => console.log(`${APP_NAME}: http://localhost:${port}`));
}
