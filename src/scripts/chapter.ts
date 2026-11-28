import { load, update } from '../lib/progress';

const toc = document.querySelector<HTMLElement>('.toc');
const scrim = document.querySelector<HTMLElement>('.toc-scrim');
const toggle = document.querySelector<HTMLButtonElement>('.toc-toggle');

// ---- mobile drawer ----
function setDrawer(open: boolean) {
  if (!toc) return;
  toc.classList.toggle('open', open);
  if (scrim) scrim.hidden = !open;
  toggle?.setAttribute('aria-expanded', String(open));
  if (open) toc.querySelector<HTMLElement>('a.active, a')?.focus();
  else if (document.activeElement && toc.contains(document.activeElement)) toggle?.focus();
}
toggle?.addEventListener('click', () => setDrawer(!toc?.classList.contains('open')));
scrim?.addEventListener('click', () => setDrawer(false));
toc?.querySelector('.toc-close')?.addEventListener('click', () => setDrawer(false));
toc?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setDrawer(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && toc?.classList.contains('open')) setDrawer(false); });

// ---- active section in TOC + "continue where you left off" ----
const links = new Map<string, HTMLAnchorElement>();
toc?.querySelectorAll<HTMLAnchorElement>('a[data-sec]').forEach((a) => links.set(a.dataset.sec!, a));
const sections = [...document.querySelectorAll<HTMLElement>('section[data-sec]')];
const visible = new Set<string>();
let lastSaved = '';
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
  const first = sections.find((s) => visible.has(s.id));
  if (!first) return;
  links.forEach((a) => { a.classList.remove('active'); a.removeAttribute('aria-current'); });
  const a = links.get(first.dataset.sec!);
  if (a) {
    a.classList.add('active');
    a.setAttribute('aria-current', 'location');
    // keep the active entry visible inside the TOC without scrolling the page
    if (toc && toc.scrollHeight > toc.clientHeight) {
      const top = a.offsetTop - toc.clientHeight / 2;
      toc.scrollTo({ top, behavior: 'smooth' });
    }
  }
  if (lastSaved !== first.id) {
    lastSaved = first.id;
    const title = first.dataset.title ?? document.title;
    update((p) => { p.last = { href: `${location.pathname}#${first.id}`, title, at: Date.now() }; });
  }
}, { rootMargin: '-15% 0px -70% 0px' });
sections.forEach((s) => io.observe(s));

// ---- reading progress bar ----
const bar = document.querySelector<HTMLElement>('.reading-progress span');
const onScroll = () => {
  if (!bar) return;
  const h = document.documentElement;
  const max = h.scrollHeight - h.clientHeight;
  bar.style.transform = `scaleX(${max > 0 ? Math.min(1, h.scrollTop / max) : 0})`;
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---- "أنهيت هذا القسم" ----
function paint() {
  const done = load().sections;
  document.querySelectorAll<HTMLButtonElement>('[data-done]').forEach((b) => {
    const isDone = Boolean(done[b.dataset.done!]);
    b.setAttribute('aria-pressed', String(isDone));
    b.querySelector('.label')!.textContent = isDone ? 'أنهيت هذا القسم' : 'أنهيت هذا القسم؟ علّمه';
  });
  links.forEach((a, sec) => a.classList.toggle('done', Boolean(done[sec])));
}
document.querySelectorAll<HTMLButtonElement>('[data-done]').forEach((b) =>
  b.addEventListener('click', () => {
    const sec = b.dataset.done!;
    update((p) => {
      if (p.sections[sec]) delete p.sections[sec];
      else p.sections[sec] = Date.now();
    });
    paint();
  }),
);
paint();
