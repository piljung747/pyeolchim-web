import type { FormEvent } from 'react';

import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { EmailVerificationFields } from '@/components/common/email-verification-fields/email-verification-fields';
import { FieldMessage } from '@/components/common/field-message/field-message';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { PASSWORD_RESET_TEXT } from '../constants';
import type { PasswordResetViewProps } from '../types';

const ID_PREFIX = 'password-reset';
const PASSWORD_ID = 'password-reset-password';
const PASSWORD_MESSAGE_ID = 'password-reset-password-message';
const PASSWORD_CONFIRM_ID = 'password-reset-password-confirm';
const PASSWORD_CONFIRM_MESSAGE_ID = 'password-reset-password-confirm-message';

const styles = {
  form: 'flex flex-col gap-6',
  title: 'text-heading-24-bold text-text-primary',
  inputGroup: 'flex flex-col gap-5',
  submit: 'w-full',
};

export function PasswordResetView({
  password,
  passwordMessage,
  passwordConfirm,
  passwordConfirmMessage,
  isPasswordDisabled,
  isSubmittable,
  isSubmitting,
  onPasswordChange,
  onPasswordBlur,
  onPasswordConfirmChange,
  onPasswordConfirmBlur,
  onSubmit,
  ...emailVerificationFieldsProps
}: PasswordResetViewProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <CenteredCardLayout>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <h1 className={styles.title}>{PASSWORD_RESET_TEXT.TITLE}</h1>
        <div className={styles.inputGroup}>
          <EmailVerificationFields
            idPrefix={ID_PREFIX}
            emailLabel={PASSWORD_RESET_TEXT.EMAIL_LABEL}
            emailPlaceholder={PASSWORD_RESET_TEXT.EMAIL_PLACEHOLDER}
            verificationCodePlaceholder={PASSWORD_RESET_TEXT.VERIFICATION_CODE_PLACEHOLDER}
            {...emailVerificationFieldsProps}
          />
          <Field>
            <FieldLabel htmlFor={PASSWORD_ID}>{PASSWORD_RESET_TEXT.PASSWORD_LABEL}</FieldLabel>
            <Input
              id={PASSWORD_ID}
              type="password"
              autoComplete="new-password"
              placeholder={
                emailVerificationFieldsProps.isVerified
                  ? PASSWORD_RESET_TEXT.PASSWORD_PLACEHOLDER
                  : PASSWORD_RESET_TEXT.PASSWORD_PLACEHOLDER_BEFORE_VERIFIED
              }
              value={password}
              disabled={isPasswordDisabled}
              aria-invalid={passwordMessage?.variant === 'danger'}
              aria-describedby={passwordMessage === null ? undefined : PASSWORD_MESSAGE_ID}
              onChange={(event) => onPasswordChange(event.target.value)}
              onBlur={onPasswordBlur}
            />
            {passwordMessage && <FieldMessage id={PASSWORD_MESSAGE_ID} message={passwordMessage} />}
          </Field>
          <Field>
            <FieldLabel htmlFor={PASSWORD_CONFIRM_ID}>{PASSWORD_RESET_TEXT.PASSWORD_CONFIRM_LABEL}</FieldLabel>
            <Input
              id={PASSWORD_CONFIRM_ID}
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              disabled={isPasswordDisabled}
              aria-invalid={passwordConfirmMessage?.variant === 'danger'}
              aria-describedby={passwordConfirmMessage === null ? undefined : PASSWORD_CONFIRM_MESSAGE_ID}
              onChange={(event) => onPasswordConfirmChange(event.target.value)}
              onBlur={onPasswordConfirmBlur}
            />
            {passwordConfirmMessage && (
              <FieldMessage id={PASSWORD_CONFIRM_MESSAGE_ID} message={passwordConfirmMessage} />
            )}
          </Field>
        </div>
        <Button type="submit" size="lg" className={styles.submit} disabled={!isSubmittable} isPending={isSubmitting}>
          {PASSWORD_RESET_TEXT.SUBMIT}
        </Button>
      </form>
    </CenteredCardLayout>
  );
}
