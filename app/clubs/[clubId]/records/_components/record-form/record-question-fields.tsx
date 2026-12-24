import { flushSync } from 'react-dom';

import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { MAX_RECORD_QUESTION_COUNT, RECORD_FIELD_ERROR_MESSAGE } from '@/services/record';
import { isBlankText } from '@/shared/lib/blank-text';

import { RECORD_FORM_ID, RECORD_FORM_TEXT } from './constants';
import { toRecordQuestionFieldValue } from './record-form-state';
import { RecordQuestionField } from './record-question-field';
import type { RecordQuestionFieldsProps, RecordQuestionFieldValue } from './types';

const styles = {
  root: 'flex flex-col gap-4 rounded-lg border border-border-default p-4 md:gap-3 md:p-6',
  header: 'flex items-center gap-2',
  title: 'text-body-17-bold text-text-primary',
  count: 'text-label-13-regular text-text-tertiary',
  guide: 'text-label-13-regular text-text-tertiary',
  countError: 'mt-0',
  add: 'self-start',
} as const;

export function RecordQuestionFields({
  questionList,
  answeredQuestionIdList,
  blankErrorKeyList,
  isInputDisabled,
  onQuestionListChange,
  onBlankErrorCheck,
  onBlankErrorClear,
}: RecordQuestionFieldsProps) {
  const isAnswered = ({ questionId }: RecordQuestionFieldValue) =>
    questionId !== null && answeredQuestionIdList.includes(questionId);
  const answeredQuestionNoList = questionList.flatMap((question, index) => (isAnswered(question) ? [index + 1] : []));
  const isEveryQuestionBlank = questionList.every(({ questionText }) => isBlankText(questionText));

  const changeAndFocus = (nextList: RecordQuestionFieldValue[], focusIndex: number) => {
    flushSync(() => onQuestionListChange(nextList));
    document.getElementById(RECORD_FORM_ID.QUESTION(nextList[focusIndex].fieldKey))?.focus();
  };

  const handleQuestionTextChange = (fieldKey: string, questionText: string) => {
    onBlankErrorClear(fieldKey);
    onQuestionListChange(
      questionList.map((question) => (question.fieldKey === fieldKey ? { ...question, questionText } : question))
    );
  };

  const renderGuide = () => {
    if (questionList.length > MAX_RECORD_QUESTION_COUNT) {
      return (
        <FieldError className={styles.countError}>
          {RECORD_FIELD_ERROR_MESSAGE.MAX_QUESTION_COUNT_EXCEEDED(MAX_RECORD_QUESTION_COUNT)}
        </FieldError>
      );
    }
    if (isEveryQuestionBlank) return <p className={styles.guide}>{RECORD_FIELD_ERROR_MESSAGE.QUESTION_REQUIRED}</p>;
    if (answeredQuestionNoList.length === 0) return null;
    return <p className={styles.guide}>{RECORD_FORM_TEXT.ANSWERED_QUESTION(answeredQuestionNoList)}</p>;
  };

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <h2 className={styles.title}>{RECORD_FORM_TEXT.QUESTION_LIST_TITLE}</h2>
        <span className={styles.count}>
          {RECORD_FORM_TEXT.QUESTION_COUNT(questionList.length, MAX_RECORD_QUESTION_COUNT)}
        </span>
      </div>
      {questionList.map((question, index) => (
        <RecordQuestionField
          key={question.fieldKey}
          id={RECORD_FORM_ID.QUESTION(question.fieldKey)}
          questionNo={index + 1}
          questionText={question.questionText}
          hasBlankError={blankErrorKeyList.includes(question.fieldKey)}
          isInputDisabled={isInputDisabled}
          onQuestionTextChange={(questionText) => handleQuestionTextChange(question.fieldKey, questionText)}
          onBlur={() => onBlankErrorCheck(question.fieldKey, question.questionText)}
          onDelete={
            questionList.length > 1 && !isAnswered(question)
              ? () =>
                  changeAndFocus(
                    questionList.filter(({ fieldKey }) => fieldKey !== question.fieldKey),
                    Math.max(0, index - 1)
                  )
              : undefined
          }
        />
      ))}
      {renderGuide()}
      <Button
        type="button"
        variant="secondary"
        className={styles.add}
        disabled={isInputDisabled || questionList.length >= MAX_RECORD_QUESTION_COUNT}
        onClick={() => changeAndFocus([...questionList, toRecordQuestionFieldValue()], questionList.length)}
      >
        {RECORD_FORM_TEXT.QUESTION_ADD}
      </Button>
    </div>
  );
}
