// Разметка урока и статьи VibeVuz из обычного Markdown — автор пишет текст, страница получает компоненты дизайн-системы.
//
// Что во что превращается (файлы src/content/блоки/*.md и src/content/статьи/*.md):
//   # Заголовок                         → не выводится (заголовок страницы — из frontmatter title)
//   первый абзац до первого ##          → лид «после блока ты…» (frontmatter.lead)
//   ## Раздел с *акцентом*              → раздел .sec с номером; пункт оглавления
//   <!-- метка: с чем приходят -->      → метка над следующим разделом: «02 · с чем приходят»
//   | таблица из двух колонок |         → сравнение .cmp (колонка-ответ — вторая)
//   <!-- глифы: 1 4 -->                 → глифы к следующей таблице (по колонкам) или списку (по пунктам)
//   > **Как это устроено у меня.** …    → кейс автора .case со стикером (frontmatter case_sticker)
//   - пункт                             → галочки .checks
//   - **Дизайнер.** текст               → список с глифами .prof, если перед ним <!-- глифы: … -->
//   <!-- схема: подпись --> + вложенный список «- **Метка** `путь` — пояснение» → дерево уровней .tree
//   <!-- практика: 15 минут · вход: ничего · выход: список -->  перед ## → карточка практики, нумерованный список — шаги-переключатели
//   <!-- практика: установка · вход: … · выход: … -->        → та же карточка, но с именем «установка» вместо «практика» и без времени
//   <!-- рейтинг: модели | среды -->    → рейтинг .rank из src/content/рейтинг.yaml (данные с датой, текст урока не трогается)
//   <!-- связь: блок 03 · тема -->      → кнопка «Написать в Telegram» с готовым текстом «Пришёл из курса VibeVuz, блок 03, <тема | вопрос>: …» и тот же текст строкой
// Каждый абзац, таблица, пункт получают .rv — проявление волной при прокрутке.

import { readFileSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';

const el = (tagName, cls, children = [], props = {}) => ({
  type: 'element', tagName,
  properties: { ...(cls ? { className: cls.split(' ') } : {}), ...props },
  children,
});
const txt = (value) => ({ type: 'text', value });
const isEl = (n, t) => n && n.type === 'element' && (!t || n.tagName === t);
const blank = (n) => n.type === 'text' && !n.value.trim();
const pad = (n) => String(n).padStart(2, '0');
const textOf = (n) => (n.type === 'text' ? n.value : (n.children || []).map(textOf).join(''));
const addClass = (n, c) => {
  n.properties = n.properties || {};
  const cur = n.properties.className || [];
  n.properties.className = [...(Array.isArray(cur) ? cur : String(cur).split(' ')), ...c.split(' ')];
  return n;
};
const glyph = (g) => el('svg', null, [el('use', null, [], { href: '#g' + g })], { viewBox: '0 0 56 56', ariaHidden: 'true' });

// <!-- ключ: значение -->  →  { key, val }
const marker = (n) => {
  const raw = n.type === 'raw' ? n.value : n.type === 'comment' ? '<!--' + n.value + '-->' : null;
  if (raw == null) return null;
  const m = /^<!--\s*([^:]+?)\s*:\s*([\s\S]*?)\s*-->$/.exec(raw.trim());
  return m ? { key: m[1].trim().toLowerCase(), val: m[2].trim() } : { key: '', val: '' };
};

// содержимое пункта списка: в «рыхлом» списке текст обёрнут в <p>
const liContent = (li) => {
  const k = li.children.filter((c) => !blank(c));
  return k.length === 1 && isEl(k[0], 'p') ? k[0].children : li.children;
};

function cmp(table, glyphs) {
  const rows = [];
  const walk = (n) => { if (isEl(n, 'tr')) rows.push(n.children.filter((c) => isEl(c))); else (n.children || []).forEach(walk); };
  walk(table);
  const [head, ...body] = rows;
  if (!head || head.length !== 3) return addClass(table, 'rv');
  const g = glyphs || [];
  const hd = (cell, cls, gi) => el('span', 'hd ' + cls, [...(g[gi] ? [glyph(g[gi])] : []), ...cell.children], { role: 'columnheader' });
  const kids = [el('span', 'hd k0', [], { role: 'columnheader' }), hd(head[1], 'ch', 0), hd(head[2], 'ag', 1)];
  body.forEach((r, i) => {
    kids.push(el('span', 'k', [txt(textOf(r[0]).trim().toLowerCase())], { role: 'rowheader' }));
    kids.push(el('span', 'ch', r[1].children));
    kids.push(el('span', i === body.length - 1 ? 'ag last' : 'ag', r[2].children));
  });
  return el('div', 'cmp rv', kids, { role: 'table', ariaLabel: textOf(head[1]).trim() + ' и ' + textOf(head[2]).trim() });
}

function caseBox(bq, fm) {
  const ps = bq.children.filter((c) => isEl(c, 'p'));
  const first = ps[0];
  let label = 'Как это устроено у меня';
  const body = [];
  if (first) {
    const k = [...first.children];
    if (isEl(k[0], 'strong')) { label = textOf(k.shift()).trim().replace(/[.:]$/, ''); if (k[0] && k[0].type === 'text') k[0] = txt(k[0].value.replace(/^\s+/, '')); }
    body.push(el('p', null, k));
  }
  ps.slice(1).forEach((p) => body.push(el('p', null, p.children)));
  return el('aside', 'case rv', [
    el('div', 'ct', [el('span', 't-label', [txt('✦ ' + label)]), ...body, el('span', 't-label', [txt(fm.case_sign || 'Павел · вайбкодер, 15 лет в дизайне')])]),
    el('img', null, [], { src: '/img/' + (fm.case_sticker || 'author-idea') + '.webp', alt: 'Павел Юнусов', loading: 'lazy' }),
  ]);
}

function prof(ul, glyphs) {
  const items = ul.children.filter((c) => isEl(c, 'li'));
  return el('div', 'prof', items.map((li, i) => {
    const k = [...liContent(li)];
    let name = '';
    if (isEl(k[0], 'strong')) { name = textOf(k.shift()).trim().replace(/[.:]$/, ''); if (k[0] && k[0].type === 'text') k[0] = txt(k[0].value.replace(/^[\s—–-]+/, '')); }
    return el('div', 'pr rv', [el('span', 'gl', [glyph(glyphs[i] || glyphs[glyphs.length - 1] || 1)]), el('div', null, [el('span', 't-label', [txt(name)]), el('p', null, k)])]);
  }));
}

// текст пункта — одним <span>: .checks li — сетка, и ссылка или `код` в пункте иначе уезжали отдельной ячейкой на новую строку
const checks = (ul) => el('ul', 'checks', ul.children.filter((c) => isEl(c, 'li')).map((li) => el('li', 'rv', [el('i', null, [txt('✓')]), el('span', null, liContent(li))])));

// <!-- схема: подпись --> + вложенный список «- **Метка** `путь` — пояснение» → дерево уровней .tree.
// Дерево повторяет вложенность списка: у узла с детьми — линия вниз, у ребёнка — уголок к своей точке,
// соседи одного уровня (два проекта рядом) висят на общей линии.
function levels(ul, label) {
  const node = (li) => {
    const sub = li.children.filter((c) => isEl(c, 'ul'));
    let k = li.children.filter((c) => !blank(c) && !isEl(c, 'ul'));
    if (k.length === 1 && isEl(k[0], 'p')) k = k[0].children;
    k = [...k];
    let tag = '', path = '';
    if (isEl(k[0], 'strong')) tag = textOf(k.shift()).trim().replace(/[.:]$/, '');
    while (k[0] && blank(k[0])) k.shift();
    if (isEl(k[0], 'code')) path = textOf(k.shift());
    if (k[0] && k[0].type === 'text') k[0] = txt(k[0].value.replace(/^[\s—–-]+/, ''));
    return el('li', sub.length ? 'tn tn-sub' : 'tn', [
      el('i', 'tn-dot'),
      el('div', 'tn-b', [
        ...(tag ? [el('span', 't-label', [txt(tag)])] : []),
        ...(path ? [el('code', 'tn-p', [txt(path)])] : []),
        ...(k.length ? [el('p', null, k)] : []),
      ]),
      ...sub.map(list),
    ]);
  };
  const list = (u) => el('ol', null, u.children.filter((c) => isEl(c, 'li')).map(node));
  return el('figure', 'tree rv', [...(label ? [el('figcaption', 't-label', [txt(label)])] : []), list(ul)]);
}

const steps = (ol) => el('ol', 'steps', ol.children.filter((c) => isEl(c, 'li')).map((li, i) =>
  el('li', 'rv', [el('button', 'st', [el('span', 'sn', [txt(String(i + 1))]), el('span', 'tx', liContent(li)), el('span', 'tk', [txt('✓')])], { type: 'button', ariaPressed: 'false' })])));

// рейтинг инструментов: читается при каждой сборке, чтобы ежемесячное обновление цифр не трогало текст урока
const RU = { 'легко': 'easy', 'средне': 'mid', 'сложно': 'hard' };
const ruDate = (d) => { const x = new Date(d); return pad(x.getUTCDate()) + '.' + pad(x.getUTCMonth() + 1) + '.' + x.getUTCFullYear(); };
// <!-- рейтинг: модели --> или <!-- рейтинг: среды --> — список из рейтинг.yaml (models / tools)
const LISTS = { 'модели': ['models', 'модель'], 'среды': ['tools', 'среда'] };
function rank(val) {
  const data = parseYaml(readFileSync(new URL('../content/рейтинг.yaml', import.meta.url), 'utf8'));
  const [key, what] = LISTS[val] || LISTS['среды'];
  const list = data[key];
  const col = (k, [v, note], ru) => el('div', 'rk-c' + (ru ? ' rk-ru ru-' + (RU[v] || 'hard') : ''), [
    el('span', 'rk-k', [txt(k)]),
    el('b', null, ru ? [el('i'), txt(v)] : [txt(v)]),
    ...(note ? [el('span', 'rk-n', [txt(note)])] : []),
  ], { role: 'cell' });
  const head = ['тир', what, ...list.cols].map((h) => el('span', null, [txt(h)], { role: 'columnheader' }));
  const rows = list.rows.map((r) => el('div', 'rk-row', [
    el('span', 'rk-t t-' + r.tier, [txt(r.tier)], { role: 'cell', ariaLabel: 'тир ' + r.tier }),
    el('div', 'rk-name', [el('b', null, [txt(r.name)]), el('span', null, [txt(r.by)])], { role: 'rowheader' }),
    ...r.cells.map((c, i) => col(list.cols[i], c, i === r.cells.length - 1 && RU[c[0]] != null)),
  ], { role: 'row' }));
  return el('div', 'rank rv', [el('div', 'rk-hd', head, { role: 'row' }), ...rows,
    el('span', 'rk-foot t-label', [txt(data.note + ' · ' + data.period + ' · проверено ' + ruDate(data.checked))])],
    { role: 'table', ariaLabel: (key === 'models' ? 'Модели' : 'Среды') + ', ' + data.period, style: '--rk-n:' + list.cols.length });
}

// точка связи: личка автора в Telegram с готовым текстом; номер блока в тексте показывает, какая точка сработала
const TG = 'Yunusov_Pavel';
// <!-- связь: блок 03 · консультация по подключению --> — после «·» тема письма, по умолчанию «вопрос»
function contact(val) {
  const [where, topic = 'вопрос'] = val.split(/\s+·\s+/);
  const msg = 'Пришёл из курса VibeVuz, ' + where + ', ' + topic + ': ';
  const n = (/\d+/.exec(where) || [''])[0];
  return [
    el('div', 'cta rv', [
      el('a', 'btn btn-acc', [txt('Написать в Telegram')], { href: 'https://t.me/' + TG + '?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener', dataGoal: 'contact_tg', dataGoalParam: 'blok-' + pad(n) }),
    ]),
    // текст рядом — на случай, если клиент Telegram не подставит его сам (веб-версия, старые приложения)
    el('p', 'rv', [txt('Если текст не подставился, начни так: «' + msg + '…» — t.me/' + TG)]),
  ];
}

// «15 минут · вход: ничего · выход: список из трёх задач»
// Первая часть без цифры — не время, а имя карточки вместо «практика»: «установка · вход: … · выход: …» (страница программы)
function parsePractice(val) {
  const parts = val.split(/\s+·\s+/);
  const first = parts[0] || '';
  const named = first && !/\d/.test(first) && !/^(вход|выход)\s*:/i.test(first);
  const o = { time: named ? '' : first, name: named ? first : 'практика', in: '', out: '' };
  parts.slice(1).forEach((p) => { const m = /^(вход|выход)\s*:\s*(.*)$/i.exec(p); if (m) o[m[1].toLowerCase() === 'вход' ? 'in' : 'out'] = m[2]; });
  return o;
}

export default function rehypeLesson() {
  return (tree, file) => {
    const path = String(file.path || (file.history && file.history[0]) || '').replace(/\\/g, '/');
    if (!/\/content\/(блоки|статьи|документы|продукты|страницы)\//.test(path)) return;
    const fm = ((file.data.astro ||= {}).frontmatter ||= {});
    const out = [], toc = [];
    // видео урока или листалка снимков программы стоят до текста и занимают номер 01
    let sec = null, n = fm.video || (fm.shots && fm.shots.length) ? 1 : 0, lead = '', pend = {};

    for (const node of tree.children) {
      if (blank(node)) continue;
      const m = marker(node);
      if (m) {
        if (m.key === 'рейтинг' && sec) { sec.children.push(rank(m.val)); continue; }
        if (m.key === 'связь' && sec) { sec.children.push(...contact(m.val)); continue; }
        if (m.key) pend[m.key] = m.val;
        continue;
      }
      if (isEl(node, 'h1')) continue;

      if (isEl(node, 'h2')) {
        n++;
        const id = 's-' + pad(n);
        const label = pend['метка'];
        if (pend['практика'] != null) {
          const pr = parsePractice(pend['практика']);
          const io = pr.in || pr.out ? [el('div', 'io', [
            el('span', 't-label', [txt('вход')]), el('b', null, [txt(pr.in || '—')]), el('span', 'arr', [txt('→')]),
            el('span', 't-label', [txt('выход')]), el('b', null, [txt(pr.out || '—')]),
          ])] : [];
          sec = el('section', 'sec practice', [el('div', 'pr-head rv', [
            el('div', null, [el('span', 't-label c-acc', [txt(pad(n) + ' · ' + pr.name + (pr.time ? ' · ' + pr.time : ''))]), el('h2', 't-h3', node.children)]),
            ...io,
          ])], { id });
          sec.isPractice = true;
          toc.push({ id, n: pad(n), text: pr.name[0].toUpperCase() + pr.name.slice(1) + (pr.time ? ' · ' + pr.time.replace(/\s*минут[аы]?$/i, ' мин') : '') });
        } else {
          sec = el('section', 'sec', [
            ...(label ? [el('span', 't-label rv', [el('b', null, [txt(pad(n))]), txt(' · ' + label)])] : []),
            el('h2', 't-h3 rv', node.children),
          ], { id });
          toc.push({ id, n: pad(n), text: textOf(node).trim() });
        }
        delete pend['метка']; delete pend['практика'];
        out.push(sec);
        continue;
      }

      if (!sec) { if (!lead && isEl(node, 'p')) lead = textOf(node).trim(); continue; }

      const glyphs = pend['глифы'] ? pend['глифы'].split(/[\s,]+/).filter(Boolean) : null;
      let res;
      if (isEl(node, 'table')) { res = cmp(node, glyphs); delete pend['глифы']; }
      else if (isEl(node, 'blockquote')) res = caseBox(node, fm);
      else if (isEl(node, 'ul') && pend['схема'] != null) { res = levels(node, pend['схема']); delete pend['схема']; delete pend['глифы']; }
      else if (isEl(node, 'ul')) { res = glyphs ? prof(node, glyphs) : checks(node); delete pend['глифы']; }
      else if (isEl(node, 'ol') && sec.isPractice) res = steps(node);
      else res = isEl(node) ? addClass(node, 'rv') : node;
      sec.children.push(res);
    }

    out.forEach((s) => delete s.isPractice);
    tree.children = out;
    fm.toc = toc;
    if (lead && !fm.lead) fm.lead = lead;
  };
}
