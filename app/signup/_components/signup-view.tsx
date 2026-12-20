import type { FormEvent } from 'react';

import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { EmailVerificationFields } from '@/components/common/email-verification-fields/email-verification-fields';
import { FieldMessage } from '@/components/common/field-message/field-message';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { SIGNUP_TEXT } from '../constants';
import type { SignupViewProps } from '../types';
import { SignupAgreementList } from './signup-agreement-list';
import { SignupStepIndicator } from './signup-step-indicator';

const ID_PREFIX = 'signup';
const PASSWORD_ID = 'signup-password';
const PASSWORD_MESSAGE_ID = 'signup-password-message';
const NICKNAME_ID = 'signup-nickname';
const NICKNAME_MESSAGE_ID = 'signup-nickname-message';
const SUBMIT_REASON_ID = 'signup-submit-reason';

const styles = {
  form: 'flex flex-col gap-6',
  titleGroup: 'flex flex-col gap-3',
  title: 'text-heading-24-bold text-text-primary',
  inputGroup: 'flex flex-col gap-5',
  submitGroup: 'flex flex-col gap-2',
  submit: 'w-full',
  submitReason: 'text-center text-label-13-regular text-text-tertiary',
};

const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

export function SignupView({
  currentStep,
  email,
  emailMessage,
  isEmailDisabled,
  hasIssued,
  isIssueDisabled,
  isIssuing,
  verificationCode,
  verificationCodeErrorMessage,
  expiresInSeconds,
  isVerified,
  isVerificationCodeDisabled,
  isConfirmDisabled,
  isConfirming,
  password,
  passwordMessage,
  nickname,
  nicknameMessage,
  isProfileDisabled,
  agreements,
  isAllAgreed,
  isSubmittable,
  isSubmitting,
  submitReason,
  onEmailChange,
  onEmailBlur,
  onIssueVerificationCode,
  onVerificationCodeChange,
  onConfirmVerificationCode,
  onPasswordChange,
  onPasswordBlur,
  onNicknameChange,
  onNicknameBlur,
  onAgreementChange,
  onAllAgreementsChange,
  onSubmit,
}: SignupViewProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <CenteredCardLayout>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>{SIGNUP_TEXT.TITLE}</h1>
          <SignupStepIndicator variant="email" currentStep={currentStep} />
        </div>
        <div className={styles.inputGroup}>
          <EmailVerificationFields
            idPrefix={ID_PREFIX}
            emailLabel={SIGNUP_TEXT.EMAIL_LABEL}
            emailPlaceholder={SIGNUP_TEXT.EMAIL_PLACEHOLDER}
            email={email}
            emailMessage={emailMessage}
            isEmailDisabled={isEmailDisabled}
            hasIssued={hasIssued}
            isIssueDisabled={isIssueDisabled}
            isIssuing={isIssuing}
            verificationCode={verificationCode}
            verificationCodeErrorMessage={verificationCodeErrorMessage}
            expiresInSeconds={expiresInSeconds}
            isVerified={isVerified}
            isVerificationCodeDisabled={isVerificationCodeDisabled}
            isConfirmDisabled={isConfirmDisabled}
            isConfirming={isConfirming}
            onEmailChange={onEmailChange}
            onEmailBlur={onEmailBlur}
            onIssueVerificationCode={onIssueVerificationCode}
            onVerificationCodeChange={onVerificationCodeChange}
            onConfirmVerificationCode={onConfirmVerificationCode}
          />
          <Field>
            <FieldLabel htmlFor={PASSWORD_ID}>{SIGNUP_TEXT.PASSWORD_LABEL}</FieldLabel>
            <Input
              id={PASSWORD_ID}
              type="password"
              autoComplete="new-password"
              placeholder={SIGNUP_TEXT.PASSWORD_PLACEHOLDER}
              value={password}
              disabled={isProfileDisabled}
              aria-invalid={passwordMessage.variant === 'danger'}
              aria-describedby={PASSWORD_MESSAGE_ID}
              onChange={(event) => onPasswordChange(event.target.value)}
              onBlur={onPasswordBlur}
            />
            <FieldMessage id={PASSWORD_MESSAGE_ID} message={passwordMessage} />
          </Field>
          <Field>
            <FieldLabel htmlFor={NICKNAME_ID}>{SIGNUP_TEXT.NICKNAME_LABEL}</FieldLabel>
            <Input
              id={NICKNAME_ID}
              autoComplete="nickname"
              placeholder={SIGNUP_TEXT.NICKNAME_PLACEHOLDER}
              value={nickname}
              disabled={isProfileDisabled}
              aria-invalid={nicknameMessage.variant === 'danger'}
              aria-describedby={NICKNAME_MESSAGE_ID}
              onChange={(event) => onNicknameChange(event.target.value)}
              onBlur={onNicknameBlur}
            />
            <FieldMessage id={NICKNAME_MESSAGE_ID} message={nicknameMessage} />
          </Field>
        </div>
        <SignupAgreementList
          agreements={agreements}
          isAllAgreed={isAllAgreed}
          disabled={isProfileDisabled}
          onAgreementChange={onAgreementChange}
          onAllAgreementsChange={onAllAgreementsChange}
        />
        <div className={styles.submitGroup}>
          <Button
            type="submit"
            size="lg"
            className={styles.submit}
            disabled={!isSubmittable}
            isPending={isSubmitting}
            aria-describedby={describedBy(submitReason !== null && SUBMIT_REASON_ID)}
          >
            {SIGNUP_TEXT.SUBMIT}
          </Button>
          {submitReason !== null && (
            <p id={SUBMIT_REASON_ID} className={styles.submitReason}>
              {submitReason}
            </p>
          )}
        </div>
      </form>
    </CenteredCardLayout>
  );
}
