import { useEffect, useEffectEvent, useId, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { TextareaWithLength } from '@/components/ui/textarea';
import { useMaxLength } from '@/hooks/use-max-length';
import { isFocusLost, useReturnFocus } from '@/hooks/use-return-focus';
import { RECORD_ANSWER_TEXT_MAX_LENGTH, RECORD_FIELD_ERROR_MESSAGE, recordAnswerSchema } from '@/services/record';

import { RECORD_QUESTION_SECTION_TEXT } from '../constants';
import type { RecordAnswerFormProps } from '../types';

const styles = {
  root: 'flex flex-col gap-3',
  error: 'mt-0.5',
  actions: 'flex justify-end gap-2',
  button: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
} as const;

export function RecordAnswerForm({
  variant,
  label,
  answerText,
  isPending,
  isUnknownResult = false,
  isMovedText = false,
  onChange,
  onSubmit,
  onCancel,
}: RecordAnswerFormProps) {
  const messageId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { isMaxLengthExceeded: isInputLimited, limitLength } = useMaxLength(RECORD_ANSWER_TEXT_MAX_LENGTH);
  // 옮겨 온 글이 쓰던 글 뒤에 붙으면 입력하지 않아도 상한을 넘는다
  const isMaxLengthExceeded = isInputLimited || answerText.length > RECORD_ANSWER_TEXT_MAX_LENGTH;
  const rememberSubmitButton = useReturnFocus(isPending, () => {});
  const isDisabled = isPending || isUnknownResult;
  const parsed = recordAnswerSchema.safeParse(answerText);

  // 옮겨 온 글이면 다른 질문의 저장이 끝나며 버튼으로 간 초점도 가져온다. 다른 칸에 쓰는 중이면 두고 간다
  const focusOnMount = useEffectEvent(() => {
    const textarea = textareaRef.current;
    const isTypingElsewhere = document.activeElement?.matches('input, textarea') ?? false;
    if (textarea === null || (isMovedText ? isTypingElsewhere : !isFocusLost())) return;
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  });

  // 이 칸을 연 버튼은 사라졌으므로 초점을 칸으로 옮기고, 고칠 글이 있으면 끝에서 이어 쓰게 한다
  useEffect(() => focusOnMount(), []);

  return (
    <div className={styles.root}>
      <div>
        <TextareaWithLength
          ref={textareaRef}
          aria-label={label}
          aria-describedby={isMaxLengthExceeded ? messageId : undefined}
          value={answerText}
          lengthText={RECORD_QUESTION_SECTION_TEXT.ANSWER_LENGTH(answerText.length, RECORD_ANSWER_TEXT_MAX_LENGTH)}
          disabled={isDisabled}
          onChange={(event) => onChange(limitLength(event.target, answerText.length))}
        />
        {isMaxLengthExceeded && (
          <FieldError id={messageId} className={styles.error}>
            {RECORD_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(RECORD_ANSWER_TEXT_MAX_LENGTH)}
          </FieldError>
        )}
      </div>
      <div className={styles.actions}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className={styles.button}
          disabled={isDisabled}
          onClick={onCancel}
        >
          {RECORD_QUESTION_SECTION_TEXT.ANSWER_CANCEL}
        </Button>
        <Button
          type="button"
          size="sm"
          className={styles.button}
          disabled={!parsed.success}
          isPending={isPending}
          onClick={(event) => {
            if (!parsed.success) return;
            rememberSubmitButton(event);
            onSubmit(parsed.data);
          }}
        >
          {RECORD_QUESTION_SECTION_TEXT.ANSWER_SUBMIT[variant]}
        </Button>
      </div>
    </div>
  );
}
