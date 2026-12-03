// Контент сайта VibeVuz — всё правится в файлах src/content/, разметку трогать не нужно.
//   блоки/NN.md          — 9 блоков курса: карточка папки во frontmatter, текст урока — Markdown (правила разметки — src/lib/rehype-lesson.mjs)
//   статьи/<имя>.md      — статьи; страница появляется, когда status: опубликован
//   папки-статей.yaml    — 5 тем-папок на полке главной и план статей в них
//   раздачи.yaml         — постеры раздач на главной и в уроках
//   главная.yaml         — тексты сцен главной
//   страницы/obo-mne.md  — страница автора /obo-mne/
// Статус «готовится»: папка на главной стоит с биркой и не открывается, страницы нет.
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const status = z.enum(['опубликован', 'готовится']).default('готовится');
const blockClass = z.enum(['стабильный', 'средний', 'быстро устаревает']);

const блоки = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/блоки' }),
  schema: z.object({
    block: z.number().int().min(1),
    title: z.string(),                       // *слово* — акцент
    out: z.string(),                         // «умеешь после блока»
    class: blockClass,
    minutes: z.number(),                     // время на папке: «≈ 8 мин»
    glyph: z.number().int().min(1).max(9),
    core: z.boolean().default(false),        // ключевой блок — тёмная обложка
    status,
    checked: z.coerce.date().optional(),     // «проверено …» в углу листа
    read_min: z.number().optional(),
    needs_agent: z.boolean().optional(),
    description: z.string().optional(),      // описание для поиска; по умолчанию — лид
    video: z.object({
      file: z.string(), poster: z.string(), duration: z.string(),
      title: z.string(), caption: z.string().optional(), alt: z.string(),
    }).optional(),
    case_sticker: z.string().optional(),     // стикер автора в кейсе: author-idea | author-think | author-approve | author-neutral
    handout: z.string().optional(),          // id раздачи из раздачи.yaml
    next_in: z.string().optional(),          // что из этого блока несёшь в следующий
  }),
});

const статьи = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/статьи' }),
  schema: z.object({
    title: z.string(),
    folder: z.string(),                      // id папки из папки-статей.yaml
    block: z.number().int().optional(),      // в какой блок курса ведёт статья
    status,
    description: z.string().optional(),
    checked: z.coerce.date().optional(),
    read_min: z.number().optional(),
  }),
});

const папки = defineCollection({
  loader: file('./src/content/папки-статей.yaml'),
  schema: z.object({
    num: z.number().int(),
    title: z.string(),
    glyph: z.number().int().min(1).max(9),
    core: z.boolean().default(false),
    minutes: z.number(),
    plan: z.array(z.string()).default([]),   // названия статей, которые ещё пишутся
  }),
});

const раздачи = defineCollection({
  loader: file('./src/content/раздачи.yaml'),
  schema: z.object({
    num: z.number().int(),
    title: z.string(),                       // *слово* — акцент в уроке
    to: z.string(),                          // «к блоку 04»
    fmt: z.string(),
    color: z.enum(['acc', 'ink', 'milk', 'lil', 'white']),
    status,
    big: z.string().optional(),              // крупная цифра на постере, по умолчанию — номер
    paper: z.string().optional(),            // «лист A4»
    desc: z.string().optional(),
    pdf: z.string().optional(),
    html: z.string().optional(),
  }),
});

// программы автора: страница /<имя>/ (сейчас одна — src/pages/saytype.astro), текст размечается как урок
const продукты = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/продукты' }),
  schema: z.object({
    title: z.string(),                       // *слово* — акцент
    label: z.string(),                       // «программа для Windows» — метка в углу листа и на рельсе
    description: z.string(),
    gift: z.string(),                        // id раздачи из раздачи.yaml — постер на первом экране
    block: z.number().int().optional(),      // блок курса, где программа упомянута, — переход внизу
    download: z.string(),                    // кнопка «Скачать» — сам файл установщика из последнего релиза
    size: z.string().optional(),             // размер установщика — подпись под кнопкой
    release: z.string(),                     // кнопка «Открыть на GitHub» — страница последнего релиза
    source: z.string(),                      // исходный код
    checked: z.coerce.date().optional(),
    case_sticker: z.string().optional(),
    facts: z.array(z.object({ k: z.string(), v: z.string() })).default([]),
    shots: z.array(z.object({                // снимки окна программы — листалка .shots под блоком «Скачать»
      img: z.string(), label: z.string(), title: z.string(), text: z.string(), alt: z.string(),
    })).default([]),
  }),
});

// политика, согласие и условия консультаций: страницы /politika/, /soglasie/ и /usloviya/
const документы = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/документы' }),
  schema: z.object({ title: z.string(), updated: z.coerce.date(), description: z.string() }),
});

// страница автора /obo-mne/ (src/pages/obo-mne.astro, T-927): текст размечается как урок, факты — рельс справа
// Новая папка с разметкой урока — допиши её в фильтр путей в начале src/lib/rehype-lesson.mjs, иначе разделы и оглавление не соберутся, а лист страницы останется невидимым.
const страницы = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/страницы' }),
  schema: z.object({
    title: z.string(),                       // *слово* — акцент
    label: z.string(),                       // метка в углу листа и на рельсе
    description: z.string(),
    updated: z.coerce.date(),
    case_sticker: z.string().optional(),
    case_sign: z.string().optional(),
    facts: z.array(z.object({ k: z.string(), v: z.string() })).default([]),
  }),
});

const главная = defineCollection({
  loader: file('./src/content/главная.yaml'),
  schema: z.looseObject({ name: z.string(), note: z.string(), tone: z.enum(['light', 'dark']) }),
});

export const collections = { блоки, статьи, папки, раздачи, главная, документы, продукты, страницы };
