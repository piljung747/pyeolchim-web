'use client';

import { Toast as ToastPrimitive } from 'radix-ui';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import { Toast, TOAST_TEXT } from './toast';
import { ToastContext, type ShowToastOptions, type ToastContextValue, type ToastVariant } from './use-toast';

interface ToastState {
  id: number;
  message: string;
  variant: ToastVariant;
  onRetry?: () => void;
}

const styles = {
  viewport: 'fixed bottom-10 left-1/2 z-50 flex -translate-x-1/2 flex-col outline-none',
};

// 한 번에 하나만 보인다 — 새 토스트가 오면 지금 것을 바꾼다
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextIdRef = useRef(0);

  const showToast = useCallback((options: ShowToastOptions) => {
    nextIdRef.current += 1;
    const id = nextIdRef.current;
    setToast(
      options.variant === 'unknownResult'
        ? { id, message: TOAST_TEXT.UNKNOWN_RESULT_MESSAGE, variant: 'unknownResult', onRetry: options.onRetry }
        : { id, message: options.message, variant: 'default' }
    );
    return id;
  }, []);

  const hideToast = useCallback((id: number) => {
    setToast((current) => (current?.id === id ? null : current));
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ showToast, hideToast }), [showToast, hideToast]);

  return (
    <ToastContext.Provider value={value}>
      <ToastPrimitive.Provider label={TOAST_TEXT.REGION_LABEL}>
        {children}
        {toast && (
          <Toast
            key={toast.id}
            message={toast.message}
            variant={toast.variant}
            onRetry={toast.onRetry}
            onOpenChange={(open) => {
              if (!open) hideToast(toast.id);
            }}
          />
        )}
        <ToastPrimitive.Viewport className={styles.viewport} />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
