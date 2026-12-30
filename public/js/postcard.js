// Ζωγραφίζει σε canvas τις εικόνες της ανασκόπησης (1080x1920, όσο ένα story) και γράφει το σενάριο για το βίντεό της.
// Όλα γίνονται μέσα στον browser: τίποτα δεν ανεβαίνει στον server.
import { ERAS } from './eras.js';
import { MOTIFS, INKS, TILT } from './passport.js';
import { HEIGHTS, hueOf, initials } from './parts.js';
import { APP_NAME } from './config.js';
import { WORD } from './logo.js';

export const W = 1080;
export const H = 1920;
const INK = '#35190f'; const BRAND = '#7a2323'; const GOLD = '#e2b566'; const CREAM = '#fdf6e9'; const MUTED = '#76533f';
const CLOTH = ['#7a2323', '#575a22', '#a9452a', '#6b3049', '#8f5a12', '#4b2c1e'];
const SERIF = 'Didot, Georgia, serif'; const SANS = 'Neohellenic, sans-serif';

/** Οι γραμματοσειρές πρέπει να έχουν φορτώσει πριν ζωγραφίσουμε, και ελληνικά και λατινικά. */
export const fontsReady = () => Promise.all([...['40px Didot', '40px Neohellenic', '700 40px Neohellenic'].map((f) => document.fonts.load(f, 'Αά1a')), ...Object.keys(ART).map(artReady)]);
/** Οι δύο μορφές του λογοτύπου: ολόκληρη η ετικέτα, και μόνο το σήμα. */
const ART = { logo: null, mark: null };
const artReady = (name) => (ART[name] ??= new Promise((done, fail) => {
  const image = new Image();
  image.onload = () => { ART[name].image = image; done(); };
  image.onerror = () => { ART[name] = null; fail(new Error('Το λογότυπο δεν φορτώθηκε. Δοκίμασε ξανά.')); };
  image.src = `/${name}.svg`;
}));

/* ---------- Βασικά εργαλεία ---------- */
function wrap(ctx, text, max) {
  const lines = []; let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}
/** Γράφει κείμενο σε γραμμές, μικραίνοντάς το ώσπου να χωρέσει. Το y είναι η κορυφή. Επιστρέφει πού τελείωσε. */
function write(ctx, text, x, y, { size, max = 860, lines = 2, font = SERIF, weight = 400, color = INK, align = 'center', lead = 1.16 }) {
  let rows; let s = size;
  for (;; s -= 2) {
    ctx.font = `${weight} ${s}px ${font}`;
    rows = wrap(ctx, text, max);
    if ((rows.length <= lines && rows.every((r) => ctx.measureText(r).width <= max)) || s < size * 0.45) break;
  }
  if (rows.length > lines) rows = [...rows.slice(0, lines - 1), `${rows[lines - 1]}…`];
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  rows.forEach((row, i) => ctx.fillText(row, x, y + s * 0.82 + i * s * lead));
  return y + rows.length * s * lead;
}
function at(ctx, x, y, { turn = 0, scale = 1, alpha = 1 }, paint) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(scale, scale); ctx.globalAlpha *= alpha; paint(); ctx.restore();
}
const box = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

/* ---------- Φόντα ---------- */
function sunny(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f3d3a4'); g.addColorStop(0.78, '#ecb983'); g.addColorStop(1, '#e5a86f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Το φως από το παράθυρο, όπως στην αρχική
  ctx.save(); ctx.transform(1, 0.16, -0.25, 1, 760, -60); ctx.fillStyle = '#ffefca99';
  for (const x of [0, 190]) for (const y of [0, 270, 540]) ctx.fillRect(x, y, 172, 250);
  ctx.restore();
}
function paper(ctx) {
  ctx.fillStyle = '#f7e8cb'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c98a4a1f'; ctx.lineWidth = 2.5;
  for (let r = 30; r < 2400; r += 26) { ctx.beginPath(); ctx.arc(W * 0.2, H * 1.1, r, 0, 7); ctx.stroke(); }
}
function cloth(ctx, color = BRAND) {
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 130, 0);
  g.addColorStop(0, '#0005'); g.addColorStop(0.45, '#fff1'); g.addColorStop(1, '#0000');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 130, H);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6; box(ctx, 64, 64, W - 128, H - 128, 26); ctx.stroke();
  ctx.lineWidth = 2; box(ctx, 80, 80, W - 160, H - 160, 18); ctx.stroke();
}
function plate(ctx, y = 1600) {
  // Μια μικρή λευκή ετικέτα με το ίδιο σχήμα που έχει το πλαίσιο του λογοτύπου
  const label = (gap, r) => {
    const [l, t, right, b] = [W / 2 - 220 + gap, y - 12 + gap, W / 2 + 220 - gap, y + 112 - gap];
    ctx.beginPath(); ctx.moveTo(l + r, t); ctx.lineTo(right - r, t); ctx.arc(right, t, r, Math.PI, Math.PI / 2, true); ctx.lineTo(right, b - r); ctx.arc(right, b, r, -Math.PI / 2, Math.PI, true);
    ctx.lineTo(l + r, b); ctx.arc(l, b, r, 0, -Math.PI / 2, true); ctx.lineTo(l, t + r); ctx.arc(l, t, r, Math.PI / 2, 0, true); ctx.closePath();
  };
  label(0, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#8a1a1a'; ctx.lineWidth = 5; ctx.stroke();
  label(9, 18); ctx.strokeStyle = '#eeb038'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.drawImage(ART.mark.image, W / 2 - 202, y - 2, 104, 104);
  ctx.save(); ctx.translate(W / 2 - 88, y + 17); ctx.scale(WORD.scale(278), WORD.scale(278)); ctx.fillStyle = '#8a1a1a'; ctx.fill(new Path2D(WORD.path)); ctx.restore();
}

/* ---------- Σφραγίδες, εξώφυλλα, ράφι ---------- */
export function stamp(ctx, era, x, y, size, { under = APP_NAME, scale = 1, alpha = 1 } = {}) {
  const i = ERAS.indexOf(era);
  const color = INKS[(i * 5 + 2) % 6];
  at(ctx, x, y, { turn: (TILT[i % TILT.length] * Math.PI) / 180, scale: (size / 160) * scale, alpha: alpha * 0.92 }, () => {
    ctx.translate(-80, -80);
    ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    const thin = () => { ctx.stroke(); ctx.lineWidth = 1.4; };
    const hex = (d) => ctx.stroke(new Path2D(d));
    switch (i % 5) {
      case 0: ctx.beginPath(); ctx.arc(80, 80, 74, 0, 7); thin(); ctx.beginPath(); ctx.arc(80, 80, 68, 0, 7); ctx.stroke(); break;
      case 1: box(ctx, 6, 18, 148, 124, 9); thin(); box(ctx, 12, 24, 136, 112, 5); ctx.stroke(); break;
      case 2: hex('M44 8h72l38 72-38 72H44L6 80z'); ctx.lineWidth = 1.4; hex('M48 15h64l34 65-34 65H48L14 80z'); break;
      case 3: ctx.beginPath(); ctx.ellipse(80, 80, 75, 63, 0, 0, 7); thin(); ctx.beginPath(); ctx.ellipse(80, 80, 69, 57, 0, 0, 7); ctx.stroke(); break;
      default: ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([1, 8]); box(ctx, 8, 8, 144, 144, 3); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1.6; ctx.strokeRect(17, 17, 126, 126);
    }
    ctx.save(); ctx.translate(50, 28); ctx.scale(1.25, 1.25); ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.stroke(new Path2D(MOTIFS[era.id])); ctx.restore();
    write(ctx, era.short, 80, 93, { size: 21, max: 112, lines: 1, color });
    write(ctx, under, 80, 117, { size: 11.5, max: 100, lines: 1, font: SANS, weight: 700, color });
  });
}

/** Το σχεδιασμένο εξώφυλλο, ή το πραγματικό αν ο browser επιτρέπει να μπει σε εικόνα. */
function bookCover(ctx, book, x, y, w, picture) {
  const h = w * 1.5;
  ctx.save(); ctx.translate(x - w / 2, y - h / 2);
  ctx.save(); ctx.shadowColor = '#35190f88'; ctx.shadowBlur = w * 0.09; ctx.shadowOffsetY = w * 0.04;
  ctx.fillStyle = CLOTH[hueOf(book.author)]; box(ctx, 0, 0, w, h, [w * 0.01, w * 0.03, w * 0.03, w * 0.01]); ctx.fill(); ctx.restore();
  if (picture) {
    box(ctx, 0, 0, w, h, [w * 0.01, w * 0.03, w * 0.03, w * 0.01]); ctx.clip();
    const s = Math.max(w / picture.width, h / picture.height);
    ctx.drawImage(picture, (w - picture.width * s) / 2, (h - picture.height * s) / 2, picture.width * s, picture.height * s);
  } else {
    ctx.fillStyle = '#0003'; ctx.fillRect(0, 0, w * 0.05, h);
    ctx.strokeStyle = GOLD; ctx.lineWidth = w * 0.009; box(ctx, w * 0.11, w * 0.07, w * 0.83, h - w * 0.14, w * 0.01); ctx.stroke();
    ctx.fillStyle = '#f8ebd2'; ctx.fillRect(w * 0.17, h * 0.15, w * 0.71, h * 0.46);
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = w * 0.007; ctx.strokeRect(w * 0.195, h * 0.15 + w * 0.025, w * 0.66, h * 0.46 - w * 0.05);
    const end = write(ctx, book.title, w * 0.525, h * 0.215, { size: w * 0.105, max: w * 0.58, lines: 3 });
    write(ctx, book.author, w * 0.525, Math.max(end + w * 0.03, h * 0.45), { size: w * 0.055, max: w * 0.58, lines: 2, font: SANS });
  }
  ctx.restore();
}
/** Το ράφι με τις 19 εποχές. Όσες επισκέφτηκε έχουν χρώμα. shown: πόσες έχουν χρωματιστεί ως τώρα (για το βίντεο). */
function shelf(ctx, eras, y, shown = 99) {
  const left = 80; const each = (W - left * 2) / ERAS.length;
  let n = 0;
  ERAS.forEach((era, i) => {
    const full = 470; const h = (full * HEIGHTS[i]) / 100; const x = left + i * each + 1.5; const w = each - 3;
    const lit = eras.includes(era) && n++ < shown;
    ctx.fillStyle = lit ? CLOTH[(i * 5 + 2) % 6] : '#f6e0bd'; box(ctx, x, y - h, w, h, [5, 5, 0, 0]); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#0003'); g.addColorStop(0.25, '#fff2'); g.addColorStop(0.5, '#0000'); g.addColorStop(1, '#0002');
    ctx.fillStyle = g; ctx.fillRect(x, y - h, w, h);
    ctx.fillStyle = lit ? GOLD : '#c99a63'; for (const dy of [22, 34, h - 36, h - 24]) ctx.fillRect(x, y - h + dy, w, 2.5);
    at(ctx, x + w / 2, y - h / 2, { turn: -Math.PI / 2 }, () => { ctx.font = `30px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = lit ? '#fbeccd' : '#8a6647'; ctx.fillText(era.short, 0, 2); });
  });
  const g = ctx.createLinearGradient(0, y, 0, y + 34); g.addColorStop(0, '#9c5f34'); g.addColorStop(1, '#5f3117');
  ctx.fillStyle = g; ctx.fillRect(0, y, W, 34);
}
function stars(ctx, rating, y, color = GOLD) {
  const star = new Path2D('M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z');
  for (let i = 0; i < 10; i += 1) at(ctx, W / 2 - 5 * 66 + i * 66, y, { scale: 2.75 }, () => { ctx.fillStyle = i < rating ? color : '#fff3'; ctx.fill(star); });
}

/** Τα εξώφυλλα που επιτρέπεται να αντιγραφούν σε εικόνα. Για τα υπόλοιπα μένει το σχεδιασμένο. */
export async function pictures(books) {
  const load = (b) => new Promise((done) => {
    const img = new Image();
    const give = (value) => { clearTimeout(timer); done(value); };
    const timer = setTimeout(() => give(null), 5000);
    if (!b.cover.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => give(img.width > 20 ? [b.id, img] : null); img.onerror = () => give(null);
    img.src = b.cover.startsWith('https:') ? `${b.cover}?default=false` : b.cover;
  });
  return new Map((await Promise.all(books.filter((b) => b.cover).map(load))).filter(Boolean));
}

/* ---------- Οι εικόνες ---------- */
// Δεν γράφουμε αν κάποιος είναι «ο» ή «η»: μιλάμε για το ταξίδι και όχι για τον άνθρωπο.
const MOODS = [
  [['ancient', 'middle'], 'Ένα ταξίδι με σανδάλια, σπαθιά και προφητείες.'], [['1500', '1800', '1850'], 'Ένα ταξίδι με άλογα, κεριά και γράμματα στο χέρι.'],
  [['1900', '1910', '1920', '1930', '1940'], 'Ένα ταξίδι σε ασπρόμαυρες φωτογραφίες.'], [['1950', '1960', '1970'], 'Ένα ταξίδι με τρανζίστορ και σινεμά.'],
  [['1980', '1990'], 'Ένα ταξίδι με κασέτες και τηλέφωνα στον τοίχο.'], [['2000', '2010', '2020'], 'Ένα ταξίδι με το κινητό στην τσέπη.'], [['future'], 'Ένα ταξίδι εκεί που δεν έχει φτάσει κανείς ακόμα.'],
];
const books = (n) => (n === 1 ? 'βιβλίο' : 'βιβλία');
const inEras = (n) => `σε ${n} ${n === 1 ? 'εποχή' : 'διαφορετικές εποχές'}`;

/** s: { period, name, books, eras, top: { era, n }, best, members, pics }. Κάθε εικόνα έχει τίτλο, περιγραφή για αναγνώστες οθόνης και draw. */
export function cards(s) {
  const n = s.books.length; const group = Boolean(s.members);
  const list = [{
    id: 'synopsi', alt: `${s.period}: ${n} ${books(n)}${s.eras.length ? ` ${inEras(s.eras.length)}` : ''}`,
    draw(ctx) {
      sunny(ctx);
      write(ctx, s.period, W / 2, 250, { size: 76, lines: 1, color: BRAND });
      write(ctx, String(n), W / 2, 350, { size: 400, lines: 1, lead: 0.95 });
      write(ctx, `${books(n)} ${group ? 'στο διαβατήριό μας' : 'στο διαβατήριό μου'}`, W / 2, 740, { size: 64, lines: 1 });
      if (s.eras.length) write(ctx, `${group ? 'Ταξιδέψαμε' : 'Ταξίδεψα'} ${inEras(s.eras.length)}${s.heard && !group ? `. ${s.heard === 1 ? 'Το ένα βιβλίο' : `Τα ${s.heard} βιβλία`} τα άκουσα`.replace('βιβλίο τα', 'βιβλίο το') : ''}`, W / 2, 855, { size: 48, lines: 1, font: SANS });
      shelf(ctx, s.eras, 1455);
      write(ctx, s.name, W / 2, 1525, { size: 44, lines: 1 });
      plate(ctx);
    },
  }];
  if (s.eras.length) list.push({
    id: 'sfragides', alt: `Οι σφραγίδες: ${s.eras.map((e) => e.name).join(', ')}`,
    draw(ctx) {
      paper(ctx);
      write(ctx, group ? 'Οι σφραγίδες μας' : 'Οι σφραγίδες μου', W / 2, 240, { size: 92, lines: 1, color: BRAND });
      write(ctx, s.period, W / 2, 350, { size: 46, lines: 1, font: SANS, color: MUTED });
      stampGrid(s).forEach((p) => stamp(ctx, p.era, p.x, p.y, p.size));
      write(ctx, s.name, W / 2, 1525, { size: 44, lines: 1 });
      plate(ctx);
    },
  });
  if (s.best) list.push({
    id: 'agapimeno', alt: `Το αγαπημένο: ${s.best.title}, ${s.best.author}${s.best.rating ? `, ${s.best.rating} στα 10` : ''}`,
    draw(ctx) {
      cloth(ctx);
      write(ctx, group ? 'Το αγαπημένο της παρέας' : 'Το αγαπημένο μου', W / 2, 230, { size: 84, lines: 1, color: '#efc87f' });
      write(ctx, s.period, W / 2, 335, { size: 46, lines: 1, font: SANS, color: CREAM });
      bookCover(ctx, s.best, W / 2, 845, 540, s.pics.get(s.best.id));
      const end = write(ctx, s.best.title, W / 2, 1300, { size: 62, max: 800, lines: 2, color: CREAM });
      write(ctx, s.best.author, W / 2, end + 8, { size: 40, lines: 1, font: SANS, color: '#efd6ab' });
      stars(ctx, Math.round(s.best.rating), 1512);
      plate(ctx, 1630);
    },
  });
  if (s.top) list.push({
    id: 'epoxi', alt: `Πιο πολύ ταξίδεψα εδώ: ${s.top.era.name}, ${s.top.n} ${books(s.top.n)}`,
    draw(ctx) {
      cloth(ctx, INKS[(ERAS.indexOf(s.top.era) * 5 + 2) % 6]);
      write(ctx, group ? 'Πιο πολύ ταξιδέψαμε εδώ' : 'Πιο πολύ ταξίδεψα εδώ', W / 2, 260, { size: 72, lines: 1, color: '#efc87f' });
      at(ctx, W / 2, 720, { scale: 11 }, () => { ctx.translate(-24, -24); ctx.strokeStyle = CREAM; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(MOTIFS[s.top.era.id])); });
      let y = write(ctx, s.top.era.name, W / 2, 1060, { size: 104, lines: 2, color: CREAM });
      y = write(ctx, `${s.top.n} ${books(s.top.n)}`, W / 2, y + 20, { size: 60, lines: 1, font: SANS, color: '#efc87f' });
      write(ctx, MOODS.find(([ids]) => ids.includes(s.top.era.id))[1], W / 2, y + 40, { size: 50, max: 760, lines: 2, color: CREAM });
      plate(ctx, 1630);
    },
  });
  if (group) list.push({
    id: 'parea', alt: `Τι έφερε ο καθένας: ${s.members.map((m) => `${m.name} ${m.n}`).join(', ')}`,
    draw(ctx) {
      paper(ctx);
      write(ctx, s.name, W / 2, 230, { size: 88, lines: 1, color: BRAND });
      write(ctx, s.period, W / 2, 340, { size: 46, lines: 1, font: SANS, color: MUTED });
      const rows = s.members.slice(0, 7); const step = Math.min(190, 1060 / rows.length); const most = Math.max(...rows.map((m) => m.n), 1);
      rows.forEach((m, i) => {
        const y = 470 + (1060 - step * rows.length) / 2 + i * step + step / 2;
        ctx.fillStyle = CLOTH[m.hue]; ctx.beginPath(); ctx.arc(160, y, 54, 0, 7); ctx.fill();
        write(ctx, initials(m.name), 160, y - 20, { size: 42, lines: 1, font: SANS, weight: 700, color: CREAM });
        const face = s.pics.get(m.id);
        if (face) { ctx.save(); ctx.beginPath(); ctx.arc(160, y, 54, 0, 7); ctx.clip(); ctx.drawImage(face, 106, y - 54, 108, 108); ctx.restore(); }
        write(ctx, m.name, 250, y - 62, { size: 48, max: 480, lines: 1, align: 'left' });
        write(ctx, `${m.n} ${books(m.n)}`, 990, y - 56, { size: 40, lines: 1, font: SANS, align: 'right', color: MUTED });
        ctx.fillStyle = '#e8d3b1'; box(ctx, 250, y + 14, 740, 22, 11); ctx.fill();
        if (m.n) { ctx.fillStyle = '#cb6233'; box(ctx, 250, y + 14, Math.max(22, (740 * m.n) / most), 22, 11); ctx.fill(); }
      });
      plate(ctx);
    },
  });
  return list;
}
/** Πού μπαίνει κάθε σφραγίδα: λίγες και μεγάλες, ή πολλές και μικρότερες. */
function stampGrid({ eras }) {
  const cols = eras.length <= 2 ? 1 : eras.length <= 6 ? 2 : eras.length <= 12 ? 3 : 4;
  const rows = Math.ceil(eras.length / cols);
  const cell = Math.min(940 / cols, 1050 / rows, 480);
  return eras.map((era, i) => {
    const row = Math.floor(i / cols); const inRow = Math.min(cols, eras.length - row * cols);
    return { era, x: W / 2 + ((i % cols) - (inRow - 1) / 2) * (cols === 1 ? 0 : 940 / cols), y: 960 + (row - (rows - 1) / 2) * cell, size: cell * 0.9 };
  });
}

/* ---------- Το βίντεο ---------- */
const ease = (t) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;
const MAX_BOOKS = 14;
/** Διάρκειες σε δευτερόλεπτα: όσες έχουν και οι μουσικές, ώστε εικόνα και ήχος να τελειώνουν μαζί. */
const LENGTHS = [10, 15, 20];
const BEAT = 0.625; // ένας χτύπος της μουσικής
/** Το σενάριο: τίτλος, τα βιβλία ένα ένα, οι σφραγίδες, το ράφι και η υπογραφή. Το draw(t) ζωγραφίζει το δευτερόλεπτο t. */
export function film(s) {
  const n = s.books.length; const group = Boolean(s.members);
  // Αν είναι πολλά, μένουν όσα πήραν τον μεγαλύτερο βαθμό, με τη σειρά που διαβάστηκαν.
  const chosen = new Set([...s.books].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, MAX_BOOKS));
  const reel = s.books.filter((b) => chosen.has(b));
  // Κάθε βιβλίο πέφτει πάνω στον ρυθμό: ένας χτύπος αν είναι πολλά, δύο αν είναι λίγα.
  const beat = reel.length > 4 ? BEAT : 2 * BEAT;
  const intro = 4 * BEAT; const outro = 6 * BEAT; const pile = Math.max(3, Math.ceil((reel.length * beat) / (2 * BEAT)) * 2) * BEAT;
  const grid = stampGrid(s);
  const length = LENGTHS.find((l) => l >= intro + pile + outro + (grid.length ? 3 * BEAT : 0)) ?? LENGTHS.at(-1);
  const rest = length - intro - pile - outro; // ό,τι περισσεύει πάει στις σφραγίδες, ή στα βιβλία αν δεν έχουν εποχή
  const tick = Math.min(BEAT, (rest - 1.3) / Math.max(grid.length, 1));
  const scenes = [
    [intro, (t) => {
      sunny(ctx);
      at(ctx, W / 2, 0, { alpha: ease(t / 0.5) }, () => {
        write(ctx, s.period, 0, 560 - 40 * ease(t / 0.8), { size: 110, lines: 1, color: BRAND });
        write(ctx, group ? 'διαβάσαμε μαζί' : !s.heard ? 'διάβασα' : s.heard === n ? 'άκουσα' : 'διάβασα και άκουσα', 0, 690, { size: 84, lines: 1 });
      });
      at(ctx, W / 2, 970, { scale: 0.7 + 0.3 * ease((t - 0.6) / 0.5), alpha: ease((t - 0.6) / 0.4) }, () => write(ctx, `${n} ${books(n)}`, 0, -80, { size: 190, lines: 1 }));
      at(ctx, W / 2, 1230, { alpha: ease((t - 1.1) / 0.4) }, () => write(ctx, s.name, 0, 0, { size: 52, lines: 1, font: SANS }));
    }],
    [grid.length ? pile : pile + rest, (t) => {
      cloth(ctx);
      const now = Math.min(Math.floor(t / beat), reel.length - 1);
      reel.slice(0, now + 1).forEach((b, i) => {
        if (i < now - 5) return;
        const p = ease((t - i * beat) / 0.35);
        at(ctx, W / 2 + ((i * 53) % 90) - 45, 850 + ((i * 37) % 50) - 25 - (1 - p) * 500, { turn: (((i * 7) % 5) - 2) * 0.045, scale: 1.12 - 0.12 * p, alpha: p }, () => bookCover(ctx, b, 0, 0, 600, s.pics.get(b.id)));
      });
      const b = reel[now];
      write(ctx, reel.length < n ? `${group ? 'Αυτά αγαπήσαμε' : 'Αυτά αγάπησα'} πιο πολύ` : `${now + 1} από ${n}`, W / 2, 210, { size: 56, lines: 1, font: SANS, color: '#efc87f' });
      const end = write(ctx, b.title, W / 2, 1385, { size: 62, max: 820, lines: 2, color: CREAM });
      write(ctx, b.author, W / 2, end + 6, { size: 42, max: 820, lines: 1, font: SANS, color: '#efd6ab' });
      if (b.rating) stars(ctx, Math.round(b.rating), 1610);
    }],
    grid.length && [rest, (t) => {
      paper(ctx);
      write(ctx, `${group ? 'Ταξιδέψαμε' : 'Ταξίδεψα'} ${inEras(s.eras.length)}`, W / 2, 230, { size: 76, max: 900, lines: 2, color: BRAND });
      grid.forEach((p, i) => { const k = (t - 0.3 - i * tick) / 0.22; if (k > 0) stamp(ctx, p.era, p.x, p.y, p.size, { scale: 1.7 - 0.7 * ease(k), alpha: ease(k) }); });
    }],
    [outro, (t) => {
      sunny(ctx);
      shelf(ctx, s.eras, 1270, Math.floor(((t - 0.2) / 1.4) * Math.max(s.eras.length, 1)));
      write(ctx, 'Κάθε βιβλίο,', W / 2, 330, { size: 100, lines: 1 }); write(ctx, 'ένα ταξίδι στον χρόνο.', W / 2, 445, { size: 84, lines: 1, color: BRAND });
      at(ctx, W / 2, 1545, { scale: 0.8 + 0.2 * ease((t - 1.5) / 0.4), alpha: ease((t - 1.5) / 0.4) }, () => ctx.drawImage(ART.logo.image, -200, -200, 400, 400));
    }],
  ].filter(Boolean);
  let ctx;
  return {
    length,
    draw(context, t) {
      ctx = context;
      let left = Math.min(t, length - 0.001);
      for (const [d, paint] of scenes) { if (left < d) { ctx.save(); paint(left); ctx.restore(); return; } left -= d; }
    },
  };
}
