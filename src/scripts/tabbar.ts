/** Mobile tools sheet: a modal <dialog> (Esc, focus return and inertness come from the platform). */
export {};
const sheet = document.querySelector<HTMLDialogElement>('#tools-sheet');
const opener = document.querySelector<HTMLButtonElement>('[data-sheet-open]');

opener?.addEventListener('click', () => sheet?.showModal());
// a click on the backdrop lands on the <dialog> element itself
sheet?.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
sheet?.addEventListener('close', () => { sheet.style.transform = ''; opener?.focus(); });

// swipe down on the sheet's grip/header to dismiss
let startY: number | null = null;
const grip = sheet?.querySelectorAll<HTMLElement>('[data-sheet-grip], .sheet-head');
grip?.forEach((el) => {
  el.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (startY === null || !sheet) return;
    const dy = Math.max(0, e.touches[0].clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (startY === null || !sheet) return;
    const dy = e.changedTouches[0].clientY - startY;
    startY = null;
    if (dy > 70) sheet.close();
    else sheet.style.transform = '';
  });
});
