// Φτιάχνει το αρχείο MP4 του βίντεο. Ζωγραφίζουμε ένα ένα τα καρέ και τα συμπιέζει ένας κωδικοποιητής γραμμένος σε WebAssembly
// (public/vendor/h264), που δουλεύει ίδια σε Chrome, Edge, Firefox και Safari. Δεν χρειάζεται να παίξει το βίντεο για να γραφτεί.
const FPS = 30;
export const MUSIC = [
  { id: 'vals', name: 'Βαλς στο κατάστρωμα', about: 'ακορντεόν και κιθάρα' },
  { id: 'kafe', name: 'Καφέ στη γωνία', about: 'γρήγορο βαλς με ακορντεόν' },
  { id: 'grammofono', name: 'Παλιό γραμμόφωνο', about: 'πιάνο με λίγο τρίξιμο' },
  { id: 'treno', name: 'Το τρένο των οκτώ', about: 'μαντολίνο που τρέχει' },
];
export const musicFile = (id, seconds) => `/music/${id}-${seconds}.aac`;

export const canMakeVideo = () => typeof WebAssembly === 'object' && typeof Worker === 'function';
/** Οι παλιότεροι browser δεν έχουν τις γρήγορες εντολές (SIMD): γι᾿ αυτούς υπάρχει δεύτερο αρχείο, πιο αργό. */
const fast = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

/** Χωρίζει ένα αρχείο AAC στα κομμάτια του. Κάθε κομμάτι έχει μπροστά μια κεφαλίδα (ADTS) που λέει πόσο μεγάλο είναι. */
export function aacFrames(bytes) {
  const frames = [];
  for (let i = 0; i + 7 <= bytes.length;) {
    if (bytes[i] !== 0xff || (bytes[i + 1] & 0xf0) !== 0xf0) throw new Error('Η μουσική δεν διαβάζεται.');
    const head = bytes[i + 1] & 1 ? 7 : 9;
    const size = ((bytes[i + 3] & 3) << 11) | (bytes[i + 4] << 3) | (bytes[i + 5] >> 5);
    if (size <= head) throw new Error('Η μουσική δεν διαβάζεται.');
    frames.push(bytes.subarray(i + head, i + size));
    i += size;
  }
  return frames;
}

/** movie: { length, draw(ctx, t) }, music: διεύθυνση αρχείου ή null. Επιστρέφει Blob με το MP4. */
export async function makeVideo(canvas, movie, { music, progress, signal }) {
  const [{ createH264MP4WorkerEncoder }, sound] = await Promise.all([
    import('/vendor/h264/encoder.js'),
    music && fetch(music, { signal }).then((res) => { if (!res.ok) throw new Error('Η μουσική δεν φορτώθηκε.'); return res.arrayBuffer(); }),
  ]);
  signal.throwIfAborted();
  const encoder = await createH264MP4WorkerEncoder({
    width: canvas.width, height: canvas.height, frameRate: FPS, speed: 3, quantizationParameter: 24,
    worker: '/vendor/h264/worker.js', wasm: `/vendor/h264/${fast() ? 'simd' : 'scalar'}.wasm`,
  });
  try {
    if (sound) {
      const seconds = 1024 / 44100;
      encoder.addAudioTrack({ codec: 'aac', sampleRate: 44100, numberOfChannels: 2 });
      aacFrames(new Uint8Array(sound)).slice(0, Math.floor(movie.length / seconds)).forEach((frame) => encoder.addAudioChunk(frame, seconds));
    }
    const ctx = canvas.getContext('2d');
    const total = Math.round(movie.length * FPS);
    for (let i = 0; i < total; i += 1) {
      signal.throwIfAborted();
      movie.draw(ctx, i / FPS);
      await encoder.addFrame(canvas);
      progress((i + 1) / total);
      if (i % 5 === 0) await new Promise((done) => setTimeout(done)); // να προλαβαίνει η σελίδα να ανανεώνεται
    }
    const file = await encoder.finalize();
    signal.throwIfAborted();
    return new Blob([file], { type: 'video/mp4' });
  } finally { encoder.delete(); }
}
