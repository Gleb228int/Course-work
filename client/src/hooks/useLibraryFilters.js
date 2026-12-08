import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebouncedValue } from './useDebouncedValue.js';
import { CATEGORY_BY_KEY, STATUS_BY_KEY } from '../constants/media.js';

export const SORT_OPTIONS = ['recent', 'updated', 'title', 'rating'];

/**
 * Фільтри зберігаються в адресі: працює кнопка «Назад», фільтри переживають F5, посиланням можна
 * поділитися.
 */
export function useLibraryFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = CATEGORY_BY_KEY[searchParams.get('category')] ? searchParams.get('category') : '';
  const status = STATUS_BY_KEY[searchParams.get('status')] ? searchParams.get('status') : '';
  const sort = SORT_OPTIONS.includes(searchParams.get('sort')) ? searchParams.get('sort') : 'recent';
  const search = searchParams.get('q') || '';

  const [searchText, setSearchText] = useState(search);
  const debouncedSearch = useDebouncedValue(searchText, 300);

  function setParam(name, value, replace = false) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace },
    );
  }

  // Коли користувач зробив паузу в наборі – переносимо текст пошуку в адресу.
  // replace = true: кожна пауза під час набору не повинна ставати окремим кроком кнопки «Назад»
  useEffect(() => {
    if (debouncedSearch.trim() !== search) {
      setParam('q', debouncedSearch.trim(), true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Зворотна синхронізація: адреса змінилася «ззовні» (кнопка «Назад», скидання) – оновлюємо поле пошуку
  useEffect(() => {
    if (search !== debouncedSearch.trim()) {
      setSearchText(search);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function resetFilters() {
    setSearchText('');
    setSearchParams({});
  }

  const hasActiveFilters = Boolean(category || status || search || sort !== 'recent');

  return {
    filters: { category, status, search, sort },
    searchText,
    setSearchText,
    setCategory: (value) => setParam('category', value),
    setStatus: (value) => setParam('status', value),
    setSort: (value) => setParam('sort', value === 'recent' ? '' : value),
    resetFilters,
    hasActiveFilters,
  };
}
