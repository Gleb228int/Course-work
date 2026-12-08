import { useEffect, useState } from 'react';

/** Debounce: повертає value лише після паузи delay мс, щоб пошук не надсилав запит на кожну літеру. */
export function useDebouncedValue(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timerId);
  }, [value, delay]);

  return debouncedValue;
}
