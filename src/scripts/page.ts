import { load, update } from '../lib/progress';

// ---- diagram lightbox ----
const dlg = document.querySelector<HTMLDialogElement>('dialog.lightbox');
document.querySelectorAll<HTMLButtonElement>('[data-lightbox]').forEach((btn) =>
  btn.addEventListener('click', () => {
    if (!dlg) return;
    const img = dlg.querySelector('img')!;
    img.src = btn.dataset.lightbox!;
    img.alt = btn.dataset.alt ?? '';
    dlg.showModal();
  }),
);
dlg?.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

// ---- think boxes: remember the learner's prediction ----
const saved = load().guesses;
document.querySelectorAll<HTMLTextAreaElement>('textarea[data-guess]').forEach((ta) => {
  const id = ta.dataset.guess!;
  if (saved[id]) ta.value = saved[id];
  let t: number | undefined;
  ta.addEventListener('input', () => {
    clearTimeout(t);
    t = window.setTimeout(() => update((p) => { p.guesses[id] = ta.value; }), 400);
  });
});

// ---- print: reveal every hidden answer ----
let opened: HTMLDetailsElement[] = [];
addEventListener('beforeprint', () => {
  opened = [...document.querySelectorAll<HTMLDetailsElement>('details:not([open])')];
  opened.forEach((d) => (d.open = true));
});
addEventListener('afterprint', () => opened.forEach((d) => (d.open = false)));
