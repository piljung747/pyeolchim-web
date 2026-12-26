'use client';

import { useEffect, useRef, useState } from 'react';

import { useTermsVersion, useTermsVersions } from '@/hooks/queries/terms/use-terms-queries';

import type { TermsVersionContentProps } from '../types';
import { TermsVersionView } from './terms-version-view';

export function TermsVersionContent({ termsType }: TermsVersionContentProps) {
  const [selectedTermsVersionId, setSelectedTermsVersionId] = useState<number | null>(null);
  const changeSummaryRef = useRef<HTMLElement>(null);
  const focusOriginRef = useRef<Element | null>(null);

  const termsVersionsQuery = useTermsVersions(termsType);
  const { currentTermsVersion = null, termsVersionList = null } = termsVersionsQuery.data ?? {};
  // 다시 받은 목록에서 고른 버전이 빠졌으면 시행 중인 버전으로 돌아간다
  const selectedTermsVersion =
    termsVersionList?.find(({ termsVersionId }) => termsVersionId === selectedTermsVersionId) ?? currentTermsVersion;
  const isCurrentSelected = selectedTermsVersion?.termsVersionId === currentTermsVersion?.termsVersionId;
  const termsVersionQuery = useTermsVersion(isCurrentSelected ? null : (selectedTermsVersion?.termsVersionId ?? null));
  // 목록은 시행 일이 늦은 것부터라 마지막 예정 버전이 가장 먼저 시행된다
  const scheduledTermsVersion =
    termsVersionList?.findLast(({ termsVersionStat }) => termsVersionStat === 'SCHEDULED') ?? null;

  // 새 전문을 받는 사이 사람이 다른 곳으로 옮겨 갔으면 초점을 빼앗지 않는다
  const moveFocusToChangeSummary = () => {
    if (focusOriginRef.current === null || changeSummaryRef.current === null) return;
    if (document.activeElement === focusOriginRef.current) changeSummaryRef.current.focus();
    focusOriginRef.current = null;
  };
  useEffect(moveFocusToChangeSummary);

  const handleTermsVersionSelect = (termsVersionId: number) => {
    focusOriginRef.current = null;
    setSelectedTermsVersionId(termsVersionId);
  };

  const handleScheduledTermsVersionClick = () => {
    if (scheduledTermsVersion === null) return;
    focusOriginRef.current = document.activeElement;
    setSelectedTermsVersionId(scheduledTermsVersion.termsVersionId);
    // 이미 보고 있으면 다시 그려지지 않는다
    moveFocusToChangeSummary();
  };

  return (
    <TermsVersionView
      termsVersionList={termsVersionList}
      selectedTermsVersion={selectedTermsVersion}
      scheduledTermsVersion={scheduledTermsVersion}
      termsVersion={isCurrentSelected ? currentTermsVersion : (termsVersionQuery.data ?? null)}
      isTermsVersionsFailed={termsVersionsQuery.isError}
      isTermsVersionFailed={termsVersionQuery.isError}
      changeSummaryRef={changeSummaryRef}
      onTermsVersionSelect={handleTermsVersionSelect}
      onScheduledTermsVersionClick={handleScheduledTermsVersionClick}
      onTermsVersionsRetry={() => void termsVersionsQuery.refetch()}
      onTermsVersionRetry={() => void termsVersionQuery.refetch()}
    />
  );
}
