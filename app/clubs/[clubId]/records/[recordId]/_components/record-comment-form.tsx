import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useRegisterRecordComment } from '@/hooks/queries/record/use-record-queries';
import { useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useMaxLength } from '@/hooks/use-max-length';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isUnknownResultError } from '@/services/club';
import {
  RECORD_COMMENT_TEXT_MAX_LENGTH,
  RECORD_FIELD_ERROR_MESSAGE,
  recordCommentSchema,
  type RecordCommentRegisterRequest,
} from '@/services/record';

import { RECORD_COMMENT_SECTION_TEXT } from '../constants';
import type { RecordCommentFormProps } from '../types';
import { useRecordErrorToast } from './use-record-error-toast';

const styles = {
  root: 'flex items-start gap-2 md:mt-2',
  field: 'min-w-0 flex-1',
  error: 'mt-0.5',
  submit: 'w-24',
} as const;

export function RecordCommentForm({ clubId, recordId, inputRef }: RecordCommentFormProps) {
  const messageId = useId();
  const showRecordErrorToast = useRecordErrorToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const registerMutation = useRegisterRecordComment(clubId, recordId);
  const { isMaxLengthExceeded, setIsMaxLengthExceeded, limitLength } = useMaxLength(RECORD_COMMENT_TEXT_MAX_LENGTH);
  const [commentText, setCommentText] = useState('');
  const [commentRegisterReqId, setCommentRegisterReqId] = useState(() => crypto.randomUUID());
  const [unknownResultBody, setUnknownResultBody] = useState<RecordCommentRegisterRequest | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  // 결과를 모르는 동안에는 칸이 잠겨 있어 [등록] 이 초점을 받는다
  const requestFocus = useFocusAfterRender(() => [inputRef.current, submitButtonRef.current]);
  const parsed = recordCommentSchema.safeParse(commentText);

  const submitComment = (body: RecordCommentRegisterRequest) => {
    hideUnknownResultToast();
    registerMutation.mutate(body, {
      onSuccess: () => {
        setUnknownResultBody(null);
        setCommentText('');
        setIsMaxLengthExceeded(false);
        setCommentRegisterReqId(crypto.randomUUID());
        requestFocus();
      },
      onError: (error) => {
        requestFocus();
        if (isUnknownResultError(error)) {
          setUnknownResultBody(body);
          showUnknownResultToast(() => submitComment(body));
          return;
        }
        setUnknownResultBody(null);
        showRecordErrorToast(error);
      },
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (registerMutation.isPending) return;
    if (unknownResultBody !== null) return submitComment(unknownResultBody);
    if (parsed.success) submitComment({ commentRegisterReqId, commentText: parsed.data });
  };

  // 한글 조합 중 Enter 는 글자 확정이다. 브라우저마다 조합이 끝나는 이벤트 순서가 달라 isComposing 과 229 를 함께 본다
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
  };

  return (
    <form className={styles.root} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <Input
          ref={inputRef}
          type="text"
          autoComplete="off"
          aria-label={RECORD_COMMENT_SECTION_TEXT.PLACEHOLDER}
          aria-describedby={isMaxLengthExceeded ? messageId : undefined}
          placeholder={RECORD_COMMENT_SECTION_TEXT.PLACEHOLDER}
          value={commentText}
          disabled={registerMutation.isPending || unknownResultBody !== null}
          onChange={(event) => setCommentText(limitLength(event.target))}
          onKeyDown={handleKeyDown}
        />
        {isMaxLengthExceeded && (
          <FieldError id={messageId} className={styles.error}>
            {RECORD_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(RECORD_COMMENT_TEXT_MAX_LENGTH)}
          </FieldError>
        )}
      </div>
      <Button
        ref={submitButtonRef}
        type="submit"
        size="lg"
        className={styles.submit}
        disabled={!parsed.success}
        isPending={registerMutation.isPending}
      >
        {RECORD_COMMENT_SECTION_TEXT.SUBMIT}
      </Button>
    </form>
  );
}
