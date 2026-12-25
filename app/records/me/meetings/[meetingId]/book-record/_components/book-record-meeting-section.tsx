import Link from 'next/link';
import { useId } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toDtTextWithYear } from '@/services/club';

import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordMeetingSectionProps } from '../types';
import { BookRecordQuestionBox } from './book-record-question-box';

const styles = {
  root: 'flex flex-col rounded-lg border border-border-default bg-bg-surface px-8 pt-6 pb-7 max-md:gap-3 max-md:rounded-none max-md:border-0 max-md:border-t-3 max-md:border-bg-table-header max-md:px-5 max-md:py-6',
  head: 'flex min-h-12 items-center gap-2 pb-2 max-md:min-h-0 max-md:flex-wrap max-md:items-start max-md:gap-y-3 max-md:pb-0',
  title: 'min-w-0 text-body-17-bold wrap-anywhere text-text-primary max-md:flex-1 max-md:text-label-14-bold',
  myPresentation: 'shrink-0 max-md:order-last max-md:basis-full',
  // 768 미만의 누르는 영역은 아래 질문 상자를 덮지 않게 위로 더 넓힌다
  meetingNoteLink:
    'ml-auto max-md:h-auto max-md:gap-0 max-md:rounded-sm max-md:border-0 max-md:bg-transparent max-md:px-0 max-md:text-label-13-semibold max-md:text-text-brand max-md:before:-top-3.75 max-md:before:-bottom-3 max-md:before:h-auto max-md:before:translate-y-0',
  arrow: 'whitespace-pre md:hidden',
  questionList: 'flex flex-col max-md:gap-3 md:divide-y md:divide-border-default',
  message: 'text-body-14-regular text-text-tertiary max-md:text-label-13-regular md:py-5',
  questionAreaDivider: 'md:border-b md:border-border-default',
  reflection:
    'flex flex-col gap-2 pt-6 max-md:gap-1.5 max-md:rounded-lg max-md:bg-bg-brand-subtle max-md:p-3.5',
  reflectionTitle: 'text-body-14-semibold text-text-primary max-md:text-caption-12-bold max-md:text-text-brand',
  reflectionText:
    'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-secondary max-md:text-body-14-regular max-md:text-text-primary',
} as const;

export function BookRecordMeetingSection({ meeting }: BookRecordMeetingSectionProps) {
  const titleId = useId();
  const { clubId, clubName, clubLeft, meetingId, meetingNo, startDtm } = meeting;
  const { hasPresentation, hasMyPresentation, presentationRecordId, questionList, myReflectionText } = meeting;
  const dividerClassName = myReflectionText !== null && styles.questionAreaDivider;

  const renderQuestionArea = () => {
    // 나간 모임에서 답하지 않은 남의 발제는 질문도 발제의 ID 도 오지 않는다
    if (!hasPresentation || questionList.length === 0 || presentationRecordId === null) {
      return (
        <p className={cn(styles.message, dividerClassName)}>
          {hasPresentation ? BOOK_RECORD_TEXT.ANSWER_EMPTY : BOOK_RECORD_TEXT.PRESENTATION_EMPTY}
        </p>
      );
    }
    return (
      <ul className={cn(styles.questionList, dividerClassName)}>
        {questionList.map((question) => (
          <li key={question.questionId}>
            <BookRecordQuestionBox question={question} recordHref={ROUTES.RECORD(clubId, presentationRecordId)} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {BOOK_RECORD_TEXT.MEETING_TITLE(clubName, meetingNo, toDtTextWithYear(startDtm))}
        </h2>
        {hasMyPresentation && (
          <div className={styles.myPresentation}>
            <Badge variant="accentPoint">{BOOK_RECORD_TEXT.MY_PRESENTATION}</Badge>
          </div>
        )}
        {!clubLeft && (
          <Button asChild variant="secondary" className={styles.meetingNoteLink}>
            <Link
              href={ROUTES.MEETING_NOTE(clubId, meetingId)}
              aria-label={BOOK_RECORD_TEXT.MEETING_NOTE_LINK_LABEL(clubName, meetingNo)}
            >
              {BOOK_RECORD_TEXT.MEETING_NOTE_LINK}
              <span aria-hidden="true" className={styles.arrow}>
                {BOOK_RECORD_TEXT.LINK_ARROW}
              </span>
            </Link>
          </Button>
        )}
      </div>
      {renderQuestionArea()}
      {myReflectionText !== null && (
        <div className={styles.reflection}>
          <h3 className={styles.reflectionTitle}>{BOOK_RECORD_TEXT.MY_REFLECTION}</h3>
          <p className={styles.reflectionText}>{myReflectionText}</p>
        </div>
      )}
    </section>
  );
}
