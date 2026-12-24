import { useRef } from 'react';

import { FieldError } from '@/components/ui/field';

import { AutoHeightTextarea } from './auto-height-textarea';
import { RECORD_FORM_ID, RECORD_FORM_TEXT } from './constants';
import { RecordFormMobileHeader } from './record-form-mobile-header';
import { RecordQuestionFields } from './record-question-fields';
import { RecordQuoteField } from './record-quote-field';
import { RecordTypeField } from './record-type-field';
import type { RecordFormViewProps } from './types';
import { useKeyboardInset } from './use-keyboard-inset';

const styles = {
  root: 'flex min-h-dvh flex-col',
  body: 'flex flex-1 flex-col gap-4 px-5 pt-1 pb-3',
  meeting: 'truncate text-label-13-medium text-text-tertiary',
  recordTextRoot: 'flex-1',
  recordText:
    'text-body-16-regular text-text-primary placeholder:text-text-tertiary disabled:text-text-disabled disabled:placeholder:text-text-disabled',
  bottomBar: 'sticky bottom-[var(--keyboard-inset-bottom,0px)] z-10 bg-bg-page',
  error: 'mt-0 px-5 pb-0.5',
  lengthRow:
    'flex items-center gap-2 border-t border-border-default px-5 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))]',
  stat: 'min-w-0 flex-1 text-caption-12-regular text-text-tertiary',
  length: 'text-caption-12-medium text-text-secondary',
} as const;

export function RecordFormMobileView({
  variant,
  meetingNo,
  bookTitle,
  recordType,
  recordTypeList,
  values,
  questionFields,
  quoteField,
  recordTextErrorMessage,
  isRecordTextInvalid,
  lengthText,
  statText,
  isInputDisabled,
  isSubmittable,
  isSubmitting,
  onRecordTypeChange,
  onTemplateInsert,
  onRecordTextChange,
  onRecordTextBlur,
  onSubmit,
  onCloseClick,
}: RecordFormViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useKeyboardInset(rootRef);

  return (
    <div ref={rootRef} className={styles.root}>
      <RecordFormMobileHeader
        title={RECORD_FORM_TEXT.MOBILE_TITLE[variant][recordType]}
        submitLabel={RECORD_FORM_TEXT.SUBMIT[variant]}
        isSubmittable={isSubmittable}
        isSubmitting={isSubmitting}
        onSubmit={onSubmit}
        onCloseClick={onCloseClick}
      />
      <div className={styles.body}>
        <p className={styles.meeting}>{RECORD_FORM_TEXT.MEETING(meetingNo, bookTitle)}</p>
        <RecordTypeField
          recordType={recordType}
          recordTypeList={recordTypeList}
          isInputDisabled={isInputDisabled}
          onRecordTypeChange={onRecordTypeChange}
          onTemplateInsert={onTemplateInsert}
        />
        {recordType === 'PRESENTATION' && <RecordQuestionFields {...questionFields} />}
        <RecordQuoteField key={recordType} isMobile {...quoteField} />
        <AutoHeightTextarea
          id={RECORD_FORM_ID.RECORD_TEXT}
          aria-label={RECORD_FORM_TEXT.RECORD_TEXT_LABEL[recordType]}
          value={values.recordText}
          placeholder={RECORD_FORM_TEXT.RECORD_TEXT_PLACEHOLDER[recordType]}
          disabled={isInputDisabled}
          aria-invalid={isRecordTextInvalid}
          aria-describedby={recordTextErrorMessage === undefined ? undefined : RECORD_FORM_ID.RECORD_TEXT_MESSAGE}
          rootClassName={styles.recordTextRoot}
          className={styles.recordText}
          onChange={(event) => onRecordTextChange(event.target)}
          onBlur={onRecordTextBlur}
        />
      </div>
      <div data-bottom-bar="" className={styles.bottomBar}>
        {recordTextErrorMessage !== undefined && (
          <FieldError id={RECORD_FORM_ID.RECORD_TEXT_MESSAGE} className={styles.error}>
            {recordTextErrorMessage}
          </FieldError>
        )}
        <div className={styles.lengthRow}>
          <p className={styles.stat}>{statText}</p>
          <span className={styles.length}>{lengthText}</span>
        </div>
      </div>
    </div>
  );
}
