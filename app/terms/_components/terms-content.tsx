'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { startTransition, useOptimistic } from 'react';

import { ROUTES } from '@/constants/routes';
import { useHasSession } from '@/features/auth';
import type { TermsType } from '@/services/terms';

import { DEFAULT_TERMS_TYPE, TERMS_TYPE_LIST } from '../constants';
import type { TermsContentProps } from '../types';
import { TermsVersionContent } from './terms-version-content';
import { TermsView } from './terms-view';

export function TermsContent({ hasSessionMarker }: TermsContentProps) {
  const router = useRouter();
  const requestedTermsType = useSearchParams().get('termsType');
  const hasSession = useHasSession(hasSessionMarker);
  const routeTermsType = TERMS_TYPE_LIST.find((value) => value === requestedTermsType) ?? DEFAULT_TERMS_TYPE;
  // 주소가 바뀌기를 기다리는 동안 앞 탭을 다시 누르면 Radix Tabs 가 이미 고른 탭으로 보고 무시하므로 먼저 바꿔 보인다
  const [termsType, setOptimisticTermsType] = useOptimistic(routeTermsType);

  const handleTermsTypeChange = (nextTermsType: TermsType) =>
    startTransition(() => {
      setOptimisticTermsType(nextTermsType);
      router.replace(ROUTES.TERMS(nextTermsType), { scroll: false });
    });

  return (
    <TermsView termsType={termsType} hasSession={hasSession} onTermsTypeChange={handleTermsTypeChange}>
      <TermsVersionContent key={termsType} termsType={termsType} />
    </TermsView>
  );
}
