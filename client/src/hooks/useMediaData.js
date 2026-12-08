import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMediaItem, fetchMediaList, fetchMediaStats } from '../services/mediaService.js';
import { getErrorCode } from '../services/api.js';

/**
 * Захист від «гонки» запитів: requestIdRef запам’ятовує останній запит, відповіді на застарілі
 * ігноруються.
 */
export function useServerData(loadFunction, initialData, dependencyKey) {
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState(null);
  const requestIdRef = useRef(0);

  const loadRef = useRef(loadFunction);
  // Оголошений раніше за ефект завантаження, тому React виконає його першим – завантаження бачить свіжу
  // функцію.
  useEffect(() => {
    loadRef.current = loadFunction;
  });

  const reload = useCallback(async () => {
    requestIdRef.current += 1;
    const thisRequestId = requestIdRef.current;
    setIsLoading(true);
    setErrorCode(null);
    try {
      const result = await loadRef.current();
      if (thisRequestId === requestIdRef.current) setData(result);
    } catch (error) {
      if (thisRequestId === requestIdRef.current) setErrorCode(getErrorCode(error));
    } finally {
      if (thisRequestId === requestIdRef.current) setIsLoading(false);
    }
    // dependencyKey у залежностях: при його зміні reload – нова функція, і ефект нижче спрацьовує.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dependencyKey]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, isLoading, errorCode, reload };
}

export function useMediaItem(id) {
  const result = useServerData(() => fetchMediaItem(id), null, id);
  return { item: result.data, setItem: result.setData, isLoading: result.isLoading, errorCode: result.errorCode, reload: result.reload };
}

export function useMediaList(filters = {}) {
  const filtersKey = JSON.stringify(filters);
  const result = useServerData(() => fetchMediaList(filters), [], filtersKey);
  return { items: result.data, isLoading: result.isLoading, errorCode: result.errorCode, reload: result.reload };
}

export function useMediaStats() {
  const result = useServerData(() => fetchMediaStats(), null, 'stats');
  return { stats: result.data, isLoading: result.isLoading, errorCode: result.errorCode, reload: result.reload };
}
