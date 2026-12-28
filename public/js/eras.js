// Οι στάσεις του χρονοδιαγράμματος, από την αρχαιότητα ως το μέλλον. Τις χρησιμοποιούν και ο server και ο browser.
// name: τίτλος, short: ετικέτα κάτω από την μπάρα, to: πώς λέγεται μετά το «ταξίδεψες».
const decades = Array.from({ length: 13 }, (_, i) => 1900 + i * 10);
export const ERAS = [
  { id: 'ancient', name: 'Αρχαιότητα', short: 'Αρχαιότητα', to: 'στην αρχαιότητα' },
  { id: 'middle', name: 'Βυζάντιο και Μεσαίωνας', short: 'Μεσαίωνας', to: 'στον Μεσαίωνα' },
  { id: '1500', name: '1500 έως 1799', short: '1500', to: 'στα χρόνια από το 1500 ως το 1799' },
  { id: '1800', name: '1800 έως 1849', short: '1800', to: 'στις αρχές του 19ου αιώνα' },
  { id: '1850', name: '1850 έως 1899', short: '1850', to: 'στα τέλη του 19ου αιώνα' },
  ...decades.map((d) => ({ id: String(d), name: `Δεκαετία του ${d}`, short: String(d), to: `στο ${d}`, decade: true })),
  { id: 'future', name: 'Μέλλον', short: 'Μέλλον', to: 'στο μέλλον' },
];
export const ERA_BY_ID = Object.fromEntries(ERAS.map((e) => [e.id, e]));
