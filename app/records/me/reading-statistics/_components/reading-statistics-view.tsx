import Link from 'next/link';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROUTES } from '@/constants/routes';
import type { ReadingStatisticsResponse } from '@/services/record';

import { CountBox } from '../../_components/count-box';
import { MyRecordsFrame } from '../../_components/my-records-frame';
import { FIRST_VISIBLE_BOOK_COUNT, READING_STATISTICS_ID, READING_STATISTICS_TEXT } from '../constants';
import type { ReadingStatisticsViewProps } from '../types';
import { MonthlyAttendedMeetingChart } from './monthly-attended-meeting-chart';
import { ReadingStatisticsBookCard } from './reading-statistics-book-card';
import { ReadingStatisticsMessageBox } from './reading-statistics-message-box';

const styles = {
  root: 'flex flex-col gap-7 md:gap-6',
  year: 'w-40',
  countBoxList: 'grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4',
  answerCount: 'mt-2 text-label-13-medium text-text-secondary md:text-label-13-regular md:text-text-tertiary',
  readBooks: 'flex flex-col gap-4',
  readBooksHead: 'flex items-center gap-1.5 md:justify-between',
  readBooksTitle: 'text-label-17-bold text-text-primary md:text-label-18-bold',
  readBooksCount: 'text-label-17-bold text-text-brand md:text-body-14-medium md:text-text-secondary',
  // 1280 이상에서는 책이 10권보다 적어도 열 칸을 그대로 둔다
  bookList:
    'grid grid-cols-3 gap-x-3 gap-y-5 md:grid-cols-5 md:gap-6 xl:grid-cols-[repeat(10,minmax(0,120px))] xl:justify-between xl:gap-x-4',
  more: 'self-center',
} as const;

export function ReadingStatisticsView({
  year,
  yearList,
  currentMonth,
  readingStatistics,
  isFailed,
  isExpanded,
  onYearChange,
  onMoreClick,
  onRetry,
}: ReadingStatisticsViewProps) {
  const renderReadBooks = ({ readBookCount, readBookList }: ReadingStatisticsResponse) => {
    const visibleBookList = isExpanded ? readBookList : readBookList.slice(0, FIRST_VISIBLE_BOOK_COUNT);
    return (
      <section aria-labelledby={READING_STATISTICS_ID.READ_BOOKS_TITLE} className={styles.readBooks}>
        <div className={styles.readBooksHead}>
          <h2 id={READING_STATISTICS_ID.READ_BOOKS_TITLE} className={styles.readBooksTitle}>
            {READING_STATISTICS_TEXT.READ_BOOKS(year)}
          </h2>
          <p className={styles.readBooksCount}>{READING_STATISTICS_TEXT.READ_BOOKS_COUNT(readBookCount)}</p>
        </div>
        <ul className={styles.bookList}>
          {visibleBookList.map((book) => (
            <li key={book.meetingId}>
              <ReadingStatisticsBookCard book={book} />
            </li>
          ))}
        </ul>
        {visibleBookList.length < readBookList.length && (
          <Button type="button" variant="secondary" className={styles.more} onClick={onMoreClick}>
            {READING_STATISTICS_TEXT.MORE}
          </Button>
        )}
      </section>
    );
  };

  const renderReadingStatistics = () => {
    if (readingStatistics === null) {
      return isFailed ? <SectionFailed onRetry={onRetry} /> : <SectionSkeleton variant="card" />;
    }
    const {
      readBookCount,
      attendedMeetingCount,
      presentationCount,
      reflectionCount,
      answerCount,
      monthlyAttendedMeetingCountList,
    } = readingStatistics;
    return (
      <>
        <div>
          <dl className={styles.countBoxList}>
            <CountBox
              variant="readingStatistics"
              label={READING_STATISTICS_TEXT.READ_BOOK_COUNT}
              count={readBookCount}
              unit={READING_STATISTICS_TEXT.READ_BOOK_COUNT_UNIT}
            />
            <CountBox
              variant="readingStatistics"
              label={READING_STATISTICS_TEXT.ATTENDED_MEETING_COUNT}
              count={attendedMeetingCount}
              unit={READING_STATISTICS_TEXT.ATTENDED_MEETING_COUNT_UNIT}
            />
            <CountBox
              variant="readingStatistics"
              label={READING_STATISTICS_TEXT.PRESENTATION_COUNT}
              count={presentationCount}
              unit={READING_STATISTICS_TEXT.RECORD_COUNT_UNIT}
            />
            <CountBox
              variant="readingStatistics"
              label={READING_STATISTICS_TEXT.REFLECTION_COUNT}
              count={reflectionCount}
              unit={READING_STATISTICS_TEXT.RECORD_COUNT_UNIT}
            />
          </dl>
          <p className={styles.answerCount}>{READING_STATISTICS_TEXT.ANSWER_COUNT(answerCount)}</p>
        </div>
        {attendedMeetingCount === 0 ? (
          <SectionEmpty
            title={READING_STATISTICS_TEXT.EMPTY(year)}
            action={
              <Button asChild>
                <Link href={ROUTES.CLUB_SEARCH}>{READING_STATISTICS_TEXT.CLUB_SEARCH}</Link>
              </Button>
            }
          />
        ) : (
          <>
            <MonthlyAttendedMeetingChart
              monthlyAttendedMeetingCountList={monthlyAttendedMeetingCountList}
              currentMonth={currentMonth}
            />
            {renderReadBooks(readingStatistics)}
          </>
        )}
        <ReadingStatisticsMessageBox />
      </>
    );
  };

  return (
    <MyRecordsFrame selectedTab="reading-statistics">
      <div className={styles.root}>
        <Select value={String(year)} onValueChange={(value) => onYearChange(Number(value))}>
          <SelectTrigger aria-label={READING_STATISTICS_TEXT.YEAR_LABEL} className={styles.year}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {yearList.map((optionYear) => (
              <SelectItem key={optionYear} value={String(optionYear)}>
                {READING_STATISTICS_TEXT.YEAR(optionYear)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {renderReadingStatistics()}
      </div>
    </MyRecordsFrame>
  );
}
