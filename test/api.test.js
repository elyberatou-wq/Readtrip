import { recommend, lucky } from '../src/recommend.js';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { normalize, toLatin, cleanIsbn } from '../src/text.js';
import { parseOpenLibrary, fillEras } from '../src/catalog.js';
import { publisherKey, publisherName } from '../src/rooms.js';
import { openDatabase } from '../src/db.js';
import { seed } from '../src/seed.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SEED_BOOKS } from '../data/seed-books.js';
import { SAME_EDITION, OTHER_EDITION, DIGITAL } from '../data/shops.js';
import { MOODS } from '../data/moods.js';
import { HELP } from '../data/help.js';
import { BOOK_ERAS } from '../data/book-eras.js';

const DOC = { title: 'Zorba', author_name: ['Νίκος Καζαντζάκης'], first_publish_year: 1946, editions: { docs: [{
  key: '/books/OL1M', title: 'Ζορμπάς', language: ['gre'], cover_i: 42, isbn: ['960000000X', '9789600000009'], publisher: ['Δοκιμή'], publish_date: ['Μάιος 1981'] }] } };
const ENGLISH = { title: 'Zorba', editions: { docs: [{ key: '/books/OL2M', title: 'Zorba', language: ['eng'] }] } };

let server; let base; let online = async () => parseOpenLibrary({ docs: [DOC, ENGLISH] });
before(async () => {
  server = createApp({ openLibrary: (q) => online(q) });
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { cookie, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, ...(await res.json()) };
  };
}
async function member(username) {
  const call = client();
  const r = await call('POST', '/api/signup', { username, name: username, password: 'mystikos-kodikos' });
  assert.equal(r.status, 200);
  return call;
}
const find = async (call, q) => (await call('GET', `/api/books?q=${encodeURIComponent(q)}`)).books;

test('κείμενο: τόνοι, greeklish και ISBN', () => {
  assert.equal(normalize('Ο Καπετάν Μιχάλης'), 'ο καπεταν μιχαλησ');
  assert.equal(toLatin('Μιχάλης'), toLatin('michalis'));
  assert.equal(cleanIsbn('978-0-306-40615-7'), '9780306406157');
  assert.equal(cleanIsbn('9780306406158'), null);
});

test('αναζήτηση χωρίς τόνους και με greeklish', async () => {
  const call = client();
  for (const q of ['ζορμπα', 'Ζορμπάς', 'ΖΟΡΜΠΆ', 'zorba', 'kazantzakis zorba']) assert.match((await find(call, q))[0].title, /Ζορμπά/, q);
  assert.equal((await find(call, 'orwell'))[0].author, 'Τζορτζ Όργουελ');
  assert.equal((await find(call, 'δενυπαρχειτιποτα')).length, 0);
});

test('η ζωντανή αναζήτηση κρατά μόνο ελληνικές εκδόσεις και δεν τις διπλογράφει', async () => {
  const call = client();
  const first = await call('GET', '/api/books/online?q=zorba');
  const second = await call('GET', '/api/books/online?q=zorba');
  assert.equal(first.books.length, 1);
  assert.equal(first.books[0].id, second.books[0].id);
  assert.equal(first.books[0].publisher, 'Δοκιμή');
  assert.equal(first.books[0].editionYear, 1981);
  assert.match(first.books[0].cover, /42-L\.jpg$/);
  const old = online; online = async () => { throw new Error('κάτω'); };
  assert.equal((await call('GET', '/api/books/online?q=zorba')).status, 502);
  online = old;
});

test('λογαριασμός: εγγραφή, λάθος κωδικός, αποσύνδεση', async () => {
  const call = await member('maria');
  assert.equal((await call('GET', '/api/me')).user.username, 'maria');
  assert.equal((await client()('POST', '/api/signup', { username: 'maria', name: 'Μ', password: '12345678' })).status, 409);
  assert.equal((await client()('POST', '/api/login', { username: 'maria', password: 'lathos' })).status, 401);
  assert.equal((await client()('POST', '/api/login', { username: 'danai', password: '' })).status, 401);
  await call('POST', '/api/logout', {});
  assert.equal((await call('GET', '/api/me')).user, null);
  assert.equal((await call('POST', '/api/login', { username: 'Maria', password: 'mystikos-kodikos' })).status, 200);
});

test('ονόματα χρήστη στα ελληνικά, μοναδικά χωρίς να μετρούν τόνοι και κεφαλαία', async () => {
  const signup = (username) => client()('POST', '/api/signup', { username, name: 'Δοκιμή', password: 'mystikos-kodikos' });
  const made = await signup('  Ευρυδίκη  Λ. ');
  assert.equal(made.user.username, 'Ευρυδίκη Λ.');
  for (const same of ['ευρυδικη λ.', 'ΕΥΡΥΔΊΚΗ Λ.', 'Eυρυδίκη Λ.']) assert.equal((await signup(same)).status, 409, same);
  for (const bad of ['α', '..', 'α/β', '<b>', 'α'.repeat(31)]) assert.equal((await signup(bad)).status, 400, bad);
  assert.equal((await client()('POST', '/api/login', { username: 'ευρυδικη λ.', password: 'mystikos-kodikos' })).status, 200);
  assert.equal((await client()('GET', `/api/readers/${encodeURIComponent('Ευρυδίκη Λ.')}`)).reader.username, 'Ευρυδίκη Λ.');
});

test('διάβασμα, βαθμός, κριτική, ταξίδι στον χρόνο και αφαίρεση', async () => {
  const call = await member('kostas');
  const [book] = await find(call, 'μεγαλη χιμαιρα');
  assert.equal((await client()('PUT', `/api/books/${book.id}/mark`, { status: 'read' })).status, 401);
  assert.equal((await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 11 })).status, 400);
  const saved = await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 9, review: ' Υπέροχο ', recommend: true });
  assert.deepEqual(saved.mine, { status: 'read', rating: 9, review: 'Υπέροχο', spoiler: 0, recommend: 1, times: 1, heard: 0 });
  assert.equal((await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', heard: 1 })).mine.heard, 1);
  assert.equal((await call('GET', `/api/books/${book.id}`)).book.listeners, 1);
  assert.equal((await call('PUT', `/api/books/${book.id}/mark`, { status: 'want', heard: 1 })).mine.heard, 0);
  assert.equal((await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 9, times: 3 })).mine.times, 3);
  assert.equal((await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', times: 0 })).status, 400);
  assert.equal((await call('GET', '/api/readers/kostas')).marks[0].times, 3);
  await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 9 });
  assert.equal(saved.visited['1930'], 1);
  const page = await call('GET', `/api/books/${book.id}`);
  assert.equal(page.book.average, 9);
  assert.equal(page.reviews[0].username, 'kostas');
  const moved = await call('PUT', `/api/books/${book.id}/mark`, { status: 'want', rating: 9 });
  assert.equal(moved.mine.rating, null);
  assert.equal((await call('PUT', `/api/books/${book.id}/mark`, { status: null })).mine, null);
});

test('ακολουθώ, ροή, ταίριασμα και καρδιές', async () => {
  const a = await member('anna'); const b = await member('petros');
  for (const [title, x, y] of [['ο ζητιανος', 8, 8], ['η λυγερη', 6, 7]]) {
    const [book] = await find(a, title);
    await a('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: x });
    await b('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: y, review: 'Ωραίο' });
  }
  assert.equal((await a('GET', '/api/feed')).items.length, 0);
  await a('PUT', '/api/readers/petros/follow', { on: true });
  const { items } = await a('GET', '/api/feed');
  assert.equal(items.length, 2);
  const profile = await a('GET', '/api/readers/petros');
  assert.deepEqual(profile.match, { common: 2, percent: 90 });
  assert.equal(profile.followers[0].username, 'anna');
  assert.equal((await a('PUT', `/api/reviews/${items[0].markId}/like`, { on: true })).likes, 1);
  assert.equal((await a('PUT', `/api/reviews/${items[0].markId}/like`, { on: true })).likes, 1);
  assert.equal((await a('PUT', `/api/reviews/${items[0].markId}/like`, { on: false })).likes, 0);
  assert.equal((await a('PUT', '/api/readers/anna/follow', { on: true })).status, 400);
  assert.equal((await a('GET', '/api/readers?q=petros')).readers[0].match.percent, 90);
});

test('προσθήκη βιβλίου, εποχή και «το είδα εδώ»', async () => {
  const call = await member('eleni');
  const body = { title: 'Δοκιμαστικό βιβλίο', author: 'Κάποια Συγγραφέας', publisher: 'Εκδόσεις Δοκιμή', isbn: '978-0-306-40615-7' };
  const { id } = await call('POST', '/api/books', body);
  assert.equal((await call('POST', '/api/books', body)).status, 409);
  assert.equal((await call('POST', '/api/books', { ...body, isbn: '123' })).status, 400);
  assert.equal((await call('POST', '/api/books', { title: 'Χ', author: 'Ψ', cover: 'javascript:alert(1)' })).status, 400);
  assert.equal((await call('POST', `/api/books/${id}/era`, { era: '2020' })).status, 200);
  assert.equal((await call('POST', `/api/books/${id}/era`, { era: '1990' })).status, 409);
  await call('POST', `/api/books/${id}/sightings`, { place: 'Δημοτική Βιβλιοθήκη', city: 'Ξάνθη' });
  const page = await call('GET', `/api/books/${id}`);
  assert.equal(page.book.era, '2020');
  assert.equal(page.sightings[0].place, 'Δημοτική Βιβλιοθήκη');
  await (await member('allos'))('DELETE', `/api/sightings/${page.sightings[0].id}`, {});
  assert.equal((await call('GET', `/api/books/${id}`)).sightings.length, 1);
  await call('DELETE', `/api/sightings/${page.sightings[0].id}`, {});
  assert.equal((await call('GET', `/api/books/${id}`)).sightings.length, 0);
});

test('πρόταση μόνο για εποχές που δεν έχει επισκεφτεί ο αναγνώστης', async () => {
  const call = await member('nefeli');
  const first = (await call('GET', '/api/suggestion')).suggestion;
  assert.equal(first.era, '1920');
  await call('PUT', `/api/books/${first.id}/mark`, { status: 'read' });
  assert.notEqual((await call('GET', '/api/suggestion')).suggestion.era, '1920');
  assert.equal((await call('GET', '/api/suggestion?era=1920')).suggestion, null);
  assert.equal((await call('GET', '/api/suggestion?era=1950')).suggestion.era, '1950');
});

test('chat rooms: συγγραφείς, εκδότες, εγγραφή, μηνύματα', async () => {
  assert.equal(publisherKey('Εκδόσεις Ψυχογιός Α.Ε.'), publisherKey('Psichogios'));
  assert.equal(publisherName('Εκδόσεις Καστανιώτη'), 'Καστανιώτης');
  const a = await member('thaleia'); const b = await member('fanis');
  const [room] = (await a('GET', '/api/rooms?kind=publisher&q=psichogios')).rooms;
  assert.equal(room.name, 'Ψυχογιός');
  assert.equal((await a('GET', '/api/rooms?q=karagatsis')).rooms[0].name, 'Μ. Καραγάτσης');
  assert.equal((await a('POST', `/api/rooms/${room.id}/messages`, { body: 'γεια' })).status, 403);
  for (const c of [a, b]) await c('PUT', `/api/rooms/${room.id}/membership`, { on: true });
  const last = (await b('GET', `/api/rooms/${room.id}`)).messages.at(-1).id;
  await a('POST', `/api/rooms/${room.id}/messages`, { body: 'Καλησπέρα!' });
  const news = (await b('GET', `/api/rooms/${room.id}/messages?after=${last}`)).messages;
  assert.deepEqual(news.map((m) => [m.username, m.body]), [['thaleia', 'Καλησπέρα!']]);
  assert.equal((await b('DELETE', `/api/messages/${news[0].id}`, {})).status, 404);
  await a('DELETE', `/api/messages/${news[0].id}`, {});
  const later = await b('GET', `/api/rooms/${room.id}/messages?after=${last}`);
  assert.equal(later.messages.length, 0);
  assert.ok(later.deleted.includes(news[0].id));
  assert.equal((await a('POST', `/api/rooms/${room.id}/messages`, { body: 'x', bookId: 1 })).status, 400);
});

test('σελίδες, άγνωστα αρχεία και άγνωστα βιβλία', async () => {
  assert.match(await (await fetch(`${base}/vivlia/1`)).text(), /<!doctype html>/i);
  assert.equal((await fetch(`${base}/../package.json`)).status, 404);
  assert.equal((await fetch(`${base}/%2e%2e%2fpackage.json`)).headers.get('content-type').includes('json'), false);
  assert.equal((await client()('GET', '/api/books/999999')).status, 404);
});

test('η σφραγίδα κρατά την ημερομηνία που διαβάστηκε το βιβλίο', async () => {
  const call = await member('ioanna');
  const [book] = await find(call, 'μεγαλη χιμαιρα');
  const stamp = async () => (await call('GET', '/api/readers/ioanna')).marks[0].readAt;
  await call('PUT', `/api/books/${book.id}/mark`, { status: 'want' });
  assert.equal(await stamp(), null);
  await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 7 });
  const first = await stamp();
  assert.ok(first > 0);
  await new Promise((done) => setTimeout(done, 5));
  await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 9 });
  assert.equal(await stamp(), first);
});

test('προτάσεις: αδιάβαστο βιβλίο από νέα εποχή, με λόγο', async () => {
  const call = await member('danae2');
  const [read] = await find(call, 'γαληνη');
  await call('PUT', `/api/books/${read.id}/mark`, { status: 'read', rating: 9 });
  const { book, reasons } = await call('GET', '/api/recommend?mode=new');
  assert.ok(book.era && book.era !== read.era);
  assert.match(reasons[0], /Δεν έχεις πάει ακόμα/);
  const next = await call('GET', `/api/recommend?mode=new&not=${book.id}`);
  assert.notEqual(next.book.id, book.id);
  assert.ok((await client()('GET', '/api/recommend')).book.id);
});

test('ο αλγόριθμος προτιμά συγγραφέα που άρεσε στον αναγνώστη', () => {
  const mine = [{ title: 'Α', author: 'Χ', genre: 'Ποίηση', era: '1920', rating: 9 }];
  const candidates = [{ id: 1, author: 'Ψ', era: '1930', average: 10 }, { id: 2, author: 'Χ', era: '1940', average: null }, { id: 3, author: 'Χ', era: '1920', average: 10 }];
  const pick = recommend({ mine, candidates, fans: new Map() });
  assert.equal(pick.book.id, 2);
  assert.match(pick.reasons[1], /Έβαλες 9 στο «Α»/);
  assert.equal(recommend({ mine, candidates: [], fans: new Map() }), null);
});

test('στην τύχη: πάντα με εποχή, περιγραφή και ειλικρινή λόγο', async () => {
  const call = await member('tychi');
  for (let i = 0; i < 15; i += 1) {
    const { book, reasons } = await call('GET', '/api/recommend?mode=random');
    assert.ok(book.era && book.description, book.title);
    assert.equal(reasons[0], 'Βγήκε στην τύχη.');
    assert.match(reasons[1], /^Δεν έχεις πάει ακόμα/);
  }
  const book = { era: '1920', description: 'x', average: null };
  assert.deepEqual(lucky({ candidates: [{ era: null, description: '' }, book], been: new Set(['1920']) }).reasons[1].slice(0, 14), 'Έχεις ξαναπάει');
  assert.equal(lucky({ candidates: [] }), null);
});

test('εποχές: συμπληρώνονται μόνο όπου λείπουν', () => {
  const db = openDatabase(':memory:'); seed(db);
  const [id, era] = Object.entries(BOOK_ERAS)[0];
  db.prepare('UPDATE books SET era = NULL WHERE ext_id = ?').run(id);
  fillEras(db);
  assert.equal(db.prepare('SELECT era FROM books WHERE ext_id = ?').get(id).era, era);
  const other = era === '1920' ? '1930' : '1920'; // ό,τι διάλεξε αναγνώστης μένει
  db.prepare('UPDATE books SET era = ? WHERE ext_id = ?').run(other, id);
  fillEras(db);
  assert.equal(db.prepare('SELECT era FROM books WHERE ext_id = ?').get(id).era, other);
});

test('παρέες: πρόσκληση, ιδιωτικότητα, κοινό διαβατήριο και σταθμός', async () => {
  const a = await member('kleio'); const b = await member('erato'); const stranger = await member('xenos');
  assert.equal((await client()('POST', '/api/circles', { name: 'x' })).status, 401);
  assert.equal((await a('POST', '/api/circles', { name: '  ' })).status, 400);
  const { id } = await a('POST', '/api/circles', { name: 'Η λέσχη μας' });
  const { code } = (await a('GET', `/api/circles/${id}`)).circle;
  assert.equal((await stranger('GET', `/api/circles/${id}`)).status, 404);
  assert.equal((await stranger('GET', `/api/circles/${id}/messages`)).status, 404);
  assert.equal((await stranger('POST', `/api/circles/${id}/messages`, { body: 'γεια' })).status, 404);
  assert.equal((await b('PUT', '/api/invites/ZZZZZZZZ')).status, 404);
  assert.equal((await b('PUT', `/api/invites/${code.toLowerCase()}`)).id, id);
  await b('PUT', `/api/invites/${code}`); // δεύτερο πάτημα δεν βάζει δεύτερο μέλος
  assert.equal((await a('GET', `/api/circles/${id}`)).members.length, 2);

  const [book] = await find(a, 'μεγαλη χιμαιρα');
  assert.equal((await a('PUT', `/api/circles/${id}/stop`, { bookId: book.id })).status, 200);
  assert.deepEqual((await a('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 9 })).arrived, []);
  assert.deepEqual((await b('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 8 })).arrived.map((c) => c.name), ['Η λέσχη μας']);
  const now = await b('GET', `/api/circles/${id}`);
  assert.equal(now.stop, null);
  assert.deepEqual(now.done.map((x) => x.id), [book.id]);
  assert.equal(now.marks.length, 1); // το ίδιο βιβλίο μετρά μία φορά, με δύο ονόματα
  assert.equal(now.marks[0].who.length, 2);
  assert.ok(now.visited[book.era]);

  await a('POST', `/api/circles/${id}/messages`, { body: 'Φτάσαμε!' });
  const [line] = (await b('GET', `/api/circles/${id}/messages?after=0`)).messages.slice(-1);
  assert.equal(line.body, 'Φτάσαμε!');
  assert.equal((await b('DELETE', `/api/circle-messages/${line.id}`)).status, 404);
  await b('DELETE', `/api/circles/${id}/membership`);
  assert.equal((await b('GET', `/api/circles/${id}`)).status, 404);
  assert.equal((await a('GET', `/api/circles/${id}`)).members.length, 1);
});

test('αναφορά και αποκλεισμός στα chat', async () => {
  const [a, b, c, d] = await Promise.all(['grafei', 'vlepei', 'triti', 'tetarti'].map(member));
  const [room] = (await a('GET', '/api/rooms?q=karagatsis')).rooms;
  await a('PUT', `/api/rooms/${room.id}/membership`, { on: true });
  const say = async (body) => (await a('POST', `/api/rooms/${room.id}/messages`, { body })).messages.at(-1).id;
  const sees = async (call, id) => (await call('GET', `/api/rooms/${room.id}`)).messages.some((m) => m.id === id);
  const id = await say('κάτι άσχημο');
  assert.equal((await client()('PUT', `/api/messages/${id}/report`, { on: true })).status, 401);
  assert.equal((await a('PUT', `/api/messages/${id}/report`, { on: true })).status, 400);
  await b('PUT', `/api/messages/${id}/report`, { on: true });
  await b('PUT', `/api/messages/${id}/report`, { on: true }); // δύο φορές από τον ίδιο μετράει μία
  assert.deepEqual([await sees(b, id), await sees(c, id)], [false, true]);
  assert.ok((await b('GET', `/api/rooms/${room.id}/messages?after=${id}`)).deleted.includes(id));
  await b('PUT', `/api/messages/${id}/report`, { on: false });
  assert.equal(await sees(b, id), true);
  for (const call of [b, c, d]) await call('PUT', `/api/messages/${id}/report`, { on: true });
  assert.equal(await sees(client(), id), false); // με τρεις αναφορές κρύβεται από όλους

  const next = await say('καλημέρα');
  await b('PUT', '/api/readers/grafei/follow', { on: true });
  assert.equal((await b('PUT', '/api/readers/grafei/block', { on: true })).iBlock, true);
  assert.deepEqual([await sees(b, next), await sees(c, next)], [false, true]);
  const seen = await b('GET', '/api/readers/grafei');
  assert.deepEqual([seen.iBlock, seen.iFollow], [true, false]);
  assert.equal((await b('PUT', '/api/readers/grafei/follow', { on: true })).status, 400);
  assert.equal((await b('PUT', '/api/readers/vlepei/block', { on: true })).status, 400);
  assert.deepEqual((await b('GET', '/api/blocks')).readers.map((r) => r.username), ['grafei']);
  await b('PUT', '/api/readers/grafei/block', { on: false });
  assert.equal(await sees(b, next), true);

  // Στις παρέες αναφέρει μόνο όποιος είναι μέλος
  const { id: circle } = await a('POST', '/api/circles', { name: 'Κλειστή' });
  const secret = (await a('POST', `/api/circles/${circle}/messages`, { body: 'μυστικό' })).messages.at(-1).id;
  assert.equal((await b('PUT', `/api/circle-messages/${secret}/report`, { on: true })).status, 404);
  await b('PUT', `/api/invites/${(await a('GET', `/api/circles/${circle}`)).circle.code}`);
  await b('PUT', `/api/circle-messages/${secret}/report`, { on: true });
  assert.equal((await b('GET', `/api/circles/${circle}`)).messages.length, 0);
});

test('διαγραφή λογαριασμού: με κωδικό και οριστικά', async () => {
  const call = await member('feygo'); const other = await member('menei');
  const [book] = await find(call, 'μεγαλη χιμαιρα');
  await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 3, review: 'θα σβηστεί' });
  const { id } = await call('POST', '/api/circles', { name: 'Μαζί' });
  const { code } = (await call('GET', `/api/circles/${id}`)).circle;
  await other('PUT', `/api/invites/${code}`);
  assert.equal((await call('DELETE', '/api/me', { password: 'λάθος' })).status, 403);
  assert.equal((await call('GET', '/api/me')).user.username, 'feygo');
  assert.equal((await call('DELETE', '/api/me', { password: 'mystikos-kodikos' })).status, 200);
  assert.equal((await call('GET', '/api/me')).user, null);
  assert.equal((await other('GET', '/api/readers/feygo')).status, 404);
  assert.equal((await other('GET', `/api/circles/${id}`)).members.length, 1);
  assert.equal((await client()('POST', '/api/login', { username: 'feygo', password: 'mystikos-kodikos' })).status, 401);
});

/** Μια κουβέντα με τον βοηθό: κρατά τη μνήμη από απάντηση σε απάντηση, όπως ο browser. */
function talk(call = client(), memory = {}) {
  return async (text) => { const r = await call('POST', '/api/assistant', { text, memory }); assert.equal(r.status, 200, text); memory = r.memory; return { ...r, titles: r.books.map((b) => b.title) }; };
}

test('βοηθός: βρίσκει βιβλία και θυμάται την κουβέντα', async () => {
  const say = talk();
  assert.deepEqual((await say('Θέλω ένα αστυνομικό στην Αθήνα')).titles.sort(), ['Ληξιπρόθεσμα δάνεια', 'Νυχτερινό δελτίο']);
  assert.deepEqual((await say('αλλά στο 2010')).titles, ['Ληξιπρόθεσμα δάνεια']);
  assert.match((await say('πού θα το βρω;')).text, /Δεν βρήκαμε πού υπάρχει τώρα «Ληξιπρόθεσμα δάνεια»/);
  assert.match((await say('και σε audiobook;')).text, /σε audiobook/);
  await say('Η Φόνισσα');
  assert.ok((await say('πού θα το βρω σε audiobook;')).links.some((l) => l.label === 'Bookvoice'));
  const again = talk();
  const first = (await again('κάτι αστείο')).titles; const second = (await again('κι άλλα')).titles;
  assert.equal(new Set([...first, ...second]).size, 6);
  assert.deepEqual((await talk()('kati gia ti Fonissa')).titles, ['Η Φόνισσα']);
  assert.ok((await talk()('βιβλία του Καζαντζάκη')).links.some((l) => l.href.startsWith('/chat/')));
  assert.ok(!(await talk()('κάτι σαν το νησί')).titles.includes('Το νησί'));
});

test('βοηθός: ξέρει την εφαρμογή και λέει όταν δεν ξέρει', async () => {
  for (const [question, href] of [['Πώς φτιάχνω παρέα;', '/parees'], ['πώς ανεβάζω story στο instagram', '/anaskopisi'], ['πώς παίρνω σφραγίδα;', '/taxidi'], ['πώς σβήνω τον λογαριασμό μου', '/rythmiseis'], ['δεν βρίσκω ένα βιβλίο', '/prosthiki']]) {
    assert.ok((await talk()(question)).links.some((l) => l.href === href), question);
  }
  const lost = await talk()('τι καιρό κάνει αύριο;');
  assert.match(lost.text, /δεν το κατάλαβα/); assert.equal(lost.books.length, 0);
  assert.match((await talk()('είσαι AI;')).text, /Δεν είμαι άνθρωπος/);
  assert.ok((await talk()('θέλω να πεθάνω')).links.some((l) => l.href === 'tel:1018'));
  assert.equal((await client()('POST', '/api/assistant', { text: ' ' })).status, 400);
  assert.equal((await client()('POST', '/api/assistant', { text: 'κι άλλα', memory: { wish: { genre: 1, eras: 'x' }, shown: ['x', -1], author: {}, book: 'κ' } })).status, 200);
});

test('βοηθός: δεν προτείνει όσα διάβασες και ξέρει το ταξίδι σου', async () => {
  const call = await member('rotaei');
  assert.match((await talk(client())('πόσα βιβλία έχω διαβάσει;')).text, /συνδεθείς/);
  const [book] = await find(call, 'νυχτερινο δελτιο');
  await call('PUT', `/api/books/${book.id}/mark`, { status: 'read', rating: 9 });
  assert.deepEqual((await talk(call)('αστυνομικό στην Αθήνα')).titles, ['Ληξιπρόθεσμα δάνεια']);
  assert.match((await talk(call)('πόσα βιβλία έχω διαβάσει;')).text, /ένα βιβλίο.*1 από τις 19/);
  assert.match((await talk(call)('πού δεν έχω πάει;')).text, /Σου λείπουν/);
  assert.match((await talk(call)('πες μου για το Νυχτερινό δελτίο')).text, /του έβαλες 9/);
});

test('βοηθός: κάθε διάθεση έχει βιβλία του καταλόγου και κάθε έτοιμη ερώτηση έχει απάντηση', async () => {
  const titles = new Set(SEED_BOOKS.map(([title]) => title));
  for (const [id, mood] of Object.entries(MOODS)) for (const title of mood.books) assert.ok(titles.has(title), `${id}: ${title}`);
  const chips = new Set(HELP.flatMap((t) => t.chips ?? []));
  for (const q of ['Τι μπορείς να κάνεις;', 'Κάτι αστείο', 'πού θα βρω το νησί;', 'το νησί', 'γεια', 'Τι να διαβάσω;', 'τι κάνεις;']) for (const chip of (await talk()(q)).chips) chips.add(chip);
  for (const chip of chips) { const say = talk(); await say('το νησί'); assert.doesNotMatch((await say(chip)).text, /δεν το κατάλαβα/, chip); }
});

test('παλιά βάση: ο λογαριασμός του παραδείγματος και η παρέα του φεύγουν', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'readtrip-')), 'old.db');
  const old = openDatabase(file); seed(old);
  old.exec("INSERT INTO users (username, handle, name, password, is_demo, search, created_at) VALUES ('paradeigma', 'paradeigma', 'Ελένη', 'x', 1, '', 0); INSERT INTO circles (name, code, demo, created_at) VALUES ('Παλιά', 'ABC', 1, 0)");
  old.close();
  const db = openDatabase(file);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE username = 'paradeigma'").get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM circles').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users WHERE is_demo = 1').get().n, 6);
  db.close();
});

test('φωτογραφία προφίλ και bio: μπαίνουν, φαίνονται στους άλλους, αφαιρούνται', async () => {
  const me = await member('foto'); const other = await member('theatis');
  const photo = `data:image/jpeg;base64,${Buffer.from('ffd8ffe000104a464946', 'hex').toString('base64')}`;
  const { user } = await me('PATCH', '/api/me', { name: 'Φωτό', bio: 'Διαβάζω στο τρένο.', photo });
  assert.match(user.photo, /^\/api\/photos\/\d+\?v=\d+$/);
  const image = await fetch(base + user.photo);
  assert.equal(image.headers.get('content-type'), 'image/jpeg');
  assert.equal((await image.arrayBuffer()).byteLength, 10);
  const seen = (await other('GET', '/api/readers')).readers;
  assert.equal(seen.find((r) => r.username === 'foto').photo, user.photo);
  assert.equal(seen.find((r) => r.demo).photo, null);
  assert.equal((await other('GET', '/api/readers/foto')).reader.bio, 'Διαβάζω στο τρένο.');
  assert.equal((await me('PATCH', '/api/me', { name: 'Φωτό' })).user.photo, user.photo, 'χωρίς αλλαγή, μένει');
  for (const bad of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/jpeg;base64,PHN2Zz4=', 7, 'x'.repeat(400_000)]) assert.equal((await me('PATCH', '/api/me', { name: 'Φωτό', photo: bad })).status, 400);
  assert.equal((await me('PATCH', '/api/me', { name: 'Φωτό', photo: null })).user.photo, null);
  assert.equal((await fetch(base + user.photo)).status, 404);
});

test('πού θα το βρω: μόνο ελεγμένες σελίδες του ίδιου του βιβλίου', async () => {
  const call = client();
  const shops = async (q) => (await call('GET', `/api/books/${(await find(call, q))[0].id}`)).shops;
  const none = await shops('Εγώ σκότωσα τον Κέννεντυ'); // εξαντλημένο στην Πολιτεία
  assert.deepEqual([none.print, none.ebook, none.audio], [[], [], []]);
  const fonissa = await shops('Η Φόνισσα');
  assert.match(fonissa.print[0].url, /politeianet\.gr\/el\/products\/\d{13}-alexandros-papadiamadhs-/);
  assert.equal(fonissa.ebook[0].name, 'Ανοικτή Βιβλιοθήκη');
  assert.equal(fonissa.audio.length, 2);
  const db = openDatabase(':memory:'); seed(db);
  const books = db.prepare('SELECT title, author FROM books').all();
  for (const [title, author] of [...OTHER_EDITION, ...DIGITAL]) assert.ok(books.some((b) => b.title === title && b.author === author), `δεν υπάρχει στον κατάλογο: ${title}`);
  assert.equal(new Set(SAME_EDITION).size, SAME_EDITION.length);
  assert.ok(DIGITAL.every(([, , format, , url]) => ['ebook', 'audio'].includes(format) && url.startsWith('https://')));
});
