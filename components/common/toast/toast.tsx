'use client';

import { Toast as ToastPrimitive } from 'radix-ui';

import type { ToastVariant } from './use-toast';

export const TOAST_DURATION_MS = 3000;

export const TOAST_TEXT = {
  REGION_LABEL: '안내',
  UNKNOWN_RESULT_MESSAGE: '처리됐는지 확인하지 못했어요',
  RETRY: '다시 확인',
} as const;

interface ToastProps {
  message: string;
  variant: ToastVariant;
  onRetry?: () => void;
  onOpenChange: (open: boolean) => void;
}

const styles = {
  root: 'flex items-center gap-3 rounded-md bg-text-primary px-5 py-3 text-label-15-medium whitespace-nowrap text-text-on-brand data-[state=open]:animate-in data-[state=open]:fade-in-0',
  retry: 'text-label-15-semibold text-text-on-brand outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
};

export function Toast({ message, variant, onRetry, onOpenChange }: ToastProps) {
  const isUnknownResult = variant === 'unknownResult';
  // 결과 모름은 [다시 확인] 을 누를 때까지 남아야 해서 ESC·밀어 닫기도 막는다
  const keepUnknownResultOpen = (event: Event) => {
    if (isUnknownResult) event.preventDefault();
  };

  return (
    <ToastPrimitive.Root
      open
      onOpenChange={onOpenChange}
      duration={isUnknownResult ? Infinity : TOAST_DURATION_MS}
      onEscapeKeyDown={keepUnknownResultOpen}
      onSwipeEnd={keepUnknownResultOpen}
      className={styles.root}
    >
      <ToastPrimitive.Description>{message}</ToastPrimitive.Description>
      {isUnknownResult && (
        <ToastPrimitive.Action altText={TOAST_TEXT.RETRY} onClick={onRetry} className={styles.retry}>
          {TOAST_TEXT.RETRY}
        </ToastPrimitive.Action>
      )}
    </ToastPrimitive.Root>
  );
}
