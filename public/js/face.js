// Η εικόνα του προφίλ: μια δική σου φωτογραφία (διάλεξε, σύρε, μεγέθυνε) ή ένα έτοιμο προσωπάκι. Κόβεται και μικραίνει μέσα στον browser, οπότε ανεβαίνουν λίγα KB.
import { html, toast } from './lib.js';
import { avatar } from './parts.js';
import { FACES } from './faces.js';

const SIDE = 400;

export const facePicker = (user) => html`<fieldset class="portrait"><legend>Φωτογραφία προφίλ</legend>
  <div class="face-now">${avatar(user)}</div>
  <div class="face-crop" hidden><canvas width="${SIDE}" height="${SIDE}" tabindex="0" role="img" aria-label="Η φωτογραφία σου. Μετακίνησέ τη με τα βέλη."></canvas>
    <label>Μεγέθυνση<input type="range" min="1" max="4" step="0.05" value="1" id="face-zoom"></label><small>Σύρε τη φωτογραφία για να τη φέρεις στη θέση της</small></div>
  <p class="actions"><label class="btn ghost small pick-file"><span>${user.photo ? 'Άλλαξε φωτογραφία' : 'Βάλε φωτογραφία'}</span><input type="file" id="face-file" accept="image/*"></label>
    <button class="btn ghost small" type="button" id="face-remove" ${user.photo ? '' : html`hidden`}>Αφαίρεση</button></p>
  <p class="faces-title" id="faces-title">Ή διάλεξε ένα προσωπάκι</p>
  <div class="faces-pick" role="group" aria-labelledby="faces-title">${FACES.map((f) => html`<button type="button" data-face="${f.id}" aria-pressed="false" aria-label="${f.name}" title="${f.name}"><img src="${f.src}" alt="" width="64" height="64"></button>`)}</div></fieldset>`;

/** Επιστρέφει τι πρέπει να σταλεί: undefined (καμία αλλαγή), null (αφαίρεση) ή η νέα εικόνα. */
export function mountFace(box, user) {
  const $ = (s) => box.querySelector(s);
  const canvas = $('.face-crop canvas'); const ctx = canvas.getContext('2d'); const zoom = $('#face-zoom'); const remove = $('#face-remove');
  let image = null; let x = 0; let y = 0; let gone = false; let drawn = null;
  const scale = () => (SIDE / Math.min(image.width, image.height)) * Number(zoom.value);
  const draw = () => {
    const s = scale(); const w = image.width * s; const h = image.height * s;
    x = Math.min(0, Math.max(SIDE - w, x)); y = Math.min(0, Math.max(SIDE - h, y));
    ctx.fillStyle = '#fff6e6'; ctx.fillRect(0, 0, SIDE, SIDE); ctx.drawImage(image, x, y, w, h);
  };
  const face = (person) => { $('.face-now').innerHTML = avatar(person); };
  const press = (id) => { for (const b of box.querySelectorAll('[data-face]')) b.setAttribute('aria-pressed', String(b.dataset.face === id)); };
  const view = () => { $('.face-crop').hidden = !image; $('.face-now').hidden = Boolean(image); remove.hidden = !image && !drawn && (gone || !user.photo); $('.pick-file span').textContent = image || (user.photo && !gone) ? 'Άλλαξε φωτογραφία' : 'Βάλε φωτογραφία'; };

  $('#face-file').addEventListener('change', async (event) => {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    try { image = await createImageBitmap(file); } catch { toast('Αυτή η εικόνα δεν ανοίγει. Δοκίμασε JPG ή PNG.'); return; }
    drawn = null; press(null); face(gone ? { ...user, photo: null } : user);
    zoom.value = 1; const s = scale();
    x = (SIDE - image.width * s) / 2; y = (SIDE - image.height * s) / 4; // στις όρθιες φωτογραφίες το πρόσωπο είναι συνήθως ψηλά
    draw(); view();
  });
  remove.addEventListener('click', () => {
    if (image || drawn) { image = null; drawn = null; press(null); } // πρώτα φεύγει μόνο αυτό που μόλις διάλεξες
    else gone = true;
    face(gone ? { ...user, photo: null } : user);
    view(); $('#face-file').focus();
  });
  for (const choice of box.querySelectorAll('[data-face]')) choice.addEventListener('click', () => {
    const picture = FACES.find((f) => f.id === choice.dataset.face).src;
    image = null; drawn = choice.querySelector('img'); face({ ...user, photo: picture }); press(choice.dataset.face); view();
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
  return () => {
    // Και το προσωπάκι φεύγει σαν εικόνα, οπότε φαίνεται παντού όπως μια φωτογραφία.
    if (drawn) ctx.drawImage(drawn, 0, 0, SIDE, SIDE);
    return image || drawn ? canvas.toDataURL('image/jpeg', 0.86) : gone ? null : undefined;
  };
}
