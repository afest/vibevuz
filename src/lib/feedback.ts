// Куда уходят отзывы: Google Форма Павла «VibeVuz — отзывы» (T-850, собрана в T-858). Ответы — в её таблице ответов.
// Пока form пустой, форма отзыва на сайте не выводится.
// form — идентификатор из адреса формы: docs.google.com/forms/d/e/<form>/viewform
// entry — имена полей формы (entry.123456789); снять: открыть форму, «Получить предзаполненную ссылку», заполнить всё, взять из ссылки.
export const FEEDBACK = {
  form: '1FAIpQLSeHCS-4XxzUw5_skWDy5UWkcwX2xXYzfJUUZd2XBHLJqSvQow',
  entry: {
    block: 'entry.972108382',     // «Блок» — blok-03 или «курс»
    score: 'entry.1671907017',    // «Оценка» — 1…5
    comment: 'entry.553259236',   // «Комментарий»
    more: 'entry.1743491092',     // «Хочу подробный курс» — да / пока нет
    ideas: 'entry.974863135',     // «Идеи для курса»
  },
};

export const feedbackReady = () => !!FEEDBACK.form && Object.values(FEEDBACK.entry).every(Boolean);
