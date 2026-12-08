import { describe, it, expect } from 'vitest';
import { calculateProgress, applyProgressRules } from '../src/utils/progress.js';

describe('calculateProgress', () => {
  it('рахує відсоток і залишок', () => {
    expect(calculateProgress({ current: 4, total: 12, unit: 'episodes' })).toEqual({ percent: 33, remaining: 8 });
  });

  it('повертає null, якщо загальний обсяг невідомий', () => {
    expect(calculateProgress({ current: 10, total: null, unit: 'hours' })).toEqual({ percent: null, remaining: null });
  });

  it('для одиниці «відсотки» current і є відсоток', () => {
    expect(calculateProgress({ current: 75, total: null, unit: 'percent' })).toEqual({ percent: 75, remaining: 25 });
  });

  it('відсоток не перевищує 100', () => {
    expect(calculateProgress({ current: 15, total: 10, unit: 'pages' }).percent).toBe(100);
  });
});

describe('applyProgressRules', () => {
  const progress = (current, total, unit = 'episodes') => ({ current, total, unit });

  it('правило 1: статус «Завершено» заповнює прогрес до кінця', () => {
    const result = applyProgressRules({ status: 'completed', progress: progress(3, 12) }, 'in_progress');
    expect(result).toEqual({ status: 'completed', progress: progress(12, 12) });
  });

  it('правило 2: прогрес дійшов до кінця -> статус «Завершено»', () => {
    const result = applyProgressRules({ status: 'in_progress', progress: progress(12, 12) }, 'in_progress');
    expect(result.status).toBe('completed');
  });

  it('правило 3: прогрес завершеного запису зменшили -> «У процесі»', () => {
    const result = applyProgressRules({ status: 'completed', progress: progress(5, 12) }, 'completed');
    expect(result.status).toBe('in_progress');
  });

  it('правило 4: у запису «В черзі» з’явився прогрес -> «У процесі»', () => {
    const result = applyProgressRules({ status: 'planned', progress: progress(1, null) });
    expect(result.status).toBe('in_progress');
  });

  it('«Покинуто» з частковим прогресом залишається «Покинуто»', () => {
    const result = applyProgressRules({ status: 'dropped', progress: progress(5, 12) }, 'in_progress');
    expect(result.status).toBe('dropped');
  });

  it('«Завершено» без відомого обсягу не змінює прогрес', () => {
    const result = applyProgressRules({ status: 'completed', progress: progress(7, null, 'hours') }, 'in_progress');
    expect(result).toEqual({ status: 'completed', progress: progress(7, null, 'hours') });
  });

  it('не змінює вихідний об’єкт', () => {
    const data = { status: 'completed', progress: progress(1, 10) };
    applyProgressRules(data);
    expect(data.progress.current).toBe(1);
  });
});
