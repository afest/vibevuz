// Страница урока: прилёт листа из папки, проявление волной, крестик возврата к курсу, оглавление с перетекающим индикатором,
// прогресс чтения, видео, шаги практики, папка следующего блока, меню-колесо. Перенесено из эскиза эскиз/урок-v2.html.
import { EO, REDUCE, initQ, initMenu, flyFolder, resetFolder, goal } from './common.js';

initQ();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tween = (dur, ease, fn) => new Promise((res) => { const t0 = performance.now(); (function f(now) { const p = Math.min(1, Math.max(0, (now - t0) / dur)); fn(ease(p)); if (p < 1) requestAnimationFrame(f); else res(); })(t0); });

const sheet = document.getElementById('sheet'), backdrop = document.getElementById('backdrop');
const RV = [...document.querySelectorAll('.rv')];
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
const menu = initMenu({ here: () => Number(document.getElementById('wmenu')?.dataset.here || 0) });
const xBtn = document.getElementById('xBtn');

/* ---------- проявление волной: первый экран сразу после посадки листа, остальное — по мере прокрутки ---------- */
let landed = false;
const io = new IntersectionObserver((es) => {
  if (!landed) return;
  es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
    .forEach((e, k) => { e.target.style.setProperty('--d', (k * .08) + 's'); e.target.classList.add('in'); io.unobserve(e.target); });
}, { rootMargin: '0px 0px -6% 0px' });
// pre — первый экран, посчитанный до того, как лист сдвинули (во время полёта getBoundingClientRect врёт)
const firstScreen = () => RV.filter(inView).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
function land(pre) {
  landed = true;
  const vis = (pre || firstScreen()).filter((el) => !el.classList.contains('in'));
  vis.forEach((el, k) => { el.style.setProperty('--d', (k * .08) + 's'); el.classList.add('in'); });
  RV.forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });
}

/* ---------- прилёт листа: из папки сверху, в колонку урока (1.05 с expo.out); маска раскрывается по высоте и текст проявляется
   уже на подлёте (с 0.35 с и 0.45 с), а не после посадки — 30.11 ---------- */
const SWITCH = (() => { try { const s = sessionStorage.getItem('vv-switch'); sessionStorage.removeItem('vv-switch'); return s; } catch (_) { return null; } })();
async function arrive() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) scrollTo(0, 0);
  const unswitch = () => document.documentElement.classList.remove('vv-switch', 'vv-switch-next', 'vv-switch-prev');
  if (REDUCE || location.hash) { sheet.style.visibility = 'visible'; backdrop.classList.add('dim'); land(); RV.forEach((el) => el.classList.add('in')); unswitch(); return; }
  const first = firstScreen();
  if (SWITCH) {
    /* пришли стрелкой из соседнего блока: страница уже на месте с первого кадра, въезд листа делает переход между страницами (lesson.css) */
    backdrop.classList.add('dim'); sheet.style.visibility = 'visible';
    RV.forEach((el) => { if (inView(el)) el.classList.add('in'); }); land();
    setTimeout(unswitch, 700);
    return;
  }
  const r = sheet.getBoundingClientRect(), W = r.width, H = sheet.offsetHeight;
  const cw = Math.min(300, W), ch = 404, side0 = (W - cw) / 2;
  const x0 = innerWidth < 760 ? innerWidth * .5 : innerWidth * .74, y0 = -ch * .75;
  const DX = x0 - (r.left + W / 2), DY = y0 - (r.top + ch / 2);
  const Hv = Math.min(H, innerHeight - r.top + 40);
  const set = (dx, dy, rot, side, bot, rad) => {
    sheet.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
    sheet.style.clipPath = 'inset(0px ' + side.toFixed(1) + 'px ' + bot.toFixed(1) + 'px ' + side.toFixed(1) + 'px round ' + rad.toFixed(1) + 'px)';
  };
  sheet.classList.add('flying');
  sheet.style.transformOrigin = (W / 2) + 'px ' + (ch / 2) + 'px';
  set(DX, DY, -10, side0, H - ch, 20);
  sheet.style.visibility = 'visible';
  requestAnimationFrame(() => requestAnimationFrame(() => backdrop.classList.add('dim')));
  await wait(80);
  let shown = false;
  await tween(1050, (p) => p, (p) => {
    const e = EO(p), e2 = EO(Math.max(0, p * 1050 - 450) / 500);
    if (!shown && p * 1050 >= 350) { shown = true; land(first); }
    set(DX * (1 - e), DY * (1 - e), -10 * (1 - e), side0 * (1 - e), (H - ch) - (Hv - ch) * e2, 20 + 8 * e);
  });
  sheet.style.transform = ''; sheet.style.clipPath = ''; sheet.classList.remove('flying');
}

/* ---------- крестик: главная раскрывается кругом от крестика, как волна по воде, и срезает урок (components/PageTransition.astro).
   Где переходов между страницами нет — по-старому: текст гаснет волной вниз, лист уходит вниз за экран ---------- */
const VT = 'CSSViewTransitionRule' in window && !REDUCE;
const wipeFrom = (el) => { try { const r = el.getBoundingClientRect(); sessionStorage.setItem('vv-wipe', JSON.stringify({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) })); } catch (_) {} };
let closing = false;
async function closeLesson(e) {
  if (e) e.preventDefault();
  if (closing) return; closing = true;
  menu.close();
  if (VT) wipeFrom(xBtn);
  const vis = VT ? [] : RV.filter((el) => el.classList.contains('in') && inView(el));
  if (!VT) document.body.classList.add('closing');
  vis.forEach((el, k) => { el.style.setProperty('--d', (k * .03) + 's'); el.classList.remove('in'); });
  if (!REDUCE && !VT) {
    await wait(140);
    sheet.style.transition = 'transform .55s cubic-bezier(.55,.085,.68,.53)';
    sheet.style.transform = 'translate3d(0,' + (innerHeight + 80) + 'px,0) rotate(4deg)';
    await wait(560);
  }
  let fromHome = false;
  try { const ref = new URL(document.referrer); fromHome = ref.origin === location.origin && ref.pathname === '/'; } catch (_) {}
  if (fromHome && history.length > 1) history.back(); else location.href = xBtn.getAttribute('href');
}
xBtn.addEventListener('click', closeLesson);

/* ---------- стрелки ← → в шапке: переход сразу, без паузы — старый лист уезжает и гаснет, новый одновременно въезжает (lesson.css) ---------- */
document.querySelectorAll('[data-switch]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (closing) return; closing = true;
  menu.close();
  const dir = a.dataset.switch;
  try { sessionStorage.setItem('vv-switch', dir); } catch (_) {}
  document.documentElement.classList.add('vv-leaving');      // имя перехода у листа — чтобы он ехал отдельно от страницы
  location.href = a.href;
}));

addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  closing = false; document.body.classList.remove('closing'); document.documentElement.classList.remove('vv-leaving');
  sheet.style.transition = ''; sheet.style.transform = ''; sheet.style.opacity = ''; sheet.style.visibility = 'visible';
  RV.forEach((el) => { el.style.setProperty('--d', '0s'); el.classList.add('in'); });
  backdrop.classList.add('dim'); if (fo) { resetFolder(fo); opening = false; }
});

/* ---------- оглавление: активный раздел и перетекающий индикатор; прогресс чтения на рельсе ---------- */
(() => {
  const toc = document.getElementById('toc'), thumb = document.getElementById('tthumb');
  const links = [...toc.querySelectorAll('a')], secs = links.map((a) => document.querySelector(a.hash));
  let act = -1, lockUntil = 0, prev = null, tm = 0;
  const box = (a) => { const o = thumb.parentElement.getBoundingClientRect(), r = a.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
  const apply = (b, ms) => { thumb.style.transitionDuration = ms + 'ms'; thumb.style.left = b.x + 'px'; thumb.style.top = b.y + 'px'; thumb.style.width = b.w + 'px'; thumb.style.height = b.h + 'px'; };
  function move(i, instant) {
    const b = box(links[i]); clearTimeout(tm);
    if (!prev || instant || REDUCE) { apply(b, 0); prev = b; return; }
    /* перетекание: сначала растягивается на старый и новый пункт, потом стягивается к новому — 0.35 с всего */
    const u = { x: Math.min(prev.x, b.x), y: Math.min(prev.y, b.y) };
    u.w = Math.max(prev.x + prev.w, b.x + b.w) - u.x; u.h = Math.max(prev.y + prev.h, b.y + b.h) - u.y;
    apply(u, 160); tm = setTimeout(() => apply(b, 190), 160); prev = b;
  }
  function setAct(i, instant) {
    if (i === act) return; act = i;
    links.forEach((a, k) => a.classList.toggle('on', k === i));
    move(i, instant);
    if (getComputedStyle(toc).position === 'fixed') toc.scrollTo({ left: box(links[i]).x - 40, behavior: instant ? 'auto' : 'smooth' });
  }
  function spy() {
    if (performance.now() < lockUntil) return;
    const line = innerHeight * .32; let i = 0;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top <= line) i = k; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length - 1;
    setAct(i);
  }
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault(); if (closing || !secs[i]) return;
    lockUntil = performance.now() + 1100; setAct(i);
    secs[i].scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
  }));
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; spy(); progress(); }); }, { passive: true });
  addEventListener('scrollend', () => { lockUntil = 0; spy(); });
  addEventListener('resize', () => { prev = null; const i = act; act = -1; setAct(Math.max(0, i), true); });
  setAct(0, true);

  const rp = document.querySelector('.rprog');
  const pct = document.getElementById('rpPct'), bar = document.getElementById('rpBar'), left = document.getElementById('rpLeft');
  const MIN = Number(rp?.dataset.min || 8), DONE = rp?.dataset.next || 'дочитано';
  let readSent = false;
  function progress() {
    const r = sheet.getBoundingClientRect(), top0 = parseFloat(getComputedStyle(document.querySelector('.desk')).paddingTop);
    const p = Math.max(0, Math.min(1, (top0 - r.top) / Math.max(1, r.height - innerHeight + top0)));
    if (p >= .95 && !readSent && landed) { readSent = true; goal('lesson_read', { page: location.pathname }); }
    if (!pct) return;
    pct.textContent = Math.round(p * 100) + '%'; bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    left.textContent = p >= .99 ? DONE : '≈ ' + Math.ceil(MIN * (1 - p)) + ' мин до конца';
  }
  progress();
})();

/* ---------- карточка видео: щелчок — плеер на месте обложки ---------- */
(() => {
  const card = document.getElementById('s-video'), v = document.getElementById('vvid'), b = document.getElementById('vplay');
  if (!card || !v || !b) return;
  b.addEventListener('click', () => { goal('video_play', { page: location.pathname }); v.hidden = false; card.classList.add('playing'); v.play().catch(() => {}); });
  v.addEventListener('ended', () => goal('video_end', { page: location.pathname }));
})();

/* ---------- практика: шаги отмечаются щелчком ---------- */
const STEPS = [...document.querySelectorAll('.st')];
let practiceSent = false;
STEPS.forEach((b) => b.addEventListener('click', () => {
  b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  if (!practiceSent && STEPS.every((x) => x.getAttribute('aria-pressed') === 'true')) { practiceSent = true; goal('practice_done', { page: location.pathname }); }
}));

/* ---------- папка следующего блока: открывается тем же полётом, что на главной; «готовится» — не открывается ---------- */
const fo = document.getElementById('nbFolder');
let opening = false;
function openFolder(e) {
  if (e) e.preventDefault();
  if (!fo || !fo.getAttribute('href') || opening || closing) return;
  opening = true; fo.classList.add('opening');
  if (VT) wipeFrom(fo);
  goal('open_block', { from: location.pathname });
  flyFolder(fo, () => { location.href = fo.href; });
}
if (fo) fo.addEventListener('click', openFolder);
const go = document.getElementById('nbGo'); if (go) go.addEventListener('click', openFolder);

(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(arrive));
