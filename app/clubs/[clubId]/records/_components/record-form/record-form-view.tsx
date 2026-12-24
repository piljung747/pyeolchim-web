import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { TextareaWithLength } from '@/components/ui/textarea';

import { RECORD_FORM_ID, RECORD_FORM_TEXT } from './constants';
import { RecordQuestionFields } from './record-question-fields';
import { RecordQuoteField } from './record-quote-field';
import { RecordTypeField } from './record-type-field';
import type { RecordFormViewProps } from './types';

const styles = {
  root: 'flex flex-col gap-7 wrap-anywhere',
  header: 'flex flex-col gap-1.5',
  club: 'text-body-14-regular text-text-tertiary',
  title: 'text-heading-28-bold text-text-primary',
  field: 'flex flex-col gap-2',
  label: 'self-start text-label-15-semibold text-text-primary',
  error: 'mt-0.5',
  visibility: 'rounded-md bg-bg-subtle px-4 py-3.5 text-body-14-regular text-text-secondary',
  actions: 'flex items-center gap-2 border-t border-border-default pt-5',
  stat: 'min-w-0 flex-1 text-label-13-regular text-text-tertiary',
  action: 'w-30',
} as const;

export function RecordFormView({
  variant,
  clubName,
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
  closeHref,
  onRecordTypeChange,
  onTemplateInsert,
  onRecordTextChange,
  onRecordTextBlur,
  onSubmit,
}: RecordFormViewProps) {
  const meetingText = RECORD_FORM_TEXT.MEETING(meetingNo, bookTitle);
  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <p className={styles.club}>{RECORD_FORM_TEXT.CLUB(clubName)}</p>
        <h1 className={styles.title}>
          {variant === 'update' ? `${meetingText} · ${RECORD_FORM_TEXT.UPDATE_TITLE[recordType]}` : meetingText}
        </h1>
      </div>
      <RecordTypeField
        recordType={recordType}
        recordTypeList={recordTypeList}
        isInputDisabled={isInputDisabled}
        onRecordTypeChange={onRecordTypeChange}
        onTemplateInsert={onTemplateInsert}
      />
      {recordType === 'PRESENTATION' && <RecordQuestionFields {...questionFields} />}
      <RecordQuoteField key={recordType} isMobile={false} {...quoteField} />
      <div className={styles.field}>
        <label htmlFor={RECORD_FORM_ID.RECORD_TEXT} className={styles.label}>
          {RECORD_FORM_TEXT.RECORD_TEXT_LABEL[recordType]}
        </label>
        <div>
          <TextareaWithLength
            id={RECORD_FORM_ID.RECORD_TEXT}
            value={values.recordText}
            placeholder={RECORD_FORM_TEXT.RECORD_TEXT_PLACEHOLDER[recordType]}
            lengthText={lengthText}
            disabled={isInputDisabled}
            aria-invalid={isRecordTextInvalid}
            aria-describedby={recordTextErrorMessage === undefined ? undefined : RECORD_FORM_ID.RECORD_TEXT_MESSAGE}
            onChange={(event) => onRecordTextChange(event.target)}
            onBlur={onRecordTextBlur}
          />
          {recordTextErrorMessage !== undefined && (
            <FieldError id={RECORD_FORM_ID.RECORD_TEXT_MESSAGE} className={styles.error}>
              {recordTextErrorMessage}
            </FieldError>
          )}
        </div>
      </div>
      <p className={styles.visibility}>{RECORD_FORM_TEXT.VISIBILITY}</p>
      <div className={styles.actions}>
        <p className={styles.stat}>{statText}</p>
        {isSubmitting ? (
          <Button type="button" variant="secondary" size="lg" className={styles.action} disabled>
            {RECORD_FORM_TEXT.CANCEL}
          </Button>
        ) : (
          <Button asChild variant="secondary" size="lg" className={styles.action}>
            {/* Link 가 아니라 문서 이동(a href)이라야 쓴 내용이 있을 때 브라우저 이탈 경고(beforeunload)가 뜬다 */}
            <a href={closeHref}>{RECORD_FORM_TEXT.CANCEL}</a>
          </Button>
        )}
        <Button
          type="button"
          size="lg"
          className={styles.action}
          disabled={!isSubmittable}
          isPending={isSubmitting}
          onClick={onSubmit}
        >
          {RECORD_FORM_TEXT.SUBMIT[variant]}
        </Button>
      </div>
    </div>
  );
}
