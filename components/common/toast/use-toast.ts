'use client';

import { createContext, useContext } from 'react';

export type ToastVariant = 'default' | 'unknownResult';

export type ShowToastOptions =
  | { variant?: 'default'; message: string }
  | { variant: 'unknownResult'; onRetry: () => void; isKept?: boolean };

export interface ToastContextValue {
  showToast: (options: ShowToastOptions) => number;
  showNextToast: (options: ShowToastOptions) => number;
  hideToast: (id: number) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast 는 ToastProvider 안에서만 쓴다');
  return value;
}
