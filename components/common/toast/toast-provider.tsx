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

// 아래 고정 바가 있는 화면에서는 토스트가 바의 버튼을 가리지 않게 바(안내 줄이 있으면 92) 위로 올린다.
// 회차 상세의 바는 768 이상에서 숨지만 DOM 에는 남아 있어 768 미만에서만 올리고, 초대 페이지('always')는 폭과 관계없이 올린다.
// 알럿·팝업은 z-50 이고 body 끝에 그려져, 토스트도 50 이면 덮개 아래에 깔린다
const styles = {
  viewport:
    'fixed bottom-10 left-1/2 z-60 flex -translate-x-1/2 flex-col outline-none max-md:[body:has([data-bottom-bar])_&]:bottom-[calc(108px+env(safe-area-inset-bottom))] [body:has([data-bottom-bar=always])_&]:bottom-[calc(108px+env(safe-area-inset-bottom))]',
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
        <ToastPrimitive.Viewport data-toast-viewport="" className={styles.viewport} />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
