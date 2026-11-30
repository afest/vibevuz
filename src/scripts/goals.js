// Цели Яндекс Метрики: нажатия на важные кнопки. Без счётчика (нет PUBLIC_YM_ID или локальный запуск) — молча ничего не делает.
// Идентификаторы целей заводятся в Метрике как «JavaScript-событие» — список в code/README.md, «Метрика».
export function goal(name, params) {
  try { if (window.ym && window.__YM) window.ym(window.__YM, 'reachGoal', name, params); } catch (e) {}
}

// <a data-goal="start_course"> — цель по щелчку, без своего скрипта на каждую кнопку
export function initGoalLinks() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-goal]');
    if (el) goal(el.dataset.goal, el.dataset.goalParam ? { what: el.dataset.goalParam } : undefined);
  }, { capture: true });
}
