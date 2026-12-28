// Μαζεύει ελληνικές εκδόσεις από το Open Library και γράφει το data/editions.json.
// Χρήση: node scripts/fetch-editions.mjs            (κατεβάζει, με παύση ανάμεσα στα αιτήματα)
//        node scripts/fetch-editions.mjs --from x.json   (μόνο καθάρισμα, από ήδη κατεβασμένη απάντηση)
import { readFileSync, writeFileSync } from 'node:fs';
import { parseOpenLibrary, OL_FIELDS } from '../src/catalog.js';
import { PUBLISHERS } from '../data/publishers.js';
import { publisherKey, publisherName } from '../src/rooms.js';

const WORDS = 'ο η το οι τα του της των στο στη στην και για με από ένα ένας μια δεν που'.split(' ');
const from = process.argv.indexOf('--from');
const docs = new Map();

if (from > 0) {
  for (const d of JSON.parse(readFileSync(process.argv[from + 1], 'utf8'))) docs.set(d.key, d);
} else {
  for (const q of [...PUBLISHERS.map((p) => `publisher:(${p})`), ...WORDS.map((w) => `title:(${w})`)]) {
    const params = new URLSearchParams({ q: `${q} language:gre`, fields: OL_FIELDS, lang: 'el', limit: '1000' });
    const res = await fetch(`https://openlibrary.org/search.json?${params}`, { headers: { 'User-Agent': 'Readtrip/1.0 (student project)' } });
    if (res.ok) for (const d of (await res.json()).docs) docs.set(d.key, d);
    console.log(q, res.status, docs.size);
    await new Promise((r) => setTimeout(r, 1200));
  }
}

const greek = /[α-ωάέήίόύώ]{2}/i;
const accents = /[άέήίόύώΆΈΉΊΌΎΏ]/;
// Κρατάμε μόνο γνωστούς ελληνικούς εκδοτικούς οίκους, για να μένουν έξω αυτοεκδόσεις και αυτόματες μεταφράσεις.
const known = new Map(PUBLISHERS.map((p) => [publisherKey(p), p]));
const skipTitle = /συνταγ|μαγειρικ|telemarketing|\[|λαμπραντορ/i;
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n));

const books = [];
const seen = new Set();
for (const b of parseOpenLibrary({ docs: [...docs.values()] })) {
  const parts = decode(b.title).split(/\s+\/\s+/);
  b.title = (parts.find((p) => greek.test(p)) ?? parts[0]).replace(/[\s:.]+$/, '').trim();
  const authorParts = decode(b.author).split(/\s+\/\s+/);
  b.author = (authorParts.find((p) => greek.test(p)) ?? authorParts[0]).split(',').map((a) => a.trim()).filter((a) => a && !/\d|\(|ekdoseis|\[/i.test(a)).slice(0, 2).join(', ');
  if (/project gutenberg/i.test(b.publisher)) continue;
  b.publisher = known.get(publisherKey(publisherName(b.publisher.split('/')[0].replace(/["'()]/g, ''))));
  if (!greek.test(b.title) || skipTitle.test(b.title) || !b.author || !b.publisher || /&/.test(b.author + b.title)) continue;
  if (!b.cover && !accents.test(b.title)) continue;
  if (b.editionYear && b.editionYear < 1945) continue;
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  b.title = capital(b.title);
  // «καρακάσης κώστας» → «Κώστας Καρακάσης»
  if (b.author === b.author.toLowerCase()) b.author = b.author.split(' ').filter((w) => w.length > 2).reverse().map(capital).join(' ');
  if (!b.author) continue;
  const key = `${b.title}|${b.author}`.toLowerCase();
  if (seen.has(key)) continue;
  seen.add(key);
  delete b.source;
  books.push(b);
}
books.sort((a, b) => a.title.localeCompare(b.title, 'el'));
writeFileSync(new URL('../data/editions.json', import.meta.url), `[\n${books.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`);
console.log(`${books.length} εκδόσεις, ${books.filter((b) => b.cover).length} με εξώφυλλο`);
