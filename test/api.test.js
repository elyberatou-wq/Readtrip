import { recommend, lucky } from '../src/recommend.js';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';
import { normalize, toLatin, cleanIsbn } from '../src/text.js';
import { parseOpenLibrary } from '../src/catalog.js';
import { publisherKey, publisherName } from '../src/rooms.js';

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
  assert.deepEqual(saved.mine, { status: 'read', rating: 9, review: 'Υπέροχο', spoiler: 0, recommend: 1, times: 1 });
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
