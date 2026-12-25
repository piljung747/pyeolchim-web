import { useId } from 'react';

import { LEFT_CLUB_RECORD_TEXT, RECORD_QUESTION_SECTION_TEXT } from '../constants';
import type { LeftClubRecordQuestionBoxProps } from '../types';
import { RecordAnswerCard } from './record-answer-card';

const styles = {
  root: 'flex flex-col gap-3 rounded-lg border border-border-default px-6 py-5 max-md:rounded-[14px] max-md:p-4',
  head: 'flex items-start gap-2.5 max-md:flex-col max-md:gap-3',
  questionNo: 'mt-0.5 shrink-0 text-label-13-semibold text-text-brand max-md:mt-0 max-md:text-caption-12-bold',
  questionText:
    'min-w-0 flex-1 text-label-16-bold wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-label-15-bold',
  answerEmpty: 'text-body-14-regular text-text-tertiary',
} as const;

export function LeftClubRecordQuestionBox({ question, accountId, nickname }: LeftClubRecordQuestionBoxProps) {
  const titleId = useId();
  const { questionNo, questionText, myAnswer } = question;

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <p className={styles.questionNo}>{RECORD_QUESTION_SECTION_TEXT.QUESTION_NO(questionNo)}</p>
        <h3 id={titleId} className={styles.questionText}>
          {questionText}
        </h3>
      </div>
      {myAnswer === null ? (
        <p className={styles.answerEmpty}>{LEFT_CLUB_RECORD_TEXT.ANSWER_EMPTY}</p>
      ) : (
        <RecordAnswerCard answer={{ ...myAnswer, accountId, nickname, myself: true }} />
      )}
    </section>
  );
}
