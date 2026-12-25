'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { ROUTES } from '@/constants/routes';
import { useBookRecord } from '@/hooks/queries/record/use-record-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isMeetingNotFoundError } from '@/services/club';
import type { BookRecordResponse } from '@/services/record';

import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordContentProps } from '../types';
import { BookRecordMobileHeader } from './book-record-mobile-header';
import { BookRecordView } from './book-record-view';

const styles = {
  main: 'flex-1 bg-bg-page md:px-10 md:pt-22 md:pb-30',
  container: 'mx-auto flex w-full flex-col md:max-w-210 md:gap-8',
  back: 'relative flex items-center gap-1 self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus max-md:hidden',
  backIcon: 'shrink-0 text-icon-secondary',
  sectionState: 'max-md:px-5 max-md:pt-6',
} as const;

const YEAR_LENGTH = 4;

// 통계는 그해에 그 책을 처음 읽은 회차로 이 화면을 열어서, 주소의 회차의 해가 보던 연도다
const getReadingStatisticsYear = (bookRecord: BookRecordResponse | undefined, meetingId: number) => {
  const startDtm = bookRecord?.meetingList.find((meeting) => meeting.meetingId === meetingId)?.startDtm;
  return startDtm === undefined ? undefined : Number(startDtm.slice(0, YEAR_LENGTH));
};

export function BookRecordContent({ meetingId }: BookRecordContentProps) {
  const { data: bookRecord, error, refetch } = useBookRecord(meetingId);
  if (isMeetingNotFoundError(error)) notFound();

  const backHref = ROUTES.READING_STATISTICS(getReadingStatisticsYear(bookRecord, meetingId));

  const renderSectionState = () => {
    if (error === null) return <SectionSkeleton variant="card" />;
    return isUnauthorizedError(error) ? null : <SectionFailed onRetry={() => void refetch()} />;
  };

  return (
    <main className={styles.main}>
      <BookRecordMobileHeader backHref={backHref} />
      <div className={styles.container}>
        <Link href={backHref} className={styles.back}>
          <ChevronLeftIcon variant="voteContent" className={styles.backIcon} />
          {BOOK_RECORD_TEXT.BACK}
        </Link>
        {bookRecord === undefined ? (
          <div className={styles.sectionState}>{renderSectionState()}</div>
        ) : (
          <BookRecordView bookRecord={bookRecord} />
        )}
      </div>
    </main>
  );
}
