'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useOptimistic, useState } from 'react';

import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { ROUTES } from '@/constants/routes';
import { useReadingStatistics } from '@/hooks/queries/record/use-record-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { isUnauthorizedError } from '@/services/auth';
import { getKstNow } from '@/shared/lib/kst-dtm';

import { MyRecordsFrame } from '../../_components/my-records-frame';
import { FIRST_VISIBLE_BOOK_COUNT, READING_STATISTICS_ID } from '../constants';
import type { ReadingStatisticsContentProps } from '../types';
import { ReadingStatisticsView } from './reading-statistics-view';

const toYearList = (signupYear: number, currentYear: number): number[] =>
  Array.from({ length: Math.max(1, currentYear - signupYear + 1) }, (_, index) => currentYear - index);

function ReadingStatisticsYearContent({
  requestedYear,
  signupYear,
}: ReadingStatisticsContentProps & { signupYear: number }) {
  const router = useRouter();
  const [currentYear, currentMonth] = getKstNow().split('-').map(Number);
  const yearList = toYearList(signupYear, currentYear);
  const routeYear = requestedYear !== null && yearList.includes(requestedYear) ? requestedYear : currentYear;
  // 고른 연도는 주소가 갖는다. 주소가 바뀌기를 기다리는 동안에도 앞 해의 숫자를 남기지 않으려고 먼저 바꿔 보인다
  const [year, setOptimisticYear] = useOptimistic(routeYear);
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const { data, error, refetch } = useReadingStatistics(year);

  const requestMoreBookFocus = useFocusAfterRender(() => {
    const firstMoreBook = data?.readBookList[FIRST_VISIBLE_BOOK_COUNT];
    return firstMoreBook === undefined
      ? []
      : [document.getElementById(READING_STATISTICS_ID.BOOK(firstMoreBook.meetingId))];
  });

  const handleYearChange = (nextYear: number) => {
    // Radix Select 는 목록에 없는 빈 값으로도 부를 수 있다
    if (!yearList.includes(nextYear)) return;
    setExpandedYear(null);
    startTransition(() => {
      setOptimisticYear(nextYear);
      router.replace(ROUTES.READING_STATISTICS(nextYear), { scroll: false });
    });
  };

  const handleMoreClick = () => {
    requestMoreBookFocus();
    setExpandedYear(year);
  };

  return (
    <ReadingStatisticsView
      year={year}
      yearList={yearList}
      currentMonth={year === currentYear ? currentMonth : null}
      readingStatistics={data ?? null}
      isFailed={data === undefined && error !== null && !isUnauthorizedError(error)}
      isExpanded={expandedYear === year}
      onYearChange={handleYearChange}
      onMoreClick={handleMoreClick}
      onRetry={() => void refetch()}
    />
  );
}

export function ReadingStatisticsContent({ requestedYear }: ReadingStatisticsContentProps) {
  const signupYear = useSession({ enabled: false }).data?.signupYear;

  // 가입한 해를 모르면 주소의 연도가 맞는지 가릴 수 없어서, 다른 해를 먼저 요청하지 않게 조회를 미룬다
  if (signupYear === undefined) {
    return (
      <MyRecordsFrame selectedTab="reading-statistics">
        <SectionSkeleton variant="card" />
      </MyRecordsFrame>
    );
  }
  return <ReadingStatisticsYearContent requestedYear={requestedYear} signupYear={signupYear} />;
}
