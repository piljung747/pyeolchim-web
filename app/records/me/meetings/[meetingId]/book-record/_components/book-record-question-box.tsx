import Link from 'next/link';

import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordQuestionBoxProps } from '../types';

const styles = {
  root: 'flex items-start gap-3 rounded-sm py-5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus max-md:flex-col max-md:gap-2 max-md:rounded-lg max-md:border max-md:border-border-default max-md:p-3.5',
  questionNo: 'shrink-0 text-body-14-semibold text-text-brand max-md:text-caption-12-bold',
  body: 'flex min-w-0 flex-1 flex-col gap-2.5 max-md:w-full max-md:gap-2',
  questionText:
    'text-label-16-semibold wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-label-15-bold',
  answer: 'flex flex-col gap-1.5 rounded-md bg-bg-subtle px-5 py-4 max-md:gap-1 max-md:px-3 max-md:py-2.5',
  answerTitle: 'text-caption-12-semibold text-text-secondary max-md:text-caption-11-semibold',
  answerText: 'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
  answerEmpty: 'text-body-14-regular text-text-tertiary max-md:text-label-13-regular',
} as const;

export function BookRecordQuestionBox({ question, recordHref }: BookRecordQuestionBoxProps) {
  const { questionNo, questionText, myAnswerText } = question;

  return (
    <Link href={recordHref} className={styles.root}>
      <p className={styles.questionNo}>{BOOK_RECORD_TEXT.QUESTION_NO(questionNo)}</p>
      <div className={styles.body}>
        <h3 className={styles.questionText}>{questionText}</h3>
        {myAnswerText === null ? (
          <p className={styles.answerEmpty}>{BOOK_RECORD_TEXT.ANSWER_EMPTY}</p>
        ) : (
          <div className={styles.answer}>
            <p className={styles.answerTitle}>{BOOK_RECORD_TEXT.MY_ANSWER}</p>
            <p className={styles.answerText}>{myAnswerText}</p>
          </div>
        )}
      </div>
    </Link>
  );
}
