// Отзыв под уроком и после мини-курса (src/components/Feedback.astro, T-850).
// Ответ уходит в Google Форму обычной отправкой формы: без сервера, без cookie Google (credentials: 'omit').
// Google не сообщает чужой странице, принят ли ответ, — «спасибо» показывается, если запрос ушёл без сетевой ошибки.
import { goal } from './goals.js';

const KEY = (b) => 'vv-fb-' + b;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

function chips(group) {
  const items = [...group.querySelectorAll('[role="radio"]')];
  const pick = (b) => items.forEach((x) => x.setAttribute('aria-checked', x === b ? 'true' : 'false'));
  items.forEach((b, i) => {
    b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener('click', () => { pick(b); items.forEach((x) => (x.tabIndex = x === b ? 0 : -1)); group.dispatchEvent(new Event('pick', { bubbles: true })); });
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = items[(i + d + items.length) % items.length];
      n.focus(); n.click();
    });
  });
  return { value: () => (items.find((x) => x.getAttribute('aria-checked') === 'true') || {}).value || '', reset: () => pick(null) };
}

document.querySelectorAll('.fb-form').forEach((form) => {
  const sec = form.closest('.fb'), done = sec.querySelector('.fb-done'), err = form.querySelector('.fb-err');
  const btn = form.querySelector('[type="submit"]');
  const course = form.dataset.kind === 'курс', block = form.dataset.block;
  const scoreF = form.querySelector('[data-f="score"]'), scoreMsg = scoreF.querySelector('.field-msg');
  const score = chips(scoreF.querySelector('[role="radiogroup"]'));
  const moreG = form.querySelector('[data-f="more"] [role="radiogroup"]'), more = moreG ? chips(moreG) : null;
  const good = form.elements.good, better = form.elements.better, ideas = form.elements.ideas;
  // «что сработало» и «что можно доработать» — в одно поле формы «Комментарий», двумя подписанными строками
  const comment = () => [['Сработало', good.value.trim()], ['Доработать', better.value.trim()]]
    .filter(([, t]) => t).map(([k, t]) => k + ': ' + t).join('\n');

  const setError = (on) => {
    scoreF.classList.toggle('is-error', on); scoreMsg.hidden = !on;
    scoreF.querySelector('[role="radiogroup"]').setAttribute('aria-invalid', on ? 'true' : 'false');
  };
  const show = (sent) => { form.hidden = sent; done.hidden = !sent; };
  if (store.get(KEY(block))) show(true);

  form.addEventListener('pick', () => setError(false));
  form.addEventListener('input', () => { if (course) setError(false); err.hidden = true; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.classList.contains('is-loading')) return;
    const v = {
      score: score.value(), comment: comment(),
      more: more ? more.value() : '', ideas: ideas ? ideas.value.trim() : '',
    };
    const empty = course ? !(v.score || v.comment || v.more || v.ideas) : !v.score;
    if (empty) { setError(true); scoreF.querySelector('[role="radio"]').focus(); return; }

    const d = form.dataset, body = new URLSearchParams();
    body.append(d.eBlock, block);
    if (v.score) body.append(d.eScore, v.score);
    if (v.comment) body.append(d.eComment, v.comment);
    if (v.more) body.append(d.eMore, v.more);
    if (v.ideas) body.append(d.eIdeas, v.ideas);

    btn.classList.add('is-loading'); err.hidden = true;
    try {
      await fetch(form.action, { method: 'POST', mode: 'no-cors', credentials: 'omit', body });
      goal(course ? 'course_feedback' : 'rate_lesson', course ? { score: v.score || '—', more: v.more || '—' } : { what: block, score: v.score });
      store.set(KEY(block), '1');
      show(true);
    } catch (x) {
      err.hidden = false;
    } finally {
      btn.classList.remove('is-loading');
    }
  });

  done.querySelector('[data-fb-again]').addEventListener('click', () => {
    score.reset(); if (more) more.reset(); good.value = ''; better.value = ''; if (ideas) ideas.value = '';
    show(false); form.querySelector('[role="radio"]').focus();
  });
});
