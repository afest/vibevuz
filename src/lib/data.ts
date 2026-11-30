// Сборка данных из коллекций: порядок, адреса страниц, что опубликовано.
import { getCollection, type CollectionEntry } from 'astro:content';
import { pad, plain } from './text';

export const PUB = 'опубликован';
export const SCENE_ORDER = ['start', 'course', 'gifts', 'articles', 'letter'];   // статьи в разработке — после раздач (30.11)

export type Block = CollectionEntry<'блоки'>;

export const blockHref = (b: Block) => (b.data.status === PUB ? `/kurs/blok-${pad(b.data.block)}/` : null);

export async function getBlocks() {
  return (await getCollection('блоки')).sort((a, b) => a.data.block - b.data.block);
}

export async function getArticles() {
  return (await getCollection('статьи')).filter((a) => a.data.status === PUB);
}

export const articleHref = (a: CollectionEntry<'статьи'>) => `/stati/${a.data.folder}/${a.id}/`;

/** папки статей: опубликованные статьи + план; папка открывается, когда в ней есть хотя бы одна готовая */
export async function getFolders() {
  const arts = await getArticles();
  return (await getCollection('папки'))
    .sort((a, b) => a.data.num - b.data.num)
    .map((f) => {
      const pub = arts.filter((a) => a.data.folder === f.id);
      const pubTitles = pub.map((a) => plain(a.data.title));
      const titles = [...pubTitles, ...f.data.plan.filter((t) => !pubTitles.includes(t))];
      return { ...f, pub, titles, href: pub.length ? `/stati/${f.id}/` : null };
    });
}

export async function getGifts() {
  return (await getCollection('раздачи')).sort((a, b) => a.data.num - b.data.num);
}

export async function getScenes() {
  const all = await getCollection('главная');
  const rank = (id: string) => { const i = SCENE_ORDER.indexOf(id); return i === -1 ? 99 : i; };
  return all.sort((a, b) => rank(a.id) - rank(b.id));
}

/** пункты меню-колеса: сцены главной с превью */
export async function menuScenes() {
  return (await getScenes()).map((s, i) => ({ id: s.id, name: s.data.name, img: `/img/scenes/scene-${pad(i + 1)}.jpg` }));   // снимает npm run snapshots
}
