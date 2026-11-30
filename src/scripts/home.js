// Главная: сцены и счётчик, колесо блоков курса, полка папок статей, лента раздач, письмо с квитанцией и QR, меню-колесо.
// Поведение перенесено из эскиза эскиз/главная-v7.html; башня — отдельно, tower.js.
import qrcode from 'qrcode-generator';
import { EO, DE, SM, REDUCE, initQ, initMenu, flyFolder, resetFolder, goal } from './common.js';

initQ();
const $ = (id) => document.getElementById(id);

/* ===== раздачи: лента постеров со списком и листалкой ===== */
(() => {
  const strip = $('ppStrip'); if (!strip) return;
  const P = [...strip.querySelectorAll('.poster')], L = [...document.querySelectorAll('#ppIndex button')], cnt = $('ppCount');
  P.forEach((p, i) => p.style.setProperty('--py', ((i % 2) * 36) + 'px'));
  let cur = -1;
  const sync = () => {
    const c = strip.scrollLeft + strip.clientWidth / 2; let best = 0, bd = 1e9;
    P.forEach((p, i) => { const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - c); if (d < bd) { bd = d; best = i; } });
    if (best === cur) return; cur = best;
    P.forEach((p, i) => p.classList.toggle('on', i === best)); L.forEach((b, i) => b.classList.toggle('on', i === best)); cnt.textContent = (best + 1) + '/' + P.length;
  };
  const go = (i) => { i = Math.max(0, Math.min(P.length - 1, i)); const p = P[i]; strip.scrollTo({ left: p.offsetLeft + p.offsetWidth / 2 - strip.clientWidth / 2, behavior: 'smooth' }); };
  strip.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  L.forEach((b, i) => b.addEventListener('click', () => go(i)));
  $('ppPrev').addEventListener('click', () => go(cur - 1));
  $('ppNext').addEventListener('click', () => go(cur + 1));
  let d = null;
  strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; d = { x: e.clientX, s: strip.scrollLeft, moved: false }; strip.classList.add('drag'); });
  addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 5) d.moved = true; strip.scrollLeft = d.s - dx; });
  // привязка к постеру включается только после плавной докрутки: иначе браузер сам дёргает ленту к ближайшему постеру в момент отпускания
  const unDrag = () => strip.classList.remove('drag');
  addEventListener('pointerup', () => { if (!d) return; const was = d; d = null; sync(); go(cur); strip.addEventListener('scrollend', unDrag, { once: true }); setTimeout(unDrag, 900); if (was.moved) strip.addEventListener('click', (ev) => ev.preventDefault(), { once: true, capture: true }); });
  strip.addEventListener('click', (e) => { const p = e.target.closest('.poster'); if (!p) return; const i = P.indexOf(p); if (i !== cur) { e.preventDefault(); go(i); } });
  requestAnimationFrame(() => { go(0); sync(); });
})();

/* ===== консультация: письмо, квитанция, штамп ===== */
(() => {
  const L = $('letterForm'); if (!L) return;
  const TG = L.dataset.tg, MAIL = L.dataset.email;
  const pick = (id) => { const b = $(id); b.addEventListener('click', (e) => { const x = e.target.closest('button'); if (!x) return; [...b.children].forEach((c) => c.classList.toggle('on', c === x)); upd(); }); return () => b.querySelector('.on').textContent; };
  const topic = pick('lTopic'), block = pick('lBlock');
  const txt = $('lText'), from = $('lFrom'), st = $('rStatus');
  $('ldate').textContent = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  $('rNo').textContent = 'VV-' + String(Math.floor(Math.random() * 9000) + 1000);
  // тема без блока («Просто вопрос»): строка «блок» прячется в письме и квитанции и не уходит в текст
  const noBlock = () => $('lTopic').querySelector('.on').hasAttribute('data-noblock');
  const blockPart = () => (noBlock() ? '' : ', блок ' + block());
  function upd() {
    const nb = noBlock(); $('lBlockRow').hidden = nb; $('rBlockRow').hidden = nb;
    $('rTopic').textContent = topic(); $('rBlock').textContent = block();
    const ready = txt.value.trim().length > 10; st.textContent = ready ? 'готово к отправке' : 'пишется'; st.classList.toggle('ready', ready);
  }
  txt.addEventListener('input', upd); from.addEventListener('input', upd);
  const body = () => 'Павел, привет! Пишу из курса VibeVuz' + blockPart() + '. Тема: ' + topic() + '.\n\n' + (txt.value.trim() || '…') + (from.value.trim() ? '\n\n' + from.value.trim() : '');
  const send = (open) => {
    const s = $('stamp'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
    L.classList.add('press'); setTimeout(() => L.classList.remove('press'), 180);
    st.textContent = 'отправлено'; st.classList.add('ready');
    setTimeout(open, 450);
  };
  const goalBlock = () => (noBlock() ? '—' : block());
  $('lTg').addEventListener('click', () => { goal('letter_tg', { block: goalBlock(), topic: topic() }); }, { capture: true });
  $('lMail').addEventListener('click', () => { goal('letter_mail', { block: goalBlock(), topic: topic() }); }, { capture: true });
  $('lTg').addEventListener('click', () => send(() => {
    try { navigator.clipboard && navigator.clipboard.writeText(body()); } catch (e) {}
    window.open('https://t.me/' + TG + '?text=' + encodeURIComponent(body()), '_blank', 'noopener');
  }));
  $('lMail').addEventListener('click', () => send(() => { location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('VibeVuz: ' + topic() + blockPart()) + '&body=' + encodeURIComponent(body()); }));
})();

/* ===== сцены: проявление, тон шапки, счётчик, «следующая сцена» ===== */
const slides = [...document.querySelectorAll('.slide')];
(() => {
  const cnt = $('cntNow');
  slides.forEach((s) => [...s.querySelectorAll('.rv')].forEach((el, k) => el.style.setProperty('--d', (k * .08).toFixed(2) + 's')));
  let cur = 0;
  const activate = (i) => {
    cur = i; const s = slides[i];
    s.classList.add('in');
    document.body.dataset.tone = s.dataset.tone;
    cnt.textContent = String(i + 1).padStart(2, '0');
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) activate(slides.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
  slides.forEach((s) => io.observe(s));
  $('nextSlide').addEventListener('click', () => { const n = slides[Math.min(slides.length - 1, cur + 1)]; n.scrollIntoView({ behavior: 'smooth' }); });
  activate(0);
})();

/* ===== полка папок статей: слежение, бросок, магнит, наклон, сон в покое ===== */
/* 30.11: тяжелее и спокойнее — без изгиба листов от скорости (листы протыкали обложку), наклон слабее;
   за край тянется и там остаётся, но крайняя папка всегда видна — магнит работает только между первой и последней */
(() => {
  const stage = $('shelf'); if (!stage) return;
  const F = [...stage.querySelectorAll('.folder')], N = F.length;
  const parts = F.map((el) => ({ cover: el.querySelector('.cover'), l1: el.querySelector('.l1'), l2: el.querySelector('.l2'), z: -1, b: 999, b2: 999 }));
  const ruler = $('ruler'), rb = [...ruler.querySelectorAll('button')], rth = ruler.querySelector('.seg-thumb');
  const si = { num: $('siNum'), title: $('siTitle'), out: $('siOut'), cls: $('siCls'), xp: $('siXp') };
  const P = { yaw: 58, damp: .045, dragDamp: .075, inject: .2, wheel: .5556, magnet: .045, wiggle: .2, calm: .02 };
  let G, PUSH, ZL, E; const size = () => { const m = innerWidth < 760; G = m ? 96 : 158; PUSH = m ? 120 : 210; ZL = m ? 90 : 140; E = Math.max(0, innerWidth / 2 - (m ? 130 : 320)); wake(); };   // E — насколько крайнюю папку можно увести от центра
  let q = 0, J = 0, buf = 0, lastIn = -1e4, qPrev = 0, cur = -1, drag = null, hover = -1, flight = null, started = null, running = false, quiet = 0, last = 0;
  const lean = F.map(() => ({ x: 0, v: 0 })), peek = F.map(() => 0);
  const maxJ = () => (N - 1) * G, clampJ = () => { J = Math.min(maxJ() + E, Math.max(-E, J)); }, inRange = () => J >= 0 && J <= maxJ();
  const spring = (s, target, k, d, r) => { s.v += (target - s.x) * k * r; s.v *= Math.pow(1 - d, r); s.x += s.v * r; return Math.abs(s.v) + Math.abs(target - s.x); };
  function wake() { if (running) return; running = true; quiet = 0; last = performance.now(); requestAnimationFrame(tick); }
  const setInfo = (u) => {
    if (u === cur) return; cur = u; const el = F[u];
    si.num.textContent = (stage.dataset.k || 'блок') + ' ' + String(u + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0'); si.title.textContent = el.dataset.title; si.out.textContent = el.dataset.out;
    si.cls.textContent = el.dataset.cls; si.xp.textContent = el.dataset.xp;
    const soon = !el.getAttribute('href'); si.xp.classList.toggle('c-err', soon); si.xp.classList.toggle('c-acc', !soon);   // «в разработке» — красным
    rb.forEach((b, i) => b.classList.toggle('on', i === u)); rth.style.left = rb[u].offsetLeft + 'px'; rth.style.width = rb[u].offsetWidth + 'px';
  };
  const goTo = (i) => { buf = 0; J = Math.max(0, Math.min(N - 1, i)) * G; clampJ(); lastIn = performance.now(); wake(); };
  const open = (i) => {
    if (flight) return;
    if (Math.abs(i * G - q) > G * .35) { goTo(i); return; }
    if (!F[i].getAttribute('href')) return;                       // папка «готовится» — не открывается
    goal('open_folder', { folder: i + 1 });
    if (REDUCE) { location.href = F[i].href; return; }
    flight = { i, t0: performance.now() + 80, nav: false }; wake();
  };
  new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting && started === null) { started = REDUCE ? -1e9 : performance.now(); o.disconnect(); wake(); } }), { threshold: .3 }).observe(stage);
  function tick(now) {
    const r = Math.min(now - last, 50) / 16.667; last = now; let act = 0;
    if (Math.abs(buf) > .01) { const e = buf * DE(P.inject, r); J += e; buf -= e; clampJ(); act++; } else buf = 0;
    const idle = now - lastIn;
    if (!drag && Math.abs(buf) < .5 && idle > 90 && inRange()) { const st = Math.round(J / G) * G; J += (st - J) * DE(P.magnet * Math.min(1, (idle - 90) / 400), r); if (Math.abs(st - J) > .05) act++; }
    q += (J - q) * DE(drag ? P.dragDamp : P.damp, r); if (Math.abs(J - q) > .05) act++;
    const vel = r > 0 ? (q - qPrev) / r : 0; qPrev = q;
    const o = Math.tanh(vel * .05) * P.wiggle, calm = 1 / (1 + Math.abs(vel) * P.calm);
    const u = Math.min(N - 1, Math.max(0, Math.round(q / G))); setInfo(u);
    const d = SM(Math.max(0, 1 - Math.abs(u * G - q) / (G * .9)));
    const t0 = started === null ? -1 : now - started; if (t0 >= 0 && t0 < 2300) act++;
    const slideIn = started === null ? G * 1.4 : G * 1.4 * (1 - EO(t0 / 2200));
    for (let n = 0; n < N; n++) {
      const el = F[n], pt = parts[n];
      const i = n * G - q + slideIn, a = SM(Math.max(0, 1 - Math.abs(i) / (G * .9)));
      const rise = started === null ? 0 : EO(Math.max(0, t0 - n * 50) / 1800);
      const pk = (n === u && n === hover && !drag && d > .85 && !flight && F[n].getAttribute('href')) ? calm : 0;   // папка «в разработке» пустая — не приоткрывается
      const pd = pk - peek[n]; peek[n] += pd * DE(pk > peek[n] ? .13 : .11, r); if (Math.abs(pd) > .002) act++;
      if (!REDUCE) { if (spring(lean[n], -o * .09, .08, .45, r) > 1e-4) act++; }
      const x = i + Math.sign(i) * (PUSH + peek[u] * 120) * d * (1 - a);
      let y = (1 - rise) * 480, cov = -24 * peek[n], l2t = 'translateZ(-4px) translateX(' + (96 * peek[n]).toFixed(1) + 'px) rotateZ(' + (3 * peek[n]).toFixed(2) + 'deg)';
      let b1 = 0, b2 = 8 * peek[n];
      if (flight && flight.i === n && now > flight.t0) {
        const p = Math.min(1, (now - flight.t0) / 700); act++;
        cov = -115 * EO(p * 1.3);
        const lift = p * p * p;
        l2t = 'translateZ(' + (-4 + 220 * lift).toFixed(1) + 'px) translate3d(' + (40 * p).toFixed(1) + 'px,' + (-innerHeight * .75 * lift).toFixed(1) + 'px,0) rotateZ(' + (-9 * p).toFixed(2) + 'deg)';
        b2 = -42 * Math.sin(Math.PI * Math.min(1, p * 1.1));
        if (p >= .55 && !flight.nav) { flight.nav = true; location.href = el.href; }
      }
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + (ZL * a).toFixed(1) + 'px) rotateY(' + (P.yaw * (1 - a)).toFixed(2) + 'deg) rotateZ(' + lean[n].x.toFixed(4) + 'rad) scale(' + (1 + .12 * a).toFixed(4) + ')';
      const z = 100 - Math.round(Math.abs(i) / G * 10); if (z !== pt.z) { pt.z = z; el.style.zIndex = z; }
      pt.cover.style.transform = 'rotateY(' + cov.toFixed(2) + 'deg)';
      pt.l2.style.transform = l2t;
      if (Math.abs(b1 - pt.b) > .05) { pt.b = b1; el.style.setProperty('--b', b1.toFixed(2) + 'deg'); }
      if (Math.abs(b2 - pt.b2) > .05) { pt.b2 = b2; el.style.setProperty('--b2', b2.toFixed(2) + 'deg'); }
    }
    stage.style.cursor = drag && drag.moved ? 'grabbing' : hover === -1 ? 'grab' : 'pointer';
    if (drag) act++;
    quiet = act ? 0 : quiet + 1;
    if (quiet > 12) { running = false; return; }
    requestAnimationFrame(tick);
  }
  size(); addEventListener('resize', size);
  const idxOf = (e) => { const f = e.target.closest && e.target.closest('.folder'); return f ? F.indexOf(f) : -1; };
  stage.addEventListener('wheel', (e) => { const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!dx) return; const at = J + buf; if ((dx < 0 && at <= .5) || (dx > 0 && at >= maxJ() - .5)) return; e.preventDefault(); buf += dx * P.wheel; buf = Math.max(Math.min(0, J) - J, Math.min(Math.max(maxJ(), J) - J, buf)); lastIn = performance.now(); wake(); }, { passive: false });   // колесо за край не уводит
  stage.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; drag = { id: e.pointerId, x: e.clientX, j0: J, moved: false, hist: [[e.clientX, performance.now()]] }; buf = 0; stage.setPointerCapture(e.pointerId); wake(); });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') { const h = idxOf(e); if (h !== hover) { hover = h; wake(); } }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true;
    J = drag.j0 - dx * 1.1; clampJ(); lastIn = performance.now();
    drag.hist.push([e.clientX, performance.now()]); if (drag.hist.length > 6) drag.hist.shift();
  });
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const dd = drag; drag = null; stage.releasePointerCapture(e.pointerId);
    if (!dd.moved) { const i = hover !== -1 ? hover : idxOf(e); if (i !== -1) open(i); return; }
    const h = dd.hist, a = h[0], b = h[h.length - 1]; J -= (b[0] - a[0]) / Math.max(1, b[1] - a[1]) * 140; clampJ(); lastIn = performance.now(); wake();
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', () => { hover = -1; wake(); });
  stage.addEventListener('click', (e) => e.preventDefault());
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.round(J / G) + (e.key === 'ArrowRight' ? 1 : -1)); }
    else if (e.key === 'Enter') { e.preventDefault(); open(Math.round(q / G)); }
  });
  rb.forEach((b, i) => b.addEventListener('click', () => goTo(i)));
  addEventListener('pageshow', (e) => { if (e.persisted) { flight = null; wake(); } });
})();

/* ===== мини-курс: названия на дуге + папки блоков на большой дуге от того же центра ===== */
(() => {
  const box = $('wheel'); if (!box) return;
  const I = [...box.querySelectorAll('.witem')], N = I.length;
  const C = [...box.querySelectorAll('.chub .folder')];
  const STEP = 10;
  let A = 70, V = 0, T = 0, last = 0, lastIn = -1e4, cur = -1, drag = null, running = false, quiet = 0, opening = false;
  const clampT = () => { T = Math.max(0, Math.min((N - 1) * A, T)); };
  function wake() { if (running) return; running = true; quiet = 0; last = performance.now(); requestAnimationFrame(tick); }
  function tick(now) {
    const r = Math.min(now - last, 50) / 16.667; last = now; let act = 0;
    if (!drag && now - lastIn > 160) { const s = Math.round(T / A) * A; T += (s - T) * DE(.12, r); }
    V += (T - V) * DE(.14, r); if (Math.abs(T - V) > .1) act++;
    const H = box.clientHeight, W = box.clientWidth;
    const RR = Math.max(360, H * 1.1), cx = Math.min(W * .06, 90) - RR, R2 = RR + Math.max(520, W * .66);
    const small = innerWidth < 1100;
    I.forEach((el, n) => {
      const th = (n * A - V) / A * STEP, a = Math.abs(th);
      el.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,-50%,0) rotate(' + th.toFixed(2) + 'deg) translateX(' + RR.toFixed(1) + 'px) scale(' + (1 - .32 * Math.min(1, a / 40)).toFixed(4) + ')';
      el.style.opacity = (a > 60 ? 0 : 1 - Math.max(0, (a - 20) / 40)).toFixed(3);
      el.style.filter = a < 3 ? 'none' : 'blur(' + Math.min(7, (a - 3) * .3).toFixed(1) + 'px) brightness(' + (1 - Math.min(.5, a / 60)).toFixed(2) + ')';
    });
    C.forEach((el, n) => {
      if (small) { el.style.display = n === cur ? '' : 'none'; return; }
      el.style.display = '';
      const th = (n * A - V) / A * STEP, a = Math.abs(th);
      el.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,0,0) rotate(' + th.toFixed(2) + 'deg) translateX(' + R2.toFixed(0) + 'px) scale(' + (.86 - .26 * Math.min(1, a / 30)).toFixed(4) + ')';
      el.style.opacity = (a > 40 ? 0 : 1 - Math.min(.7, a / 22)).toFixed(3);
      el.style.filter = a < 2 ? 'none' : 'blur(' + Math.min(9, a * .45).toFixed(1) + 'px)';
      el.style.zIndex = 100 - Math.round(a);
    });
    const u = Math.max(0, Math.min(N - 1, Math.round(V / A)));
    if (u !== cur) { cur = u; I.forEach((x, i) => x.classList.toggle('on', i === u)); C.forEach((x, i) => x.classList.toggle('on', i === u)); if (small) C.forEach((el, n) => { el.style.display = n === cur ? '' : 'none'; }); }
    if (drag) act++;
    quiet = act ? 0 : quiet + 1; if (quiet > 12) { running = false; return; }
    requestAnimationFrame(tick);
  }
  addEventListener('resize', wake);
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) wake(); }), { threshold: .1 }).observe(box);
  const openFolder = (i) => {
    const fo = C[i];
    if (opening || !fo || !fo.getAttribute('href')) return;    // блок «готовится» — не открывается
    opening = true;
    // урок раскроется кругом от папки (components/PageTransition.astro)
    if ('CSSViewTransitionRule' in window && !REDUCE) { try { const r = fo.getBoundingClientRect(); sessionStorage.setItem('vv-wipe', JSON.stringify({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) })); } catch (_) {} }
    goal('open_block', { block: i + 1, from: 'home' });
    flyFolder(fo, () => { location.href = fo.href; });
  };
  addEventListener('pageshow', (e) => { if (e.persisted) { opening = false; C.forEach(resetFolder); } });
  const pick = (i) => { if (i === cur && Math.abs(V - i * A) < A * .3) openFolder(i); else { T = i * A; lastIn = performance.now(); wake(); } };
  box.addEventListener('wheel', (e) => { const before = T; T += e.deltaY * .6; clampT(); if (T !== before) { e.preventDefault(); lastIn = performance.now(); wake(); } }, { passive: false });
  box.addEventListener('pointerdown', (e) => { drag = { y: e.clientY, t0: T, moved: false }; box.setPointerCapture(e.pointerId); wake(); });
  box.addEventListener('pointermove', (e) => { if (!drag) return; const dy = e.clientY - drag.y; if (Math.abs(dy) > 5) drag.moved = true; T = drag.t0 - dy; clampT(); lastIn = performance.now(); });
  box.addEventListener('pointerup', (e) => {
    const d = drag; drag = null; wake(); if (d && d.moved) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const it = el && (el.closest('.witem') || el.closest('.chub .folder')); if (!it) return;
    pick(it.classList.contains('witem') ? I.indexOf(it) : C.indexOf(it));
  });
  box.addEventListener('click', (e) => e.preventDefault());
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); T = (Math.round(T / A) + (e.key === 'ArrowDown' ? 1 : -1)) * A; clampT(); lastIn = performance.now(); wake(); }
    else if (e.key === 'Enter') { e.preventDefault(); openFolder(cur); }
  });
  wake();
})();

/* ===== меню-колесо сцен: щелчок прокручивает к сцене ===== */
const curScene = () => { const c = innerHeight / 2; let best = 0; slides.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= c && r.bottom > c) best = i; }); return best; };
initMenu({ here: curScene, go: (i) => slides[i].scrollIntoView({ behavior: 'smooth' }) });

/* ===== раздачи: постеры колышутся, когда ленту несут влево-вправо ===== */
/* 30.11: тяжёлые листы — скорость ленты сглаживается (тяга мышью даёт рывки между кадрами), угол не больше 6°,
   пружина мягкая и с затуханием: после остановки одно-два качания, а не дрожь */
(() => {
  const strip = $('ppStrip'); if (!strip) return;
  const P = [...strip.querySelectorAll('.poster')];
  P.forEach((p) => { const s = document.createElement('span'); s.className = 'shine'; p.appendChild(s); });
  const st = P.map((p, i) => ({ fl: { x: 0, v: 0 }, on: 0, k: .026 * (1 + .12 * (i % 3)) }));
  let x0 = strip.scrollLeft, last = 0, running = false, quiet = 0, vs = 0;
  const spring = (s, target, k, d, r) => { s.v += (target - s.x) * k * r; s.v *= Math.pow(1 - d, r); s.x += s.v * r; return Math.abs(s.v) + Math.abs(target - s.x); };
  function wake() { if (running) return; running = true; quiet = 0; last = performance.now(); requestAnimationFrame(tick); }
  function tick(now) {
    const r = Math.min(now - last, 50) / 16.667; last = now;
    const x = strip.scrollLeft, vel = (x - x0) / Math.max(r, .001); x0 = x;
    vs += (vel - vs) * DE(.12, r);
    let act = Math.abs(vs) > .2 ? 1 : 0;
    const target = Math.abs(vs) < .4 ? 0 : Math.max(-6, Math.min(6, -vs * .18));
    P.forEach((p, i) => {
      const s = st[i];
      if (spring(s.fl, target, s.k, .13, r) > .02) act++; s.fl.x = Math.max(-7, Math.min(7, s.fl.x));
      const on = p.classList.contains('on') ? 1 : 0; const d = on - s.on; s.on += d * DE(.12, r); if (Math.abs(d) > .002) act++;
      p.style.setProperty('--sw', s.fl.x.toFixed(2) + 'deg');
      p.style.setProperty('--gl', Math.min(1, Math.abs(s.fl.x) / 30).toFixed(3));
      p.style.setProperty('--on', s.on.toFixed(3));
    });
    quiet = act ? 0 : quiet + 1; if (quiet > 12) { running = false; return; }
    requestAnimationFrame(tick);
  }
  strip.addEventListener('scroll', wake, { passive: true });
  strip.addEventListener('pointermove', wake);
  document.querySelectorAll('#ppIndex button, #ppPrev, #ppNext').forEach((b) => b.addEventListener('click', () => setTimeout(wake, 30)));
  wake();
})();

/* ===== QR-код на Telegram-канал в квитанции (генератор — в сборке, не с CDN) ===== */
(() => {
  const el = $('qr'); if (!el) return;
  const q = qrcode(0, 'M'); q.addData(el.dataset.url || 'https://t.me/vibevuz'); q.make();
  el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
})();
