// Копирует дизайн-систему VibeVuz (../дизайн-система/) в src/styles/ds/ перед dev и build.
// Источник истины — папка дизайн-системы проекта: её читают витрина, эскизы и раздачи.
// Копию руками не править: следующий запуск её перезапишет.
// На GitHub Actions исходной папки нет (репозиторий — только code/), там сборка берёт закоммиченную копию.
//
// Вторая копия — public/ds/: токены и шрифт для раздач (public/kurs/blok-NN/*.html).
// Лист раздачи — отдельный файл на сайте и в PDF, до src/ и до дизайн-системы он не дотягивается,
// поэтому подключает ../../ds/tokens.css и ../../ds/fonts.css (T-834).
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, '..', 'дизайн-система');
const dst = join(root, 'src', 'styles', 'ds');
const pub = join(root, 'public', 'ds');
const FILES = ['tokens.css', 'components.css'];
const HEAD = '/* КОПИЯ — не править. Источник: 1-Projects/vibevuz/дизайн-система/. Обновляется npm run sync-ds (сам перед dev и build). */\n';

// шрифт раздач — тот же Inter Tight, что у сайта (src/styles/fonts.css), только кириллица и латиница
const FONT_DIR = join(root, 'node_modules', '@fontsource-variable', 'inter-tight', 'files');
const FONTS = ['inter-tight-cyrillic-wght-normal.woff2', 'inter-tight-latin-wght-normal.woff2'];
const FONTS_CSS = HEAD +
  '@font-face{font-family:"Inter Tight";font-style:normal;font-display:swap;font-weight:100 900;' +
  'src:url("inter-tight-cyrillic-wght-normal.woff2") format("woff2-variations");' +
  'unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}\n' +
  '@font-face{font-family:"Inter Tight";font-style:normal;font-display:swap;font-weight:100 900;' +
  'src:url("inter-tight-latin-wght-normal.woff2") format("woff2-variations");' +
  'unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n';

if (!existsSync(src)) {
  console.log('[sync-ds] папки дизайн-системы нет рядом (сборка на GitHub) — беру закоммиченную копию');
  process.exit(0);
}
let changed = 0;
const put = (to, text) => {
  const old = existsSync(to) ? readFileSync(to, 'utf8') : '';
  if (old !== text) { writeFileSync(to, text, 'utf8'); changed++; }
};
mkdirSync(dst, { recursive: true });
for (const f of FILES) put(join(dst, f), HEAD + readFileSync(join(src, f), 'utf8'));

mkdirSync(pub, { recursive: true });
put(join(pub, 'tokens.css'), HEAD + readFileSync(join(src, 'tokens.css'), 'utf8'));
put(join(pub, 'fonts.css'), FONTS_CSS);
for (const f of FONTS) {
  const from = join(FONT_DIR, f);
  if (existsSync(from) && !existsSync(join(pub, f))) { copyFileSync(from, join(pub, f)); changed++; }
}
// лицензия шрифта (SIL OFL 1.1) лежит рядом с файлами шрифта — OFL требует распространять её вместе с ними
const fontLicense = join(FONT_DIR, '..', 'LICENSE');
if (existsSync(fontLicense)) put(join(pub, 'OFL-inter-tight.txt'), readFileSync(fontLicense, 'utf8'));
console.log(changed ? `[sync-ds] обновлено файлов: ${changed}` : '[sync-ds] копия совпадает с дизайн-системой');

// Кеш собранного Markdown. Astro хранит отрисованные уроки в data-store.json и пересобирает урок,
// только если поменялся сам .md. Разметчик (src/lib/rehype-lesson.mjs) и рейтинг (src/content/рейтинг.yaml)
// в этот счёт не входят: без сброса ежемесячное обновление цифр рейтинга локально не видно (T-835).
// Сброс дешёвый — уроков девять; на GitHub Actions кеша нет и так.
import { rmSync } from 'node:fs';
for (const f of [join(root, '.astro', 'data-store.json'), join(root, 'node_modules', '.astro', 'data-store.json')]) {
  if (existsSync(f)) rmSync(f);
}
