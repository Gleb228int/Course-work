export function calculateProgress(progress) {
  if (progress.unit === 'percent') {
    const percent = Math.min(100, Math.round(progress.current));
    return { percent, remaining: 100 - percent };
  }

  if (!progress.total) {
    return { percent: null, remaining: null };
  }

  const percent = Math.min(100, Math.round((progress.current / progress.total) * 100));
  const remaining = Math.max(0, progress.total - progress.current);
  return { percent, remaining };
}

/**
 * Узгоджує статус і прогрес. Спрацьовує перше правило, що підійшло:
 *  1) «Завершено» при відомому обсязі -> прогрес = обсяг;
 *  2) прогрес досяг обсягу -> «Завершено»;
 *  3) прогрес завершеного запису зменшили -> «У процесі»;
 *  4) з’явився прогрес у запису «В черзі» -> «У процесі».
 */
export function applyProgressRules(data, previousStatus = null) {
  const progress = { ...data.progress };
  let status = data.status;
  const total = progress.unit === 'percent' ? 100 : progress.total;

  const statusJustCompleted = status === 'completed' && previousStatus !== 'completed';
  if (statusJustCompleted && total) {
    progress.current = total;
  } else if (total && progress.current >= total) {
    status = 'completed';
  } else if (status === 'completed' && total) {
    status = 'in_progress'; // сюди потрапляємо, лише якщо current < total
  } else if (status === 'planned' && progress.current > 0) {
    status = 'in_progress';
  }

  return { status, progress };
}
