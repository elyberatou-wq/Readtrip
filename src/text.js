// Βοηθητικά για ελληνικό κείμενο, ώστε η αναζήτηση να μη νοιάζεται
// για τόνους, κεφαλαία, τελικό ς ή greeklish.

/** «Ο Καπετάν Μιχάλης» → «ο καπεταν μιχαλησ» */
export function normalize(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// Ελληνικά γράμματα που μοιάζουν με λατινικά: το «ΑΝΝΑ» γράφεται ίδιο και στα δύο αλφάβητα.
const LOOKALIKES = { α: 'a', β: 'b', ε: 'e', ζ: 'z', η: 'h', ι: 'i', κ: 'k', μ: 'm', ν: 'n', ο: 'o', ρ: 'p', τ: 't', υ: 'y', χ: 'x' };

/**
 * Το κλειδί ενός ονόματος χρήστη. Όσα ονόματα διαφέρουν μόνο σε τόνους, κεφαλαία ή αλφάβητο έχουν το ίδιο κλειδί,
 * οπότε κανείς δεν μπορεί να παραστήσει κάποιον άλλο: «Μαρία» = «ΜΑΡΙΑ» = «μαρια»
 */
export function userKey(text = '') {
  return String(text).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').replace(/\s+/g, ' ').trim()
    .replace(/[α-ω]/g, (c) => LOOKALIKES[c] ?? c);
}

const PAIRS = [
  ['ου', 'u'], ['αι', 'e'], ['ει', 'i'], ['οι', 'i'], ['αυ', 'av'], ['ευ', 'ev'],
  ['μπ', 'b'], ['ντ', 'nt'], ['γκ', 'g'], ['γγ', 'g'],
];
const LETTERS = {
  α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm',
  ν: 'n', ξ: 'ks', ο: 'o', π: 'p', ρ: 'r', σ: 's', τ: 't', υ: 'i', φ: 'f', χ: 'h', ψ: 'ps', ω: 'o',
};

/** Φέρνει ελληνικά και greeklish στην ίδια λατινική μορφή: «Ζορμπάς» και «zorbas» → «zorbas» */
export function toLatin(text) {
  // Οι βιβλιοθήκες γράφουν το η ως ē και το ω ως ō: «Kastaniōtēs».
  let s = normalize(String(text ?? '').normalize('NFC').replace(/ē/gi, 'i').replace(/ō/gi, 'o'));
  for (const [from, to] of PAIRS) s = s.replaceAll(from, to);
  s = s.replace(/[α-ω]/g, (c) => LETTERS[c] ?? c);
  return s
    .replaceAll('ou', 'u').replaceAll('ei', 'i').replaceAll('oi', 'i').replaceAll('ai', 'e')
    .replaceAll('ch', 'h').replaceAll('ph', 'f').replaceAll('mp', 'b').replaceAll('x', 'ks')
    .replaceAll('y', 'i').replaceAll('w', 'o').replace(/(\p{L})\1/gu, '$1');
}

/** Κρατά μόνο τα ψηφία ενός ISBN και επιστρέφει null αν δεν είναι έγκυρο. */
export function cleanIsbn(value = '') {
  const s = String(value).replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(s)) {
    const sum = [...s].reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0);
    return sum % 10 === 0 ? s : null;
  }
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = [...s].reduce((acc, d, i) => acc + (d === 'X' ? 10 : Number(d)) * (10 - i), 0);
    return sum % 11 === 0 ? s : null;
  }
  return null;
}
