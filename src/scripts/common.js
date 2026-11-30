// Общее для страниц: кривые движения, «уменьшить движение», кнопки «?» с пояснением, меню-колесо сцен.
import { initGoalLinks } from './goals.js';
initGoalLinks();
export { goal } from './goals.js';
export const EO = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));   /* expo.out */
export const DE = (e, r) => 1 - Math.pow(1 - e, r);                 /* затухание, не зависящее от частоты кадров */
export const SM = (x) => x * x * (3 - 2 * x);
export const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- кнопки «?»: щелчок открывает пояснение, второй щелчок, Esc и щелчок мимо закрывают ---------- */
export function initQ() {
  const shut = () => {
    document.querySelectorAll('.pop').forEach((p) => p.remove());
    document.querySelectorAll('.q[aria-expanded="true"]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.q');
    const was = b && b.getAttribute('aria-expanded') === 'true';
    shut();
    if (!b || was) return;
    b.setAttribute('aria-expanded', 'true');
    const p = document.createElement('div'); p.className = 'pop'; p.textContent = b.dataset.tip; document.body.appendChild(p);
    const r = b.getBoundingClientRect();
    p.style.left = Math.min(Math.max(16, r.left + scrollX - 20), document.documentElement.clientWidth - p.offsetWidth - 16) + 'px';
    p.style.top = (r.bottom + scrollY + 10) + 'px';
  });
}

/* ---------- меню-колесо: сцены на дуге, превью на второй дуге; колесо, тяга и ↑↓ крутят, щелчок или Enter переносят ---------- */
export function initMenu({ here = () => 0, go } = {}) {
  const btn = document.getElementById('wBtn'), w = document.getElementById('wmenu');
  if (!btn || !w) return { close() {} };
  const SC = JSON.parse(w.dataset.scenes || '[]');
  const onHome = !!w.dataset.home;
  const hub = w.querySelector('.wm-hub'), ring = w.querySelector('.wm-ring'), hub2 = w.querySelector('.wm-hub2');
  const href = (s) => (onHome ? '#' : '/#') + s.id;
  const cards = SC.map((s) => { const a = document.createElement('a'); a.className = 'wm-prev'; a.href = href(s); const im = document.createElement('img'); im.src = s.img; im.alt = s.name; im.loading = 'lazy'; a.appendChild(im); hub2.appendChild(a); return a; });
  const items = SC.map((s, i) => { const a = document.createElement('a'); a.className = 'wm-item'; a.href = href(s); a.innerHTML = '<span class="wn">' + String(i + 1).padStart(2, '0') + '</span>'; a.appendChild(document.createTextNode(s.name)); hub.appendChild(a); return a; });
  const STEP = 17; let R2 = 900, A = 0, T = 0, last = 0, running = false, quiet = 0, drag = null, cur = -1, R = 400, wheeling = false;
  const layout = () => { R = Math.max(260, Math.min(innerHeight * .62, 620)); const cx = Math.min(innerWidth * .2, 260) - R; hub.style.left = cx + 'px'; hub2.style.left = cx + 'px'; R2 = R + Math.min(innerWidth * .4, 600); ring.style.left = cx - R + 'px'; ring.style.width = ring.style.height = R * 2 + 'px'; ring.style.marginTop = -R + 'px'; };
  function wake() { if (running) return; running = true; quiet = 0; last = performance.now(); requestAnimationFrame(tick); }
  function tick(now) {
    const r = Math.min(now - last, 50) / 16.667; last = now;
    if (!wheeling) { const s = Math.round(T / STEP) * STEP; T += (s - T) * DE(.14, r); }
    A += (T - A) * DE(.16, r);
    items.forEach((el, i) => {
      const th = i * STEP - A, a = Math.abs(th);
      el.style.transform = 'rotate(' + th.toFixed(2) + 'deg) translateX(' + R + 'px) scale(' + (1 - .35 * Math.min(1, a / 50)).toFixed(3) + ')';
      el.style.opacity = a > 75 ? 0 : (1 - Math.max(0, (a - 40) / 35)).toFixed(3);
    });
    cards.forEach((el, i) => { const th = i * STEP - A, a = Math.abs(th); el.style.transform = 'rotate(' + th.toFixed(2) + 'deg) translateX(' + R2.toFixed(0) + 'px) translateY(-50%) scale(' + (1 - .3 * Math.min(1, a / 40)).toFixed(3) + ')'; el.style.opacity = (a > 62 ? 0 : 1 - Math.min(.72, a / 30)).toFixed(3); el.style.filter = a < 2.5 ? 'none' : 'blur(' + Math.min(8, a * .3).toFixed(1) + 'px)'; el.style.zIndex = 100 - Math.round(a); });
    const c = Math.max(0, Math.min(items.length - 1, Math.round(A / STEP)));
    if (c !== cur) { cur = c; items.forEach((el, i) => el.classList.toggle('on', i === c)); cards.forEach((el, i) => el.classList.toggle('on', i === c)); }
    const act = Math.abs(T - A) > .05 || drag;
    quiet = act ? 0 : quiet + 1; if (quiet > 10 || !w.classList.contains('open')) { running = false; return; }
    requestAnimationFrame(tick);
  }
  const clamp = () => { T = Math.max(0, Math.min((items.length - 1) * STEP, T)); };
  const open = () => { layout(); T = here() * STEP; A = T + 50; w.classList.add('open'); w.setAttribute('aria-hidden', 'false'); wake(); w.focus(); };
  const close = () => { w.classList.remove('open'); w.setAttribute('aria-hidden', 'true'); };
  const pick = (i) => { close(); setTimeout(() => (go ? go(i, SC[i]) : (location.href = items[i].href)), 120); };
  btn.addEventListener('click', open);
  w.querySelector('.wm-close').addEventListener('click', close);
  addEventListener('keydown', (e) => {
    if (!w.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); T += e.key === 'ArrowDown' ? STEP : -STEP; clamp(); wake(); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(cur); }
  });
  let wt = 0;
  w.addEventListener('wheel', (e) => { e.preventDefault(); T += e.deltaY * .12; clamp(); wheeling = true; clearTimeout(wt); wt = setTimeout(() => { wheeling = false; wake(); }, 140); wake(); }, { passive: false });
  w.addEventListener('pointerdown', (e) => { if (e.target.closest('.wm-close')) return; drag = { y: e.clientY, t: T, moved: false }; });
  w.addEventListener('pointermove', (e) => { if (!drag) return; const dy = e.clientY - drag.y; if (Math.abs(dy) > 5) drag.moved = true; T = drag.t + dy * -.18; clamp(); wake(); });
  w.addEventListener('pointerup', (e) => {
    const d = drag; drag = null; wake(); if (d && d.moved) return;
    const it = e.target.closest('.wm-item') || e.target.closest('.wm-prev'); if (!it) { if (!e.target.closest('.wm-close')) close(); return; }
    const i = it.classList.contains('wm-prev') ? cards.indexOf(it) : items.indexOf(it); if (i === cur) pick(i); else { T = i * STEP; wake(); }
  });
  w.addEventListener('click', (e) => { if (e.target.closest('.wm-item') || e.target.closest('.wm-prev')) e.preventDefault(); });
  addEventListener('resize', () => { if (w.classList.contains('open')) { layout(); wake(); } });
  return { close };
}

/* ---------- полёт листа из папки: обложка открывается, лист «умеешь после блока» улетает вверх, переход на страницу ---------- */
export function flyFolder(fo, onDone) {
  const cv = fo.querySelector('.cover'), l2 = fo.querySelector('.l2');
  if (REDUCE) { onDone(); return; }
  const t0 = performance.now() + 60, id = (fo._fly = (fo._fly || 0) + 1); let sent = false;
  // переход на урок — с середины полёта, но лист доигрывает до конца, пока урок грузится: иначе папка замирает на полпути
  (function fly(now) {
    if (fo._fly !== id) return;                                     // возврат на страницу (resetFolder) отменил полёт — позу не трогать
    const p = Math.max(0, Math.min(1, (now - t0) / 750)), lift = p * p * p;
    cv.style.transform = 'rotateY(' + (-115 * EO(p * 1.3)).toFixed(2) + 'deg)';
    l2.style.transform = 'translateZ(' + (-4 + 220 * lift).toFixed(1) + 'px) translate3d(' + (30 * p).toFixed(1) + 'px,' + (-innerHeight * .8 * lift).toFixed(1) + 'px,0) rotateZ(' + (-10 * p).toFixed(2) + 'deg)';
    fo.style.setProperty('--b2', (-42 * Math.sin(Math.PI * Math.min(1, p * 1.1))).toFixed(2) + 'deg');
    if (p >= .55 && !sent) { sent = true; onDone(); }
    if (p < 1) requestAnimationFrame(fly);
  })(performance.now());
}
export function resetFolder(fo) {
  fo._fly = (fo._fly || 0) + 1;
  fo.classList.remove('opening');
  fo.querySelector('.cover').style.transform = '';
  fo.querySelector('.l2').style.transform = '';
  fo.style.setProperty('--b2', '0deg');
}
