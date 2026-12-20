'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { ToastProvider } from '@/components/common/toast/toast-provider';
import { SessionProvider } from '@/features/auth';

export function Providers({ children }: { children: ReactNode }) {
  // 요청마다 새 QueryClient 를 만들지 않는다 — 만들면 캐시가 매 렌더 비워진다.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, refetchOnReconnect: 'always' } },
      })
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SessionProvider>{children}</SessionProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
