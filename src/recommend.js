// Ο αλγόριθμος των προτάσεων. Κάθε αδιάβαστο βιβλίο μαζεύει πόντους, και κάθε πόντος έχει έναν λόγο που τον βλέπει και ο αναγνώστης.
//   +3    του ίδιου συγγραφέα με βιβλίο που του άρεσε (8 και πάνω)
//   +2    το αγάπησε αναγνώστης με παρόμοιο γούστο
//   +1,5  είναι από είδος που συνήθως βαθμολογεί ψηλά
//   έως 1 ο μέσος βαθμός από όλους
import { ERA_BY_ID } from '../public/js/eras.js';

const LIKED = 8;
const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;

const rating = (book) => `Οι αναγνώστες τού δίνουν ${String(book.average).replace('.', ',')} στα 10.`;

/** Ένα βιβλίο στην τύχη, από όσα έχουν εποχή και περιγραφή, ώστε να ξέρει ο αναγνώστης τι του προτείνουμε. */
export function lucky({ candidates, been = null, random = Math.random }) {
  const pool = candidates.filter((b) => b.era && b.description);
  const book = pool[Math.floor(random() * pool.length)];
  if (!book) return null;
  const reasons = ['Βγήκε στην τύχη.'];
  if (been) reasons.push(`${been.has(book.era) ? 'Έχεις ξαναπάει' : 'Δεν έχεις πάει ακόμα'} ${ERA_BY_ID[book.era].to}.`);
  if (book.average) reasons.push(rating(book));
  return { book, reasons };
}

/**
 * mine: όσα διάβασε { title, author, genre, era, rating }. candidates: αδιάβαστα βιβλία με average.
 * fans: Map από id βιβλίου σε { name, demo, percent, rating }, ο πιο ταιριαστός αναγνώστης που το αγάπησε.
 */
export function recommend({ mine, candidates, fans, random = Math.random }) {
  const been = new Set(mine.map((m) => m.era).filter(Boolean));
  const fresh = candidates.filter((b) => b.era && !been.has(b.era));
  const pool = fresh.length ? fresh : candidates;
  if (!pool.length) return null;

  const rated = mine.filter((m) => m.rating);
  const loved = new Map(rated.filter((m) => m.rating >= LIKED).sort((a, b) => a.rating - b.rating).map((m) => [m.author, m]));
  const genres = new Map();
  for (const m of rated) if (m.genre) genres.set(m.genre, [...(genres.get(m.genre) ?? []), m.rating]);

  const scored = pool.map((book) => {
    const why = [];
    const same = loved.get(book.author);
    if (same) why.push([3, `Έβαλες ${same.rating} στο «${same.title}», που έχει τον ίδιο συγγραφέα.`]);
    const fan = fans.get(book.id);
    if (fan) why.push([2, `${fan.name}${fan.demo ? ' (δοκιμαστικό προφίλ)' : ''}: ${fan.rating} στα 10. Έχετε ${fan.percent}% κοινό γούστο.`]);
    const marks = genres.get(book.genre);
    if (marks?.length >= 2 && mean(marks) >= 7.5) why.push([1.5, `Βάζεις ψηλούς βαθμούς σε αυτό το είδος: ${book.genre}.`]);
    if (book.average >= LIKED) why.push([(book.average - 6) / 4, rating(book)]);
    // Λίγη τύχη, ώστε οι ισοβαθμίες να μη βγάζουν πάντα το ίδιο βιβλίο.
    return { book, reasons: why.map(([, text]) => text).slice(0, 2), score: why.reduce((sum, [points]) => sum + points, 0) + random() * 0.4 };
  });
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  const { era } = best.book;
  return { book: best.book, reasons: [...(fresh.length ? [`Δεν έχεις πάει ακόμα ${ERA_BY_ID[era].to}.`] : ['Έχεις πάει ήδη σε όλες τις εποχές που έχουμε.']), ...best.reasons] };
}
