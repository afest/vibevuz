// Снимки с собранного сайта: превью сцен для меню-колеса и картинки для ссылок (og:image).
// Запуск: npm run snapshots — собирает сайт, поднимает его локально, снимает невидимым Edge (без окна и звука), кладёт в public/.
// После снимков ещё раз npm run build — чтобы новые картинки попали в dist/.
//   public/img/scenes/scene-0N.jpg  — сцены главной 1440×900 (меню-колесо, фон под листом урока и статей)
//   public/og/home.jpg, public/og/blok-NN.jpg — 1200×630, превью ссылки в мессенджерах и соцсетях
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4331, BASE = `http://127.0.0.1:${PORT}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('[snapshots] сборка…');
execSync('npm run build', { cwd: root, stdio: 'ignore' });

const srv = spawn(process.execPath, [join(root, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'preview', '--port', String(PORT), '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
const stop = () => { try { srv.kill(); } catch {} };
process.on('exit', stop);

for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/')).ok) break; } catch {} await wait(500); }

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio'] });
// выбор по cookie уже сделан — плашка согласия не попадает в снимки (они идут фоном под лист урока и в превью ссылок)
const ctx = await browser.newContext();
await ctx.addInitScript(() => { try { localStorage.setItem('vv-consent', 'necessary'); } catch {} });
try {
  mkdirSync(join(root, 'public', 'img', 'scenes'), { recursive: true });
  mkdirSync(join(root, 'public', 'og'), { recursive: true });

  // сцены главной
  const page = await ctx.newPage(); await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const ids = await page.$$eval('.slide', (s) => s.map((x) => x.id));
  for (const [i, id] of ids.entries()) {
    await page.evaluate((x) => { document.documentElement.style.scrollBehavior = 'auto'; document.getElementById(x).scrollIntoView(); }, id);
    await wait(i === 0 ? 4500 : 2600);
    const out = join(root, 'public', 'img', 'scenes', `scene-${String(i + 1).padStart(2, '0')}.jpg`);
    await page.screenshot({ path: out, type: 'jpeg', quality: 78 });
    console.log('[snapshots]', out.replace(root, '.'));
  }
  await page.close();

  // картинки для ссылок
  const og = await ctx.newPage(); await og.setViewportSize({ width: 1200, height: 630 });
  const shoot = async (path, name, ms) => {
    await og.goto(BASE + path, { waitUntil: 'networkidle' });
    await wait(ms);
    const out = join(root, 'public', 'og', name);
    await og.screenshot({ path: out, type: 'jpeg', quality: 82 });
    console.log('[snapshots]', out.replace(root, '.'));
  };
  await shoot('/', 'home.jpg', 4500);
  const kurs = join(root, 'dist', 'kurs');
  if (existsSync(kurs)) for (const slug of readdirSync(kurs)) await shoot(`/kurs/${slug}/`, `${slug}.jpg`, 2600);
} finally {
  await browser.close();
  stop();
}
console.log('[snapshots] готово. Теперь npm run build — чтобы снимки попали в сборку.');
