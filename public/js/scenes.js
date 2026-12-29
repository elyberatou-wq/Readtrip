// Η όψη κάθε εποχής: χρώμα και σχέδιο που θυμίζει την τέχνη της. Φαίνεται στην κορυφή της σελίδας της και στο εφέ της εισόδου.
import { html } from './lib.js';
import { MOTIFS } from './passport.js';

const line = (d, width = 2) => html`<path d="${d}" fill="none" stroke-width="${width}"/>`;
const ring = (x, y, ...sizes) => sizes.map((r) => html`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke-width="2"/>`);
// [φόντο, χρώμα σχεδίου, πλάτος πλακιδίου, ύψος πλακιδίου, σχέδιο]
const LOOKS = {
  ancient: ['#9c3f26', '#6f2616', 48, 48, line('M0 44H44V4H8V32H32V16H20V22', 4)], // μαίανδρος
  middle: ['#6b3049', '#c08a35', 60, 60, [line('M6 60V30a24 24 0 0148 0v30M16 60V32a14 14 0 0128 0v28M30 0v10M25 5h10'), html`<circle cx="0" cy="30" r="2.500" stroke="none"/><circle cx="60" cy="30" r="2.500" stroke="none"/>`]], // καμάρες
  1500: ['#7b4a1b', '#5a3310', 80, 80, [ring(40, 40, 30, 5), line('M40 2l6 32 32 6-32 6-6 32-6-32-32-6 32-6z')]], // ρόδα των ανέμων
  1800: ['#575a22', '#3f4216', 64, 64, line('M32 64C32 44 14 44 14 28M32 64C32 44 50 44 50 28M32 40V8M14 28c-8-4-8-14 0-20 8 6 8 16 0 20zM50 28c-8-4-8-14 0-20 8 6 8 16 0 20z')], // φύλλα
  1850: ['#4b2c1e', '#7a4c30', 56, 56, [ring(28, 28, 20, 13, 4), line('M28 2v12M28 42v12M2 28h12M42 28h12M10 10l8 8M38 38l8 8M46 10l-8 8M18 38l-8 8', 4)]], // γρανάζια
  1900: ['#6d6a2c', '#4d4b1a', 80, 60, line('M0 60C0 30 40 40 40 14c0-14-20-12-18 0 1 7 10 6 10 0M40 60c0-30 40-20 40-46 0-14-20-12-18 0 1 7 10 6 10 0', 3)], // αρ νουβό
  1910: ['#5e3b28', '#7f5638', 40, 40, line('M0 20h40M20 0v40M0 0l40 40M40 0L0 40', 1.6)],
  1920: ['#7a2323', '#d39a3a', 60, 30, [0, 30, 60].map((x) => ring(x, x === 30 ? 30 : 15, 29, 21, 13, 5)).slice(1, 2).concat([ring(0, 45, 29, 21, 13), ring(60, 45, 29, 21, 13), ring(30, 60, 29)])], // βεντάλιες αρ ντεκό
  1930: ['#8f5a12', '#6a4009', 48, 72, line('M24 0v72M0 72L24 24 48 72M0 54L24 6 48 54M0 36L24-12 48 36M0 90L24 42 48 90', 2.4)],
  1940: ['#55402c', '#6f5840', 24, 24, line('M-6 6L6-6M0 24L24 0M18 30L30 18', 5)],
  1950: ['#b8452a', '#8f2f1a', 64, 64, line('M32 6v52M6 32h52M14 14l36 36M50 14L14 50M0-8v16M0 56v16M64-8v16M64 56v16M-8 0H8M-8 64H8M56 0h16M56 64h16', 2.4)], // αστεράκια
  1960: ['#a9632a', '#7f4413', 70, 70, [ring(35, 35, 30, 21, 12), html`<circle cx="35" cy="35" r="5" stroke="none"/>`]], // ομόκεντροι κύκλοι
  1970: ['#8a3a1a', '#dd9a2b', 84, 64, line('M6 64V36a36 36 0 0172 0v28M18 64V38a24 24 0 0148 0v26M30 64V40a12 12 0 0124 0v24', 6)], // καμπύλες ρίγες
  1980: ['#7a2f55', '#e0a03a', 90, 90, line('M8 22l10-12 10 12 10-12 10 12M62 14h18v18H62zM16 74l12-22 12 22zM60 70c6-10 10 8 18-2', 3)], // μέμφις
  1990: ['#7d5a14', '#e0b25c', 90, 90, [line('M10 20c8-14 12 12 20-2s12 10 18-2M58 66c8-14 10 10 20-2M70 14l8 8M20 60l-6 12', 4), html`<circle cx="66" cy="38" r="5" stroke="none"/><circle cx="36" cy="80" r="4" stroke="none"/>`]],
  2000: ['#8a4a2c', '#6a3219', 40, 40, html`<path d="M0 0h10v10H0zM20 0h10v10H20zM10 20h10v10H10zM30 30h10v10H30zM30 10h10v10H30z" stroke="none"/>`], // εικονοστοιχεία
  2010: ['#66591c', '#4b4110', 56, 48, line('M0 48L28 0l28 48zM14 24h28M28 48L14 24M28 48l14-24')],
  2020: ['#8c3b32', '#6a251f', 28, 28, html`<circle cx="14" cy="14" r="3.500" stroke="none"/>`],
  future: ['#43233f', '#d9a24a', 130, 130, [ring(65, 65, 44), html`<circle cx="109" cy="65" r="5" stroke="none"/><path d="M20 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM112 108l1.500 5 5 1.500-5 1.500-1.500 5-1.500-5-5-1.500 5-1.500zM65 58l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" stroke="none"/>`]], // τροχιές και άστρα
};

/** Το ζωγραφισμένο φόντο. Το where ξεχωρίζει τα δύο που μπορεί να φαίνονται μαζί: της σελίδας και του εφέ. */
export function scene(era, where) {
  const [ground, ink, w, h, art] = LOOKS[era.id];
  return html`<svg class="scene" aria-hidden="true" width="100%" height="100%"><defs><pattern id="look-${where}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><g fill="${ink}" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">${art}</g></pattern></defs>
    <rect width="100%" height="100%" fill="${ground}"/><rect width="100%" height="100%" fill="url(#look-${where})"/></svg>`;
}
export const eraGround = (era) => LOOKS[era.id][0];
export const motif = (era) => html`<svg class="motif" viewBox="0 0 48 48" aria-hidden="true"><path d="${MOTIFS[era.id]}"/></svg>`;
/** Η κεφαλίδα της σελίδας μιας εποχής. */
export const eraHead = (era, tail) => html`<header class="era-head" style="--ground:${eraGround(era)}">${scene(era, 'page')}<div class="plate">${motif(era)}<h1>${era.name}</h1>${tail}</div></header>`;
