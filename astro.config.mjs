// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import rehypeLesson from './src/lib/rehype-lesson.mjs';

// Сайт живёт на своём домене vibevuz.ru (GitHub Pages + public/CNAME), поэтому base — корень.
export default defineConfig({
  site: 'https://vibevuz.ru',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [sitemap()],
  markdown: {
    // Разметка урока и статьи из обычного Markdown: разделы, таблица сравнения, кейс автора, практика (src/lib/rehype-lesson.mjs).
    // В Astro 7 по умолчанию другой обработчик Markdown; rehype-плагины работают на unified из @astrojs/markdown-remark.
    processor: unified({ rehypePlugins: [rehypeLesson] }),
  },
  devToolbar: { enabled: false },
  vite: {
    build: {
      // кусок с башней (three.js + cannon-es) больше 500 КБ — ожидаемо, он грузится отдельно
      chunkSizeWarningLimit: 900,
      // Браузеры для сжатия CSS: Safari 15 получает -webkit-backdrop-filter, остальные — обычный.
      // В исходниках префикс стоит ПЕРЕД обычным свойством: в обратном порядке сжатие оставляет только -webkit-, и в Chrome/Edge пропадает размытие.
      cssTarget: ['chrome100', 'edge100', 'firefox100', 'safari15', 'ios15'],
    },
  },
});
