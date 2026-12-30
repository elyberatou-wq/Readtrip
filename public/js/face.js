// Η φωτογραφία προφίλ: διάλεξε, σύρε, μεγέθυνε. Κόβεται και μικραίνει μέσα στον browser, οπότε ανεβαίνουν λίγα KB.
import { html, toast } from './lib.js';
import { avatar } from './parts.js';

const SIDE = 400;

export const facePicker = (user) => html`<fieldset class="portrait"><legend>Φωτογραφία προφίλ</legend>
  <div class="face-now">${avatar(user)}</div>
  <div class="face-crop" hidden><canvas width="${SIDE}" height="${SIDE}" tabindex="0" role="img" aria-label="Η φωτογραφία σου. Μετακίνησέ τη με τα βέλη."></canvas>
    <label>Μεγέθυνση<input type="range" min="1" max="4" step="0.05" value="1" id="face-zoom"></label><small>Σύρε τη φωτογραφία για να τη φέρεις στη θέση της</small></div>
  <p class="actions"><label class="btn ghost small pick-file"><span>${user.photo ? 'Άλλαξε φωτογραφία' : 'Βάλε φωτογραφία'}</span><input type="file" id="face-file" accept="image/*"></label>
    <button class="btn ghost small" type="button" id="face-remove" ${user.photo ? '' : html`hidden`}>Αφαίρεση</button></p></fieldset>`;

/** Επιστρέφει τι πρέπει να σταλεί: undefined (καμία αλλαγή), null (αφαίρεση) ή η νέα εικόνα. */
export function mountFace(box, user) {
  const $ = (s) => box.querySelector(s);
  const canvas = $('.face-crop canvas'); const ctx = canvas.getContext('2d'); const zoom = $('#face-zoom'); const remove = $('#face-remove');
  let image = null; let x = 0; let y = 0; let gone = false;
  const scale = () => (SIDE / Math.min(image.width, image.height)) * Number(zoom.value);
  const draw = () => {
    const s = scale(); const w = image.width * s; const h = image.height * s;
    x = Math.min(0, Math.max(SIDE - w, x)); y = Math.min(0, Math.max(SIDE - h, y));
    ctx.fillStyle = '#fff6e6'; ctx.fillRect(0, 0, SIDE, SIDE); ctx.drawImage(image, x, y, w, h);
  };
  const face = (person) => { $('.face-now').innerHTML = avatar(person); };
  const view = () => { $('.face-crop').hidden = !image; $('.face-now').hidden = Boolean(image); remove.hidden = !image && (gone || !user.photo); $('.pick-file span').textContent = image || (user.photo && !gone) ? 'Άλλαξε φωτογραφία' : 'Βάλε φωτογραφία'; };

  $('#face-file').addEventListener('change', async (event) => {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    try { image = await createImageBitmap(file); } catch { toast('Αυτή η εικόνα δεν ανοίγει. Δοκίμασε JPG ή PNG.'); return; }
    zoom.value = 1; const s = scale();
    x = (SIDE - image.width * s) / 2; y = (SIDE - image.height * s) / 4; // στις όρθιες φωτογραφίες το πρόσωπο είναι συνήθως ψηλά
    draw(); view();
  });
  remove.addEventListener('click', () => {
    if (image) image = null; // πρώτα φεύγει μόνο η φωτογραφία που μόλις διάλεξες
    else { gone = true; face({ ...user, photo: null }); }
    view(); $('#face-file').focus();
  });
  let before = 1;
  zoom.addEventListener('input', () => { // μεγαλώνει γύρω από το κέντρο
    const k = Number(zoom.value) / before; before = Number(zoom.value);
    x = SIDE / 2 - (SIDE / 2 - x) * k; y = SIDE / 2 - (SIDE / 2 - y) * k; draw();
  });
  $('#face-file').addEventListener('change', () => { before = 1; });
  let held = null;
  canvas.addEventListener('pointerdown', (e) => { held = { px: e.clientX, py: e.clientY, x, y }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; const k = SIDE / canvas.clientWidth; x = held.x + (e.clientX - held.px) * k; y = held.y + (e.clientY - held.py) * k; draw(); });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { held = null; });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (!step) return;
    e.preventDefault(); x += step[0]; y += step[1]; draw();
  });
  return () => (image ? canvas.toDataURL('image/jpeg', 0.86) : gone ? null : undefined);
}
