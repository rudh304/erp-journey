/**
 * «رسالة إلى الشعبة»: a modal <dialog> (focus trap, Esc and inertness come from the platform).
 * Opens from the header button; on the home page it also opens by itself once, on the first visit.
 */
import { load } from '../lib/progress';

const dlg = document.querySelector<HTMLDialogElement>('#dedication');
const opener = document.querySelector<HTMLButtonElement>('[data-dedication-open]');

if (dlg) {
  const key = dlg.dataset.seenKey!;
  const markSeen = () => { try { localStorage.setItem(key, '1'); } catch { /* storage unavailable */ } };
  const seen = () => { try { return localStorage.getItem(key) === '1'; } catch { return true; } };

  // «ابدأ الرحلة»: continue where the reader stopped, or open chapter 1
  const start = dlg.querySelector<HTMLAnchorElement>('[data-dedication-start]');
  const last = load().last;
  if (start && last) start.href = last.href;

  const open = () => { if (!dlg.open) { dlg.showModal(); markSeen(); } };
  opener?.addEventListener('click', open);
  // a click on the backdrop lands on the <dialog> element itself
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (opener && document.activeElement === document.body) opener.focus(); });

  // first visit to the home page: once, after a second (never in automated browsers or when printing)
  if (dlg.hasAttribute('data-auto') && !navigator.webdriver && !seen()) {
    setTimeout(() => { if (!matchMedia('print').matches && !document.querySelector('dialog[open]')) open(); }, 1000);
  }
}
