import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMaxLength } from '@/hooks/use-max-length';
import { RECORD_FIELD_ERROR_MESSAGE, RECORD_QUESTION_TEXT_MAX_LENGTH } from '@/services/record';

import { RECORD_FORM_TEXT } from './constants';
import type { RecordQuestionFieldProps } from './types';

// 768 미만의 지우기는 입력칸까지 8 뿐이라 누름 영역을 아래로 8, 위로 16 넓혀 앞뒤 칸을 덮지 않는 44 로 만든다
const styles = {
  root: 'grid grid-cols-[minmax(0,1fr)_20px] items-center md:grid-cols-[52px_minmax(0,1fr)_20px] md:gap-x-3',
  label: 'justify-self-start text-label-14-medium text-text-secondary',
  input: 'max-md:col-span-2 max-md:row-start-2 max-md:mt-2',
  delete:
    'relative size-5 rounded-sm text-icon-secondary outline-none before:absolute before:-inset-x-3 before:-top-4 before:-bottom-2 focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled md:before:-inset-y-3',
  error: 'mt-0.5 max-md:col-span-2 md:col-start-2',
} as const;

export function RecordQuestionField({
  id,
  questionNo,
  questionText,
  hasBlankError,
  isInputDisabled,
  onQuestionTextChange,
  onBlur,
  onDelete,
}: RecordQuestionFieldProps) {
  const { isMaxLengthExceeded, limitLength } = useMaxLength(RECORD_QUESTION_TEXT_MAX_LENGTH);
  const messageId = `${id}-message`;
  const errorMessage = isMaxLengthExceeded
    ? RECORD_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(RECORD_QUESTION_TEXT_MAX_LENGTH)
    : hasBlankError
      ? RECORD_FIELD_ERROR_MESSAGE.BLANK
      : undefined;

  return (
    <div className={styles.root}>
      <label htmlFor={id} className={styles.label}>
        {RECORD_FORM_TEXT.QUESTION_LABEL(questionNo)}
      </label>
      <Input
        id={id}
        value={questionText}
        placeholder={RECORD_FORM_TEXT.QUESTION_PLACEHOLDER}
        disabled={isInputDisabled}
        aria-invalid={hasBlankError}
        aria-describedby={errorMessage === undefined ? undefined : messageId}
        className={styles.input}
        onChange={(event) => onQuestionTextChange(limitLength(event.target))}
        onBlur={onBlur}
      />
      {onDelete && (
        <button
          type="button"
          aria-label={RECORD_FORM_TEXT.QUESTION_DELETE(questionNo)}
          disabled={isInputDisabled}
          className={styles.delete}
          onClick={onDelete}
        >
          <XMarkIcon variant="recordQuestionField" />
        </button>
      )}
      {errorMessage !== undefined && (
        <FieldError id={messageId} className={styles.error}>
          {errorMessage}
        </FieldError>
      )}
    </div>
  );
}
