import Link from 'next/link';
import { useId } from 'react';

import { cn } from '@/lib/utils';

import { MEETING_NOTE_QUESTION_TEXT, MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteQuestionBoxProps } from '../types';
import { MeetingNoteAnswerRow } from './meeting-note-answer-row';

// 양옆 글자의 줄 높이를 질문 글과 같게 두어 질문의 첫 줄 가운데에 맞춘다
const styles = {
  root: 'flex flex-col gap-3 rounded-lg border border-border-default px-6 py-5 max-md:rounded-[14px] max-md:p-4',
  link: 'outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  head: 'flex items-start gap-2.5 max-md:flex-wrap max-md:justify-between max-md:gap-y-3',
  questionNo:
    'shrink-0 text-body-14-semibold leading-6.5 text-text-brand max-md:text-caption-12-bold max-md:leading-4',
  questionText:
    'min-w-0 flex-1 text-body-17-bold wrap-anywhere whitespace-pre-wrap text-text-primary max-md:order-last max-md:basis-full max-md:text-label-15-bold',
  answerCount:
    'shrink-0 text-label-13-regular leading-6.5 text-text-tertiary max-md:text-caption-12-medium max-md:leading-4',
  empty: 'text-body-14-regular text-text-tertiary',
  answerList: 'flex flex-col gap-3',
  // 위는 답 카드와의 간격까지만 넓히고 모자란 만큼은 아래로 넓힌다
  answersLink:
    'relative self-start rounded-sm text-label-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-top-3 before:-bottom-3.5 focus-visible:ring-2 focus-visible:ring-border-focus max-md:text-label-13-semibold max-md:before:-bottom-3.75',
  arrow: 'md:hidden',
} as const;

export function MeetingNoteQuestionBox({ question, recordHref, isClubClosed }: MeetingNoteQuestionBoxProps) {
  const titleId = useId();
  const { questionNo, questionText, answerCount, answerList } = question;
  const isAnswersLinkVisible = answerCount > answerList.length;

  const head = (
    <div className={styles.head}>
      <p className={styles.questionNo}>{MEETING_NOTE_QUESTION_TEXT.QUESTION_NO(questionNo)}</p>
      <h3 id={titleId} className={styles.questionText}>
        {questionText}
      </h3>
      <p className={styles.answerCount}>{MEETING_NOTE_QUESTION_TEXT.ANSWER_COUNT(answerCount)}</p>
    </div>
  );

  if (answerCount === 0) {
    return (
      <Link href={recordHref} className={cn(styles.root, styles.link)}>
        {head}
        <p className={styles.empty}>
          {isClubClosed ? MEETING_NOTE_QUESTION_TEXT.CLUB_CLOSED_ANSWER_EMPTY : MEETING_NOTE_QUESTION_TEXT.ANSWER_EMPTY}
        </p>
      </Link>
    );
  }

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      {head}
      <ul className={styles.answerList}>
        {answerList.map((answer, index) => (
          <li key={answer.answerId}>
            <MeetingNoteAnswerRow
              answer={answer}
              recordHref={recordHref}
              isLast={!isAnswersLinkVisible && index === answerList.length - 1}
            />
          </li>
        ))}
      </ul>
      {isAnswersLinkVisible && (
        <Link href={recordHref} className={styles.answersLink}>
          {MEETING_NOTE_QUESTION_TEXT.ANSWERS_LINK}
          <span aria-hidden="true" className={styles.arrow}>
            {MEETING_NOTE_TEXT.LINK_ARROW}
          </span>
        </Link>
      )}
    </section>
  );
}
