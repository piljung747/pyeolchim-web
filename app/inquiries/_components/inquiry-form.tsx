import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TextareaWithLength } from '@/components/ui/textarea';
import { useMaxLength } from '@/hooks/use-max-length';
import {
  INQUIRY_TEXT_ERROR_MESSAGE,
  INQUIRY_TEXT_MAX_LENGTH,
  INQUIRY_TYPE_OPTION_LIST,
  inquirySchema,
  type InquiryFieldErrorKey,
} from '@/services/inquiry';

import { INQUIRY_FORM_TEXT, INQUIRIES_ID } from '../constants';
import type { InquiryFormProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4 rounded-lg bg-bg-subtle p-6 max-md:rounded-none max-md:border-b-3 max-md:border-bg-table-header max-md:bg-transparent max-md:px-5 max-md:pt-3 max-md:pb-7',
  title: 'text-body-17-bold text-text-primary',
  fieldRow: 'grid grid-cols-2 items-start gap-4 max-md:grid-cols-1',
  textLabel: 'text-label-15-semibold',
  // 공통 FieldError 는 칸의 2 아래인데 이 화면의 시안은 6 아래다
  errorMessage: '-mt-0.5',
  buttons: 'flex justify-end gap-2 max-md:grid max-md:grid-cols-2',
  button: 'max-md:h-12 max-md:px-5 max-md:text-label-16-semibold',
} as const;

export function InquiryForm({
  values,
  fieldErrorMessages,
  isReplyEmailPending,
  isInputDisabled,
  isSubmitting,
  onValuesChange,
  onSubmit,
  onCancel,
}: InquiryFormProps) {
  const { inquiryType, inquiryText, replyEmail } = values;
  const { isMaxLengthExceeded, limitLength } = useMaxLength(INQUIRY_TEXT_MAX_LENGTH);
  const [isInquiryTextTouched, setIsInquiryTextTouched] = useState(false);
  const [isReplyEmailChanged, setIsReplyEmailChanged] = useState(false);
  const [isReplyEmailTouched, setIsReplyEmailTouched] = useState(false);

  const parsed = inquirySchema.safeParse(values);
  const getErrorMessage = (key: InquiryFieldErrorKey, isTouched: boolean): string | undefined =>
    fieldErrorMessages[key] ??
    (isTouched ? parsed.error?.issues.find(({ path }) => path[0] === key)?.message : undefined);

  const inquiryTypeErrorMessage = getErrorMessage('inquiryType', false);
  // 가입 이메일이 규칙에 맞지 않으면 고치기 전에도 [보내기] 가 비활성인 까닭을 보인다
  const isReplyEmailPrefilled = !isReplyEmailChanged && replyEmail !== '';
  const replyEmailErrorMessage = getErrorMessage('replyEmail', isReplyEmailTouched || isReplyEmailPrefilled);
  const inquiryTextErrorMessage = getErrorMessage('inquiryText', isInquiryTextTouched);
  const inquiryTextMessage =
    inquiryTextErrorMessage ?? (isMaxLengthExceeded ? INQUIRY_TEXT_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED : undefined);

  return (
    <section id={INQUIRIES_ID.FORM} aria-labelledby={INQUIRIES_ID.FORM_TITLE} className={styles.root}>
      <h2 id={INQUIRIES_ID.FORM_TITLE} className={styles.title}>
        {INQUIRY_FORM_TEXT.TITLE}
      </h2>
      <div className={styles.fieldRow}>
        <Field>
          <FieldLabel htmlFor={INQUIRIES_ID.FORM_TYPE}>{INQUIRY_FORM_TEXT.TYPE_LABEL}</FieldLabel>
          <Select
            value={inquiryType ?? ''}
            disabled={isInputDisabled}
            onValueChange={(value) => {
              const option = INQUIRY_TYPE_OPTION_LIST.find((typeOption) => typeOption.value === value);
              if (option !== undefined) onValuesChange({ inquiryType: option.value });
            }}
          >
            <SelectTrigger
              id={INQUIRIES_ID.FORM_TYPE}
              autoFocus
              aria-invalid={inquiryTypeErrorMessage !== undefined}
              aria-describedby={inquiryTypeErrorMessage === undefined ? undefined : INQUIRIES_ID.FORM_TYPE_MESSAGE}
            >
              <SelectValue placeholder={INQUIRY_FORM_TEXT.TYPE_PLACEHOLDER} />
            </SelectTrigger>
            <SelectContent>
              {INQUIRY_TYPE_OPTION_LIST.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {inquiryTypeErrorMessage !== undefined && (
            <FieldError id={INQUIRIES_ID.FORM_TYPE_MESSAGE} className={styles.errorMessage}>
              {inquiryTypeErrorMessage}
            </FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor={INQUIRIES_ID.FORM_REPLY_EMAIL}>{INQUIRY_FORM_TEXT.REPLY_EMAIL_LABEL}</FieldLabel>
          <Input
            id={INQUIRIES_ID.FORM_REPLY_EMAIL}
            type="email"
            autoComplete="email"
            value={replyEmail}
            disabled={isInputDisabled || isReplyEmailPending}
            aria-invalid={replyEmailErrorMessage !== undefined}
            aria-describedby={replyEmailErrorMessage === undefined ? undefined : INQUIRIES_ID.FORM_REPLY_EMAIL_MESSAGE}
            onChange={(event) => {
              setIsReplyEmailChanged(true);
              if (replyEmailErrorMessage !== undefined) setIsReplyEmailTouched(true);
              onValuesChange({ replyEmail: event.target.value });
            }}
            onBlur={() => setIsReplyEmailTouched(isReplyEmailChanged)}
          />
          {replyEmailErrorMessage !== undefined && (
            <FieldError id={INQUIRIES_ID.FORM_REPLY_EMAIL_MESSAGE} className={styles.errorMessage}>
              {replyEmailErrorMessage}
            </FieldError>
          )}
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={INQUIRIES_ID.FORM_TEXT} className={styles.textLabel}>
          {INQUIRY_FORM_TEXT.TEXT_LABEL}
        </FieldLabel>
        <TextareaWithLength
          id={INQUIRIES_ID.FORM_TEXT}
          placeholder={INQUIRY_FORM_TEXT.TEXT_PLACEHOLDER}
          lengthText={INQUIRY_FORM_TEXT.TEXT_LENGTH(inquiryText.length, INQUIRY_TEXT_MAX_LENGTH)}
          value={inquiryText}
          disabled={isInputDisabled}
          aria-invalid={inquiryTextErrorMessage !== undefined}
          aria-describedby={inquiryTextMessage === undefined ? undefined : INQUIRIES_ID.FORM_TEXT_MESSAGE}
          onChange={(event) => {
            setIsInquiryTextTouched(true);
            onValuesChange({ inquiryText: limitLength(event.target) });
          }}
        />
        {inquiryTextMessage !== undefined && (
          <FieldError id={INQUIRIES_ID.FORM_TEXT_MESSAGE} className={styles.errorMessage}>
            {inquiryTextMessage}
          </FieldError>
        )}
      </Field>
      <div className={styles.buttons}>
        <Button
          type="button"
          variant="secondary"
          className={styles.button}
          disabled={isInputDisabled}
          onClick={onCancel}
        >
          {INQUIRY_FORM_TEXT.CANCEL}
        </Button>
        <Button
          id={INQUIRIES_ID.FORM_SUBMIT}
          type="button"
          className={styles.button}
          disabled={!parsed.success || isInputDisabled}
          isPending={isSubmitting}
          onClick={() => {
            if (parsed.success) onSubmit(parsed.data);
          }}
        >
          {INQUIRY_FORM_TEXT.SUBMIT}
        </Button>
      </div>
    </section>
  );
}
