import { useState, type ChangeEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TextareaWithLength } from '@/components/ui/textarea';
import { useMaxLength } from '@/hooks/use-max-length';
import {
  ANNOUNCEMENT_FIELD_ERROR_MESSAGE,
  ANNOUNCEMENT_TEXT_MAX_LENGTH,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
  announcementSchema,
} from '@/services/club';
import { isBlankText } from '@/shared/lib/blank-text';

import { ANNOUNCEMENT_FORM_TEXT, ANNOUNCEMENT_ID } from '../constants';
import type { AnnouncementFormProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4 rounded-lg bg-bg-subtle p-6 max-md:p-4',
  field: 'flex flex-col gap-2',
  titleLabel: 'self-start text-label-14-semibold text-text-primary',
  textLabel: 'self-start text-label-15-semibold text-text-primary',
  error: 'mt-0.5',
  actions: 'flex items-center gap-2 max-md:flex-col max-md:items-stretch max-md:gap-3',
  pinned: 'flex min-w-0 flex-1 items-center',
  pinnedCheckbox: 'relative before:absolute before:-inset-3 disabled:opacity-45',
  pinnedLabel: 'relative shrink-0 pl-2 text-label-15-medium before:absolute before:inset-x-0 before:-inset-y-3',
  pinnedGuide: 'min-w-0 flex-1 pl-2 text-label-13-regular break-keep text-text-tertiary',
  buttons: 'flex shrink-0 justify-end gap-2',
} as const;

const useTextField = (value: string, maxLength: number, onChange: (value: string) => void) => {
  const { isMaxLengthExceeded, limitLength } = useMaxLength(maxLength);
  const [hasBlankError, setHasBlankError] = useState(false);
  const errorMessage = isMaxLengthExceeded
    ? ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(maxLength)
    : hasBlankError
      ? ANNOUNCEMENT_FIELD_ERROR_MESSAGE.BLANK
      : undefined;

  return {
    errorMessage,
    fieldProps: {
      value,
      'aria-invalid': hasBlankError,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setHasBlankError(false);
        onChange(limitLength(event.target));
      },
      onBlur: () => setHasBlankError(value !== '' && isBlankText(value)),
    },
  };
};

export function AnnouncementForm({
  variant,
  values,
  isPinnedGuideVisible,
  isInputDisabled,
  isSubmitting,
  onValuesChange,
  onSubmit,
  onCancel,
}: AnnouncementFormProps) {
  const { announcementTitle, announcementText, pinned } = values;
  const titleField = useTextField(announcementTitle, ANNOUNCEMENT_TITLE_MAX_LENGTH, (value) =>
    onValuesChange({ announcementTitle: value })
  );
  const textField = useTextField(announcementText, ANNOUNCEMENT_TEXT_MAX_LENGTH, (value) =>
    onValuesChange({ announcementText: value })
  );
  const parsed = announcementSchema.safeParse(values);

  return (
    <div className={styles.root}>
      <div className={styles.field}>
        <label htmlFor={ANNOUNCEMENT_ID.FORM_TITLE} className={styles.titleLabel}>
          {ANNOUNCEMENT_FORM_TEXT.TITLE_LABEL}
        </label>
        <div>
          <Input
            {...titleField.fieldProps}
            id={ANNOUNCEMENT_ID.FORM_TITLE}
            type="text"
            autoComplete="off"
            autoFocus
            disabled={isInputDisabled}
            aria-describedby={titleField.errorMessage === undefined ? undefined : ANNOUNCEMENT_ID.FORM_TITLE_MESSAGE}
          />
          {titleField.errorMessage !== undefined && (
            <FieldError id={ANNOUNCEMENT_ID.FORM_TITLE_MESSAGE} className={styles.error}>
              {titleField.errorMessage}
            </FieldError>
          )}
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor={ANNOUNCEMENT_ID.FORM_TEXT} className={styles.textLabel}>
          {ANNOUNCEMENT_FORM_TEXT.TEXT_LABEL}
        </label>
        <div>
          <TextareaWithLength
            {...textField.fieldProps}
            id={ANNOUNCEMENT_ID.FORM_TEXT}
            lengthText={ANNOUNCEMENT_FORM_TEXT.TEXT_LENGTH(announcementText.length, ANNOUNCEMENT_TEXT_MAX_LENGTH)}
            disabled={isInputDisabled}
            aria-describedby={textField.errorMessage === undefined ? undefined : ANNOUNCEMENT_ID.FORM_TEXT_MESSAGE}
          />
          {textField.errorMessage !== undefined && (
            <FieldError id={ANNOUNCEMENT_ID.FORM_TEXT_MESSAGE} className={styles.error}>
              {textField.errorMessage}
            </FieldError>
          )}
        </div>
      </div>
      <div className={styles.actions}>
        <div className={styles.pinned}>
          <Checkbox
            id={ANNOUNCEMENT_ID.FORM_PINNED}
            className={styles.pinnedCheckbox}
            checked={pinned}
            disabled={isInputDisabled}
            aria-describedby={isPinnedGuideVisible ? ANNOUNCEMENT_ID.FORM_PINNED_GUIDE : undefined}
            onCheckedChange={(checked) => onValuesChange({ pinned: checked === true })}
          />
          <Label htmlFor={ANNOUNCEMENT_ID.FORM_PINNED} className={styles.pinnedLabel}>
            {ANNOUNCEMENT_FORM_TEXT.PINNED_LABEL}
          </Label>
          {isPinnedGuideVisible && (
            <p id={ANNOUNCEMENT_ID.FORM_PINNED_GUIDE} className={styles.pinnedGuide}>
              {ANNOUNCEMENT_FORM_TEXT.PINNED_GUIDE}
            </p>
          )}
        </div>
        <div className={styles.buttons}>
          <Button
            id={ANNOUNCEMENT_ID.FORM_CANCEL}
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            {ANNOUNCEMENT_FORM_TEXT.CANCEL}
          </Button>
          <Button
            id={ANNOUNCEMENT_ID.FORM_SUBMIT}
            type="button"
            disabled={!parsed.success}
            isPending={isSubmitting}
            onClick={() => {
              if (parsed.success) onSubmit(parsed.data);
            }}
          >
            {ANNOUNCEMENT_FORM_TEXT.SUBMIT[variant]}
          </Button>
        </div>
      </div>
    </div>
  );
}
