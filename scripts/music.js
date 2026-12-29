// Γράφει τις τέσσερις μουσικές του βίντεο από το μηδέν: οι νότες είναι εδώ κάτω και ο ήχος υπολογίζεται με μαθηματικά, χωρίς ηχογραφήσεις άλλων.
// Τρέξιμο: node scripts/music.js (χρειάζεται ffmpeg, μόνο για όποιον θέλει να τις ξαναφτιάξει).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const OUT = fileURLToPath(new URL('../public/music/', import.meta.url));
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (note) => { const [, l, a, o] = /^([A-G])([#b]?)(\d)$/.exec(note); return 440 * 2 ** ((STEP[l] + (a === '#') - (a === 'b') + 12 * (o - 4) - 9) / 12); };
let seed = 7;
const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; }; // πάντα ο ίδιος «τυχαίος» ήχος

/* ---------- Όργανα: καθένα επιστρέφει τα δείγματα μιας νότας ---------- */
/** Χορδή που τσιμπάμε (Karplus-Strong): λίγος θόρυβος που γυρίζει και μαλακώνει. */
function string(f, seconds, { soft = 0.5, ring = 0.996 } = {}) {
  const out = new Float32Array(Math.round(seconds * RATE)); const size = RATE / f - 0.5; const n = Math.ceil(size); const part = n - size;
  const loop = new Float32Array(n + 1); let low = 0;
  for (let i = 0; i <= n; i += 1) { low += (noise() - low) * soft; loop[i] = low; }
  let before = 0; let held = 0;
  for (let i = 0, p = 0; i < out.length; i += 1, p = (p + 1) % n) {
    const now = loop[p] * (1 - part) + loop[(p + 1) % n] * part;
    out[i] = now; held = ring * (now + before) * 0.5; before = now; loop[p] = held;
  }
  return out;
}
/** Πιάνο: αρμονικές που σβήνουν, οι ψηλές πιο γρήγορα. */
function piano(f, seconds) {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (let k = 1; k <= 9 && f * k < 9000; k += 1) {
    const w = (2 * Math.PI * f * k * Math.sqrt(1 + 0.0004 * k * k)) / RATE; const decay = (1.1 + 0.75 * k) * (f / 330) ** 0.4 / RATE; const level = 0.55 / k ** 1.35;
    for (let i = 0; i < out.length; i += 1) out[i] += level * Math.sin(w * i) * Math.exp(-decay * i) * Math.min(1, i / 130);
  }
  return out;
}
/** Ακορντεόν: δύο γλωσσίδια λίγο ξεκούρδιστα μεταξύ τους. */
function accordion(f, seconds) {
  const out = new Float32Array(Math.round((seconds + 0.12) * RATE)); const held = seconds * RATE;
  for (const [tune, side] of [[0.9975, 1], [1.0025, 0.9]]) for (let k = 1; k <= 10 && f * k < 7000; k += 1) {
    const w = (2 * Math.PI * f * tune * k) / RATE; const level = (side * 0.16 * (k % 2 ? 1 : 0.6)) / k ** 1.15;
    for (let i = 0; i < out.length; i += 1) out[i] += level * Math.sin(w * i + k) * Math.min(1, i / 2600) * Math.min(1, Math.max(0, (out.length - i) / (out.length - held)));
  }
  return out;
}
function brush(seconds, bright) {
  const out = new Float32Array(Math.round(seconds * RATE)); let low = 0;
  for (let i = 0; i < out.length; i += 1) { const x = noise(); low += (x - low) * bright; out[i] = (x - low) * Math.exp((-6 * i) / out.length) * Math.min(1, i / 200); }
  return out;
}

/* ---------- Οι συνθέσεις ---------- */
// Κάθε μέρος είναι μέτρα, κάθε μέτρο: συγχορδίες και μελωδία [νότα, διάρκεια σε χρόνους].
const CHORDS = { F: ['F2', 'A3', 'C4', 'F4'], Dm: ['D2', 'A3', 'D4', 'F4'], Gm: ['G2', 'Bb3', 'D4', 'G4'], C7: ['C2', 'Bb3', 'C4', 'E4'], Bb: ['B2', 'Bb3', 'D4', 'F4'],
  C: ['C2', 'G3', 'C4', 'E4'], A7: ['A2', 'G3', 'C#4', 'E4'], D7: ['D2', 'F#3', 'C4', 'D4'], G7: ['G2', 'F3', 'B3', 'D4'], Em: ['E2', 'G3', 'B3', 'E4'], Dm7: ['D2', 'F3', 'A3', 'C4'],
  D: ['D2', 'A3', 'D4', 'F#4'], Bm: ['B2', 'F#3', 'B3', 'D4'], G: ['G2', 'G3', 'B3', 'D4'], A: ['A2', 'E3', 'A3', 'C#4'], Am: ['A2', 'A3', 'C4', 'E4'], E7: ['E2', 'G#3', 'D4', 'E4'] };
CHORDS.Bb[0] = 'Bb1';
const tune = (s) => s.split(' ').map((x) => { const [note, beats] = x.split(':'); return [note, Number(beats)]; });
const PIECES = {
  vals: { beats: 3, bar: 1.25,
    a: [['F', 'C5:1 F5:1 A5:1'], ['Dm', 'A5:1.5 G5:.5 F5:1'], ['Gm', 'G5:1 Bb5:1 D6:1'], ['C7', 'C6:2 Bb5:1']],
    b: [['F', 'A5:1 Bb5:.5 A5:.5 F5:1'], ['Bb', 'D5:1 F5:1 Bb5:1'], ['Gm', 'A5:1 G5:1 D5:1'], ['C7', 'E5:2 C5:1']],
    end: [['Bb', 'D6:2 C6:1'], ['F', 'A5:2 F5:1'], ['C7', 'G5:1 A5:.5 G5:.5 E5:1'], ['F', 'F5:3']] },
  kafe: { beats: 3, bar: 1.25,
    a: [['Am', 'E5:.5 A5:.5 C6:.5 B5:.5 A5:1'], ['Dm', 'F5:.5 A5:.5 D6:1 C6:1'], ['E7', 'B5:.5 C6:.5 B5:.5 G#5:.5 E5:1'], ['Am', 'A5:2 E5:1']],
    b: [['Dm', 'D6:1 C6:.5 B5:.5 A5:1'], ['Am', 'C6:1 B5:.5 A5:.5 E5:1'], ['E7', 'G#5:.5 B5:.5 D6:1 B5:1'], ['Am', 'C6:2 A5:1']],
    end: [['F', 'A5:1 C6:1 F5:1'], ['Dm', 'A5:1 F5:1 D5:1'], ['E7', 'E5:.5 G#5:.5 B5:1 D6:1'], ['Am', 'A5:3']] },
  grammofono: { beats: 4, bar: 2.5, swing: true,
    a: [['C A7', 'E5:.5 G5:.5 A5:1 G5:.5 E5:.5 C#5:1'], ['D7 G7', 'D5:.5 F#5:.5 A5:1 B5:.5 A5:.5 G5:1']],
    b: [['Em A7', 'G5:1 B5:.5 G5:.5 A5:1.5 E5:.5'], ['Dm7 G7', 'F5:.5 A5:.5 C6:1 B5:.5 A5:.5 F5:1']],
    end: [['F C', 'A5:1 C6:1 G5:.5 E5:.5 G5:1'], ['G7 C', 'D5:.5 F5:.5 B4:1 C5:2']] },
  treno: { beats: 4, bar: 2.5,
    a: [['D', 'F#5:1.5 E5:.5 D5:1 A4:1'], ['Bm', 'B4:1 D5:1 F#5:2']],
    b: [['G', 'G5:1.5 F#5:.5 D5:1 B4:1'], ['A', 'C#5:1 E5:1 A5:2']],
    end: [['G A', 'B4:1 D5:1 C#5:1 E5:1'], ['D', 'D5:4']] },
};

function render(name, seconds) {
  const p = PIECES[name]; const waltz = p.beats === 3; const beat = p.bar / p.beats;
  const parts = { 10: ['a', 'end'], 15: ['a', 'b', 'end'], 20: ['a', 'b', 'a', 'end'] }[seconds].map((k) => p[k]);
  const bars = parts.flat(); const size = seconds * RATE;
  const left = new Float32Array(size); const right = new Float32Array(size); const wet = new Float32Array(size);
  const put = (samples, at, level, pan = 0, room = 0.25) => {
    const from = Math.round(at * RATE); const l = level * Math.cos(((pan + 1) * Math.PI) / 4); const r = level * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < samples.length && from + i < size; i += 1) { left[from + i] += samples[i] * l; right[from + i] += samples[i] * r; wet[from + i] += samples[i] * level * room; }
  };
  // Στο σουίνγκ το δεύτερο μισό του χρόνου έρχεται λίγο αργότερα.
  const when = (b) => { const whole = Math.floor(b); return (whole + (p.swing && b % 1 === 0.5 ? 0.64 : b % 1)) * beat; };
  bars.forEach(([chords, melody], n) => {
    const t = n * p.bar; const last = n === bars.length - 1; const names = chords.split(' ');
    let b = 0;
    for (const [note, beats] of tune(melody)) {
      const at = t + when(b); const f = hz(note); const long = when(b + beats) - when(b);
      if (waltz) put(accordion(f, long * 0.94), at, 0.62, 0.15, 0.35);
      if (name === 'grammofono') put(piano(f, long + 0.9), at, 0.62, 0.1, 0.25);
      if (name === 'treno') {
        // Οι μεγάλες νότες παίζονται με τρέμολο, όπως στο μαντολίνο.
        const hits = beats >= 2 && !last ? beats * 4 : 1;
        for (let i = 0; i < hits; i += 1) put(string(f, 1.6, { soft: 0.75, ring: 0.995 }), at + (i * long) / hits, hits > 1 ? 0.55 : 0.95, 0.2, 0.35);
      }
      b += beats;
    }
    names.forEach((chord, c) => {
      const [bass, ...notes] = CHORDS[chord].map(hz); const span = p.beats / names.length; const start = t + c * span * beat;
      const closing = last && c === names.length - 1;
      if (closing) { put(string(bass, 2.4, { soft: 0.2, ring: 0.998 }), start, 1.1, -0.1, 0.2); notes.forEach((f, i) => put(name === 'grammofono' ? piano(f, 2.4) : string(f, 2.4), start + i * 0.035, 0.42, -0.25, 0.35)); return; }
      if (waltz) {
        put(string(bass, 1.1, { soft: 0.2 }), start, 1.15, -0.1, 0.12);
        for (const k of [1, 2]) notes.forEach((f, i) => put(string(f, 0.7, { ring: 0.988 }), start + k * beat + i * 0.012, 0.36, -0.3, 0.25));
      }
      if (name === 'grammofono') for (let k = 0; k < span; k += 2) {
        put(piano(bass * (k ? 1.5 : 1), 0.9), start + k * beat, 0.75, -0.2, 0.15);
        notes.forEach((f) => put(piano(f, 0.45), start + (k + 1) * beat, 0.26, -0.25, 0.2));
      }
      if (name === 'treno') {
        for (let k = 0; k < span; k += 1) put(string(k % 2 ? bass * 1.5 : bass, 1, { soft: 0.2 }), start + k * beat, 0.95, -0.1, 0.12);
        for (let k = 0; k < span * 4; k += 1) { put(string(notes[[0, 1, 2, 1][k % 4]] * (k % 8 > 3 ? 2 : 1), 0.8, { ring: 0.99 }), start + (k * beat) / 4, k % 4 ? 0.3 : 0.4, -0.35, 0.25); put(brush(0.09, 0.6), start + (k * beat) / 4, k % 4 === 2 ? 0.09 : 0.035, 0.35, 0.1); }
      }
    });
  });
  // Ο χώρος: τέσσερις ηχώ που σβήνουν, διαφορετικές σε κάθε αυτί.
  for (const [side, delays] of [[left, [0.0297, 0.0371, 0.0411, 0.0437]], [right, [0.0313, 0.0353, 0.0423, 0.0461]]]) for (const d of delays) {
    const n = Math.round(d * RATE); const line = new Float32Array(n); let low = 0;
    for (let i = 0; i < size; i += 1) { const out = line[i % n]; low += (out - low) * 0.45; line[i % n] = wet[i] + low * 0.8; side[i] += out * 0.35; }
  }
  if (name === 'grammofono') for (const side of [left, right]) {
    // Παλιός δίσκος: χωρίς πολλά μπάσα και πρίμα, με λίγο τρίξιμο.
    let lo = 0; let hi = 0; let hi2 = 0;
    for (let i = 0; i < size; i += 1) { lo += (side[i] - lo) * 0.012; hi += (side[i] - lo - hi) * 0.42; hi2 += (hi - hi2) * 0.42; side[i] = hi2 * 1.25 + lo * 0.35 + noise() * 0.0025 + (noise() > 0.99965 ? noise() * 0.07 : 0); }
  }
  let peak = 0;
  for (let i = 0; i < size; i += 1) {
    const fade = Math.min(1, i / 300, ((size - i) / RATE / 1.1) ** 1.5);
    left[i] = Math.tanh(left[i] * 0.8) * fade; right[i] = Math.tanh(right[i] * 0.8) * fade; peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const pcm = Buffer.alloc(size * 4);
  for (let i = 0; i < size; i += 1) { pcm.writeInt16LE(Math.round((left[i] / peak) * 27000), i * 4); pcm.writeInt16LE(Math.round((right[i] / peak) * 27000), i * 4 + 2); }
  return pcm;
}

for (const name of Object.keys(PIECES)) for (const seconds of [10, 15, 20]) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '128k', '-f', 'adts', `${OUT}${name}-${seconds}.aac`], { input: render(name, seconds) });
}
