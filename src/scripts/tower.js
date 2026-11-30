// Сцена «Старт»: башня из брусков на three.js + физика cannon-es (обе библиотеки — в сборке, не с CDN).
// Щелчок стреляет шаром, «Собрать заново» возвращает бруски; справа — статистика раундов этой вкладки (sessionStorage).
// Перенесено из эскиза эскиз/главная-v7.html без изменений поведения.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { goal } from './goals.js';
let playSent = false;   // цель «играл с башней» — один раз за визит страницы

const host = document.getElementById('tower');
if (host) {
  /* башня из брусков: щелчок стреляет шаром, башня рушится с физикой, «Собрать заново» возвращает бруски на места */
  const canvas = host.querySelector('canvas'), btn = document.getElementById('rebuild');
  const TXT_FIRST = btn.dataset.first, TXT_AGAIN = btn.dataset.again;   // подписи кнопки — из главная.yaml
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
  const look = new THREE.Vector3(0, 4.6, 0);
  const camBase = { r: 25, a: .62, h: 9 };
  let camA = camBase.a, camATarget = camBase.a;
  const placeCam = () => { cam.position.set(Math.sin(camA) * camBase.r, camBase.h, Math.cos(camA) * camBase.r); cam.lookAt(look); };
  
  scene.add(new THREE.HemisphereLight(0xffffff, 0xC9BFFF, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(7, 16, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -6, near: 1, far: 50 }); sun.shadow.bias = -.0004; sun.shadow.radius = 4;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .16 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82 * 1.7, 0) });
  world.allowSleep = true; world.solver.iterations = 24; world.broadphase = new CANNON.SAPBroadphase(world);
  world.defaultContactMaterial.friction = .5; world.defaultContactMaterial.restitution = .02;
  const floor = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(floor);
  
  // палитра VibeVuz: молочный, белый, сиреневый, фиолетовый, графит
  const PAL = [0xFFFFFF, 0xFFFFFF, 0xF5F2FF, 0xFFFFFF, 0xE8E2FF, 0xA892FF, 0xFFFFFF, 0x805CFF, 0xF5F2FF, 0x1C1932];
  const mats = PAL.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .58, metalness: 0 }));
  const L = 3, H = .6, W = 1, LEVELS = 14;
  const geoX = new RoundedBoxGeometry(L, H, W, 3, .08), geoZ = new RoundedBoxGeometry(W, H, L, 3, .08);
  const blocks = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < LEVELS; i++) for (let j = 0; j < 3; j++) {
    const along = i % 2 === 0, y = H / 2 + i * (H + .002);
    const pos = along ? new THREE.Vector3(0, y, (j - 1) * (W + .01)) : new THREE.Vector3((j - 1) * (W + .01), y, 0);
    const mesh = new THREE.Mesh(along ? geoX : geoZ, mats[Math.floor(rnd() * PAL.length)]);
    mesh.castShadow = mesh.receiveShadow = true; mesh.position.copy(pos); scene.add(mesh);
    const body = new CANNON.Body({ mass: 1, shape: new CANNON.Box(along ? new CANNON.Vec3(L / 2, H / 2, W / 2) : new CANNON.Vec3(W / 2, H / 2, L / 2)), position: new CANNON.Vec3(pos.x, pos.y, pos.z), sleepSpeedLimit: .25, sleepTimeLimit: .4, linearDamping: .04, angularDamping: .08 });
    world.addBody(body); body.sleep();
    blocks.push({ mesh, body, level: i, home: pos.clone(), homeQ: new THREE.Quaternion() });
  }
  
  const balls = [];
  const ballGeo = new THREE.SphereGeometry(.34, 32, 16), ballMat = new THREE.MeshStandardMaterial({ color: 0x805CFF, roughness: .3, metalness: .1, emissive: 0x2a1670 });
  let shots = 0, anim = null, running = false, quiet = 0, visible = false, last = 0;
  
  function resize() { const r = host.getBoundingClientRect(); if (!r.width || !r.height) return; renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; if (r.width > 760) cam.setViewOffset(r.width, r.height, -r.width * .155, -r.height * .02, r.width, r.height); else cam.clearViewOffset(); cam.updateProjectionMatrix(); placeCam(); render(); }
  function render() { renderer.render(scene, cam); }
  function wake() { if (running || !visible) return; running = true; quiet = 0; last = performance.now(); requestAnimationFrame(loop); }
  
  const EOx = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 1 / 20); last = now;
    let act = 0;
    camA += (camATarget - camA) * Math.min(1, dt * 4); if (Math.abs(camATarget - camA) > .0005) { placeCam(); act++; }
    if (anim) {
      act++;
      const t = (now - anim.t0) / anim.dur;
      let done = true;
      blocks.forEach((b, k) => {
        const p = Math.max(0, Math.min(1, (t - k / blocks.length * .74) / .26)); if (p < 1) done = false;
        const e = EOx(p);
        b.mesh.position.lerpVectors(anim.from[k].p, b.home, e);
        b.mesh.quaternion.slerpQuaternions(anim.from[k].q, b.homeQ, e);
      });
      balls.forEach(o => { o.mesh.scale.setScalar(Math.max(.001, 1 - t * 2)); });
      if (done) {
        blocks.forEach(b => { b.body.position.set(b.home.x, b.home.y, b.home.z); b.body.quaternion.set(0, 0, 0, 1); b.body.velocity.setZero(); b.body.angularVelocity.setZero(); b.body.sleep(); });
        balls.splice(0).forEach(o => { scene.remove(o.mesh); world.removeBody(o.body); });
        anim = null;
      }
    } else {
      world.step(1 / 60, dt, 4);
      blocks.forEach(b => { if (b.body.sleepState !== CANNON.Body.SLEEPING) act++; b.mesh.position.copy(b.body.position); b.mesh.quaternion.copy(b.body.quaternion); });
      balls.forEach(o => { o.mesh.position.copy(o.body.position); o.mesh.quaternion.copy(o.body.quaternion); const dd = o.mesh.position.distanceTo(o.s); if (dd > 30) { const f = Math.max(0, 1 - (dd - 30) / 10); o.mesh.material.opacity = f; if (f <= 0) o.dead = true; } if (!o.dead && o.body.sleepState !== CANNON.Body.SLEEPING) act++; });
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].dead) { scene.remove(balls[i].mesh); world.removeBody(balls[i].body); balls.splice(i, 1); }
    }
    render();
    quiet = act ? 0 : quiet + 1;
    if (quiet > 20 || !visible) { running = false; return; }
    requestAnimationFrame(loop);
  }
  
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => {
    if (anim) return;
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const dir = ray.ray.direction.clone();
    const start = cam.position.clone().add(dir.clone().multiplyScalar(2));
    const mesh = new THREE.Mesh(ballGeo, ballMat.clone()); mesh.material.transparent = true; mesh.castShadow = true; scene.add(mesh);
    const body = new CANNON.Body({ mass: 3, shape: new CANNON.Sphere(.34), position: new CANNON.Vec3(start.x, start.y, start.z), linearDamping: .01, sleepSpeedLimit: .3, sleepTimeLimit: .6 });
    body.velocity.set(dir.x * 42, dir.y * 42, dir.z * 42); world.addBody(body);
    balls.push({ mesh, body, s: start.clone() });
    if (balls.length > 10) { const o = balls.shift(); scene.remove(o.mesh); world.removeBody(o.body); }
    blocks.forEach(b => b.body.wakeUp());
    shots++; btn.textContent = TXT_AGAIN; if (!playSent) { playSent = true; goal('tower_play'); }
    wake();
  });
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); camATarget = camBase.a + ((e.clientX - r.left) / r.width - .5) * .5; wake(); });
  canvas.addEventListener('pointerleave', () => { camATarget = camBase.a; wake(); });
  
  function rebuild(from) {
    anim = { t0: performance.now(), dur: reduce ? 1 : 2800, from: from || blocks.map(b => ({ p: b.mesh.position.clone(), q: b.mesh.quaternion.clone() })) };
    shots = 0; btn.textContent = TXT_FIRST;
    wake();
  }
  const scatter = () => blocks.map(b => ({ p: b.home.clone().add(new THREE.Vector3((rnd() - .5) * 14, 6 + rnd() * 8, (rnd() - .5) * 10)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)) }));
  btn.addEventListener('click', () => { const broken = blocks.some(b => b.mesh.position.distanceTo(b.home) > .2); rebuild(broken ? null : scatter()); });
  // прицел за курсором
  const aim = document.getElementById('aim');
  canvas.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); aim.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px)'; aim.classList.add('on'); });
  canvas.addEventListener('pointerleave', () => aim.classList.remove('on'));
  canvas.addEventListener('pointerdown', () => { aim.classList.remove('fire'); void aim.offsetWidth; aim.classList.add('fire'); });
  
  new ResizeObserver(resize).observe(host);
  let intro = false;
  new IntersectionObserver(es => es.forEach(e => {
    visible = e.isIntersecting;
    if (visible && !intro) { intro = true; rebuild(blocks.map((b, k) => ({ p: b.home.clone().add(new THREE.Vector3((rnd() - .5) * 6, 9 + b.level * .6, (rnd() - .5) * 6)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)) }))); }
    if (visible) wake();
  }), { threshold: .05 }).observe(host);
  resize();
  host.classList.add('ready');
  window.__tower = { blocks, balls, get shots() { return shots; }, get anim() { return !!anim; } };
  
  /* ===== статистика раундов: секундомер, выстрелы, сколько снесено; хранится в этой вкладке ===== */
  const tsBox = document.getElementById('tstats');
  // колесо раундов без плашки и подписей: появляется с первым выстрелом
  const tsHub = tsBox.querySelector('.ts-hub'), tsRing = tsBox.querySelector('.ts-ring');
  const TS_KEY = 'vv-tower-rounds', TS_STEP = 9, TS_R = 380;
  let rounds = []; try { rounds = JSON.parse(sessionStorage.getItem(TS_KEY) || '[]'); } catch (e) { rounds = []; }
  rounds.forEach(r => { r.live = false; });
  let round = null, tsRows = [], tsV = 0, tsT = 0, tsLast = 0, tsRun = false, tsQuiet = 0, tsDrag = null;
  const tsSave = () => { try { sessionStorage.setItem(TS_KEY, JSON.stringify(rounds)); } catch (e) {} };
  const tsFmt = ms => { const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0'); };
  const tsTime = r => !r.t0 ? 0 : (r.t1 || Date.now()) - r.t0;
  function tsRowHtml(r) { return '<span class="n">№ ' + String(r.n).padStart(2, '0') + '</span><span class="tm">' + tsFmt(tsTime(r)) + '</span><span class="sh">' + r.shots + ' выстр.</span><span class="pc">' + Math.round(r.pct * 100) + '%</span>'; }
  function tsBuild() {
    tsHub.innerHTML = ''; tsRows = rounds.map(r => { const el = document.createElement('div'); el.className = 'ts-row' + (r.live ? ' live' : '') + (r.t1 && r.pct >= .9 ? ' done' : ''); el.innerHTML = tsRowHtml(r); tsHub.appendChild(el); return el; });
    tsBox.classList.toggle('has', rounds.length > 0);
    tsT = 0; tsWake();
  }
  function tsWake() { if (tsRun) return; tsRun = true; tsQuiet = 0; tsLast = performance.now(); requestAnimationFrame(tsTick); }
  function tsTick(now) {
    const r = Math.min(now - tsLast, 50) / 16.667; tsLast = now;
    if (!tsDrag) { const s = Math.round(tsT / TS_STEP) * TS_STEP; tsT += (s - tsT) * (1 - Math.pow(.86, r)); }
    tsV += (tsT - tsV) * (1 - Math.pow(.84, r));
    tsRows.forEach((el, i) => {
      const th = -(i * TS_STEP - tsV), a = Math.abs(th);
      el.style.transform = 'rotate(' + th.toFixed(2) + 'deg) translateX(' + (-TS_R) + 'px) scale(' + (1 - .25 * Math.min(1, a / 30)).toFixed(3) + ')';
      el.style.opacity = (a > 40 ? 0 : 1 - Math.min(.75, a / 26)).toFixed(3);
      el.style.filter = a < 3 ? 'none' : 'blur(' + Math.min(3, a * .1).toFixed(1) + 'px)';
    });
    const act = Math.abs(tsT - tsV) > .02 || tsDrag;
    tsQuiet = act ? 0 : tsQuiet + 1; if (tsQuiet > 10) { tsRun = false; return; }
    requestAnimationFrame(tsTick);
  }
  const tsClamp = () => { tsT = Math.max(0, Math.min(Math.max(0, rounds.length - 1) * TS_STEP, tsT)); };
  tsRing.addEventListener('wheel', e => { if (rounds.length < 2) return; const b = tsT; tsT += e.deltaY * .05; tsClamp(); if (tsT !== b) { e.preventDefault(); tsWake(); } }, { passive: false });
  tsRing.addEventListener('pointerdown', e => { tsDrag = { y: e.clientY, t: tsT }; tsRing.setPointerCapture(e.pointerId); tsWake(); });
  tsRing.addEventListener('pointermove', e => { if (!tsDrag) return; tsT = tsDrag.t - (e.clientY - tsDrag.y) * -.12; tsClamp(); });
  tsRing.addEventListener('pointerup', () => { tsDrag = null; tsWake(); });
  // живой секундомер текущего раунда
  setInterval(() => {
    if (!round || !round.live || !round.t0 || !tsRows[0]) return;
    const moved = blocks.filter(b => b.mesh.position.distanceTo(b.home) > .5).length / blocks.length;
    if (moved > round.pct) round.pct = moved;
    if (round.pct >= .9 && !round.t1) { round.t1 = Date.now(); tsRows[0].classList.add('done'); tsSave(); }
    tsRows[0].innerHTML = tsRowHtml(round);
  }, 100);
  // выстрел и сборка — границы раунда
  canvas.addEventListener('pointerdown', () => {
    if (anim) return;
    if (!round || !round.live) { round = { n: rounds.length + 1, shots: 0, t0: Date.now(), t1: 0, pct: 0, live: true }; rounds.unshift(round); tsBuild(); }
    round.shots++; tsSave(); if (tsRows[0]) tsRows[0].innerHTML = tsRowHtml(round);
  });
  btn.addEventListener('click', () => { if (round && round.live) { if (!round.t1) round.t1 = Date.now(); round.live = false; tsSave(); tsBuild(); } round = null; });
  tsBuild();
  window.__stats = { get rounds() { return rounds; } };
}
