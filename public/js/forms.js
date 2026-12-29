// Κοινή συμπεριφορά για φόρμες και κουμπιά.
import { toast } from './lib.js';

export const button = (box, selector, fn) => box.querySelectorAll(selector).forEach((el) => el.addEventListener('click', () => fn(el)));

/** Κλειδώνει το κουμπί όσο περιμένουμε και δείχνει το λάθος δίπλα στη φόρμα. */
export function onSubmit(form, fn) {
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    const note = form.querySelector('.form-error');
    submit.disabled = true;
    if (note) note.textContent = '';
    try { await fn(Object.fromEntries(new FormData(form)), form); } catch (error) {
      if (note) note.textContent = error.message; else toast(error.message);
    } finally { submit.disabled = false; }
  });
}
