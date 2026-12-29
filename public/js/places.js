// Πού μπορεί να βρει κανείς ένα βιβλίο. Είναι σύνδεσμοι αναζήτησης: η εφαρμογή δεν γνωρίζει αν υπάρχει διαθέσιμο αντίτυπο.
const enc = encodeURIComponent;
export function placesFor(book) {
  const words = `${book.title} ${book.author}`;
  return [
    { name: 'Εθνική Βιβλιοθήκη της Ελλάδος', note: 'Αναζήτηση στον κατάλογό της', url: `https://catalogue.nlg.gr/Search/Results?lookfor=${enc(words)}&type=AllFields` },
    // Η Πολιτεία δεν δέχεται αναζήτηση μέσα από σύνδεσμο, γι' αυτό αντιγράφουμε ό,τι χρειάζεται για επικόλληση.
    { name: 'Βιβλιοπωλείο Πολιτεία', note: 'Αντιγράφεται ο τίτλος για επικόλληση', url: 'https://www.politeianet.gr/el/advanced-search', copy: book.isbn ?? book.title },
    { name: 'Skroutz', note: 'Σύγκριση τιμών σε βιβλιοπωλεία', url: `https://www.skroutz.gr/search?keyphrase=${enc(words)}` },
    { name: 'WorldCat', note: 'Βιβλιοθήκες σε όλο τον κόσμο', url: `https://search.worldcat.org/search?q=${book.isbn ? `bn:${enc(book.isbn)}` : enc(words)}` },
  ];
}
// Τα περισσότερα ηλεκτρονικά καταστήματα δεν δέχονται αναζήτηση μέσα από σύνδεσμο. Εκεί ανοίγει ο κατάλογος και ο τίτλος είναι έτοιμος για επικόλληση.
const openBook = (book, note) => ({ name: 'Ανοικτή Βιβλιοθήκη', note, url: `https://www.openbook.gr/?s=${enc(book.title)}` });
export const ebooksFor = (book) => [
  openBook(book, 'Αναζήτηση σε δωρεάν και νόμιμα e-books'),
  { name: 'Ηλεκτρονικό Αναγνωστήριο', note: 'Δωρεάν e-books από την Εθνική Βιβλιοθήκη, με εγγραφή. Αντιγράφεται ο τίτλος', url: 'https://ereading.nlg.gr/el/all-books-el', copy: book.title },
  { name: 'Google Play Books', note: 'Αναζήτηση σε e-books επί πληρωμή', url: `https://play.google.com/store/search?q=${enc(`${book.title} ${book.author}`)}&c=books` },
];
export const audiobooksFor = (book) => [
  openBook(book, 'Αναζήτηση σε δωρεάν ηχογραφήσεις και e-books'),
  { name: 'Bookvoice', note: 'Κατάλογος επί πληρωμή. Αντιγράφεται ο τίτλος', url: 'https://bookvoice.gr/collections/all-books', copy: book.title },
  { name: 'JukeBooks', note: 'Κατάλογος με συνδρομή. Αντιγράφεται ο τίτλος', url: 'https://jukebooks.gr/audiobooks', copy: book.title },
  { name: 'eVivlio', note: 'Δωρεάν εφαρμογή του Υπουργείου Παιδείας, με κλασικά έργα', url: 'https://evivlio.gov.gr' },
];
