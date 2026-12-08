import { useEffect, useRef } from 'react';

/**
 * Спільна поведінка модальних вікон: Escape і клік по фону закривають вікно (якщо canClose), фокус
 * ставиться на initialFocusRef.
 */
function Modal({ isOpen, onClose, labelledBy, describedBy, role = 'dialog', canClose = true, initialFocusRef, className = 'max-w-sm', children }) {
  // Батьківський компонент зазвичай передає onClose як нову функцію під час кожного рендеру.
  // Зберігаємо актуальну версію в ref, щоб ефекти нижче не перезапускалися через це.
  const onCloseRef = useRef(onClose);
  const canCloseRef = useRef(canClose);
  // Оновлюємо ref після кожного рендеру (змінювати ref прямо під час рендеру React не дозволяє)
  useEffect(() => {
    onCloseRef.current = onClose;
    canCloseRef.current = canClose;
  });

  useEffect(() => {
    if (isOpen) initialFocusRef?.current?.focus();
  }, [isOpen, initialFocusRef]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && canCloseRef.current) onCloseRef.current();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  function handleBackdropMouseDown(event) {
    if (event.target === event.currentTarget && canClose) onClose();
  }

  return (
    <div onMouseDown={handleBackdropMouseDown} className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm">
      <div
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className={`w-full rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

export default Modal;
