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
