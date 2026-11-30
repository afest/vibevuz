// Листалка снимков окна (.shots, дизайн-система v1.4): стрелки «← 1/5 →», ← → на ленте, смахивание пальцем.
// Лента — scroll-snap, листание пальцем работает и без скрипта; скрипт держит счётчик и неактивные стрелки на краях.
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.shots').forEach((box) => {
  const track = box.querySelector('.shots-track');
  const slides = [...track.querySelectorAll('.shot')];
  const prev = box.querySelector('[data-shots-prev]');
  const next = box.querySelector('[data-shots-next]');
  const count = box.querySelector('[data-shots-count]');
  if (!slides.length) return;

  const step = () => slides[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || '0');
  const current = () => Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / step())));
  const go = (i) => {
    const to = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: to * step(), behavior: REDUCE.matches ? 'auto' : 'smooth' });
  };
  const sync = () => {
    const i = current();
    if (count) count.textContent = `${i + 1}/${slides.length}`;
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === slides.length - 1;
    slides.forEach((s, k) => s.setAttribute('aria-hidden', k === i ? 'false' : 'true'));
  };

  prev?.addEventListener('click', () => go(current() - 1));
  next?.addEventListener('click', () => go(current() + 1));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(current() + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  let t = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(t); t = requestAnimationFrame(sync); }, { passive: true });
  addEventListener('resize', () => go(current()));
  sync();
});
