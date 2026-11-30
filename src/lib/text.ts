// Мелкая разметка строк из контента: *слово* — акцент, **слово** — жирное, \n — перенос.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const inline = (s = '') =>
  esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');

/** без звёздочек и переносов — для заголовков страниц, alt, обложек папок */
export const plain = (s = '') => s.replace(/\*+/g, '').replace(/\s*\n\s*/g, ' ');

export const pad = (n: number | string) => String(n).padStart(2, '0');

/** подстановка {n}, {min} в строки из главная.yaml */
export const fill = (s = '', vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

/** «статья / статьи / статей» */
export const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
};

export const ruDate = (d: Date) => d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
