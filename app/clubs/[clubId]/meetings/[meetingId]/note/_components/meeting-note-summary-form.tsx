import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { TextareaWithLength } from '@/components/ui/textarea';
import { useMaxLength } from '@/hooks/use-max-length';
import { NOTE_SUMMARY_TEXT_MAX_LENGTH, noteSummarySchema } from '@/services/record';

import { MEETING_NOTE_ID, MEETING_NOTE_SUMMARY_TEXT } from '../constants';
import type { MeetingNoteSummaryFormProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4 rounded-lg bg-bg-subtle p-6 max-md:gap-2.5 max-md:p-0',
  actions: 'flex justify-end gap-2',
} as const;

export function MeetingNoteSummaryForm({
  summaryText,
  isInputDisabled,
  isSubmitDisabled,
  isSubmitting,
  onSummaryTextChange,
  onSubmit,
  onCancel,
}: MeetingNoteSummaryFormProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { limitLength } = useMaxLength(NOTE_SUMMARY_TEXT_MAX_LENGTH);
  const parsed = noteSummarySchema.safeParse({ summaryText });

  // autoFocus 는 커서를 글 앞에 둔다
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea === null) return;
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    textarea.scrollTop = textarea.scrollHeight;
  }, []);

  return (
    <div className={styles.root}>
      <TextareaWithLength
        ref={textareaRef}
        aria-label={MEETING_NOTE_SUMMARY_TEXT.TITLE}
        value={summaryText}
        lengthText={MEETING_NOTE_SUMMARY_TEXT.LENGTH(summaryText.length, NOTE_SUMMARY_TEXT_MAX_LENGTH)}
        disabled={isInputDisabled}
        onChange={(event) => onSummaryTextChange(limitLength(event.target))}
      />
      <div className={styles.actions}>
        <Button
          id={MEETING_NOTE_ID.SUMMARY_CANCEL}
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {MEETING_NOTE_SUMMARY_TEXT.CANCEL}
        </Button>
        <Button
          id={MEETING_NOTE_ID.SUMMARY_SUBMIT}
          type="button"
          disabled={isSubmitDisabled || !parsed.success}
          isPending={isSubmitting}
          onClick={(event) => {
            if (parsed.success) onSubmit(parsed.data, event);
          }}
        >
          {MEETING_NOTE_SUMMARY_TEXT.SUBMIT}
        </Button>
      </div>
    </div>
  );
}
