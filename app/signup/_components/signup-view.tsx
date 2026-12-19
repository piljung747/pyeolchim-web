import type { FormEvent } from 'react';

import { AppHeader } from '@/components/common/app-header/app-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

import { SIGNUP_TEXT } from '../constants';
import type { SignupAgreementKey, SignupViewProps } from '../types';
import { SignupStepIndicator } from './signup-step-indicator';

const ID = {
  EMAIL: 'signup-email',
  EMAIL_MESSAGE: 'signup-email-message',
  VERIFICATION_CODE: 'signup-verification-code',
  VERIFICATION_CODE_MESSAGE: 'signup-verification-code-message',
  VERIFY_FIRST: 'signup-verify-first',
  PASSWORD: 'signup-password',
  PASSWORD_MESSAGE: 'signup-password-message',
  NICKNAME: 'signup-nickname',
  NICKNAME_MESSAGE: 'signup-nickname-message',
  ALL_AGREED: 'signup-all-agreed',
  SUBMIT_REASON: 'signup-submit-reason',
} as const;

const AGREEMENT_ROWS: ReadonlyArray<{ key: SignupAgreementKey; label: string }> = [
  { key: 'ageOver14Agreed', label: SIGNUP_TEXT.AGE_OVER_14_AGREED_LABEL },
  { key: 'termsAgreed', label: SIGNUP_TEXT.TERMS_AGREED_LABEL },
  { key: 'privacyAgreed', label: SIGNUP_TEXT.PRIVACY_AGREED_LABEL },
  { key: 'emailNotificationAgreed', label: SIGNUP_TEXT.EMAIL_NOTIFICATION_AGREED_LABEL },
];

const styles = {
  root: 'flex min-h-dvh flex-col bg-muted',
  main: 'flex flex-1 flex-col items-center px-4 py-6 sm:px-0',
  card: 'flex w-full max-w-[480px] flex-col gap-4 rounded-2xl bg-card p-6 sm:p-10',
  title: 'text-[26px] leading-[1.5] font-bold text-foreground',
  inlineRow: 'flex items-end gap-2',
  inlineButton: 'h-11',
  agreements: 'flex flex-col gap-2.5 rounded-lg border border-border p-4',
  agreementRow: 'gap-2',
  agreementLabel:
    'text-[15px] leading-[1.4] font-normal text-foreground peer-disabled:text-subtle-foreground peer-disabled:opacity-100',
  submitGroup: 'flex flex-col gap-1.5',
};

function describedBy(...ids: Array<string | false>): string | undefined {
  const value = ids.filter(Boolean).join(' ');
  return value === '' ? undefined : value;
}

export function SignupView({
  email,
  verificationCode,
  password,
  nickname,
  agreements,
  fieldErrors,
  currentStep,
  isVerified,
  isVerificationCodeIssued,
  isIssueDisabled,
  isResendWaiting,
  isConfirmDisabled,
  remainingTime,
  submitDisabledReason,
  isSubmitting,
  onEmailChange,
  onVerificationCodeChange,
  onPasswordChange,
  onNicknameChange,
  onAgreementChange,
  onAllAgreementsChange,
  onIssueVerificationCode,
  onConfirmVerificationCode,
  onSubmit,
}: SignupViewProps) {
  const isAllAgreed = AGREEMENT_ROWS.every(({ key }) => agreements[key]);
  const verificationCodeMessage = isVerified ? SIGNUP_TEXT.VERIFIED : remainingTime && SIGNUP_TEXT.REMAINING(remainingTime);
  // 인증 전의 이유는 인증번호 묶음 아래 한 줄을 가리켜 같은 문구를 두 번 보이지 않는다
  const submitDescriptionId = !isVerified
    ? ID.VERIFY_FIRST
    : submitDisabledReason === null
      ? undefined
      : ID.SUBMIT_REASON;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <div className={styles.root}>
      <AppHeader />
      <main className={styles.main}>
        <form className={styles.card} noValidate onSubmit={handleSubmit}>
          <h1 className={styles.title}>{SIGNUP_TEXT.TITLE}</h1>
          <SignupStepIndicator currentStep={currentStep} />

          <Field>
            <FieldLabel htmlFor={ID.EMAIL}>{SIGNUP_TEXT.EMAIL_LABEL}</FieldLabel>
            <div className={styles.inlineRow}>
              <Input
                id={ID.EMAIL}
                type="email"
                autoComplete="email"
                value={email}
                disabled={isVerified}
                aria-invalid={fieldErrors.email !== undefined}
                aria-describedby={describedBy(fieldErrors.email !== undefined && ID.EMAIL_MESSAGE)}
                onChange={(event) => onEmailChange(event.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                className={styles.inlineButton}
                disabled={isIssueDisabled}
                onClick={onIssueVerificationCode}
              >
                {isVerificationCodeIssued
                  ? SIGNUP_TEXT.RESEND_VERIFICATION_CODE
                  : SIGNUP_TEXT.ISSUE_VERIFICATION_CODE}
              </Button>
            </div>
            {fieldErrors.email !== undefined && <FieldError id={ID.EMAIL_MESSAGE}>{fieldErrors.email}</FieldError>}
            {isResendWaiting && <FieldDescription>{SIGNUP_TEXT.RESEND_WAIT}</FieldDescription>}
          </Field>

          <Field>
            <FieldLabel htmlFor={ID.VERIFICATION_CODE}>{SIGNUP_TEXT.VERIFICATION_CODE_LABEL}</FieldLabel>
            <div className={styles.inlineRow}>
              <Input
                id={ID.VERIFICATION_CODE}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={verificationCode}
                disabled={isVerified}
                aria-invalid={fieldErrors.verificationCode !== undefined}
                aria-describedby={describedBy(
                  (fieldErrors.verificationCode !== undefined || Boolean(verificationCodeMessage)) &&
                    ID.VERIFICATION_CODE_MESSAGE
                )}
                onChange={(event) => onVerificationCodeChange(event.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                className={styles.inlineButton}
                disabled={isConfirmDisabled}
                onClick={onConfirmVerificationCode}
              >
                {SIGNUP_TEXT.CONFIRM_VERIFICATION_CODE}
              </Button>
            </div>
            {fieldErrors.verificationCode !== undefined ? (
              <FieldError id={ID.VERIFICATION_CODE_MESSAGE}>{fieldErrors.verificationCode}</FieldError>
            ) : (
              verificationCodeMessage && (
                <FieldDescription id={ID.VERIFICATION_CODE_MESSAGE}>{verificationCodeMessage}</FieldDescription>
              )
            )}
            {!isVerified && <FieldDescription id={ID.VERIFY_FIRST}>{SIGNUP_TEXT.VERIFY_FIRST}</FieldDescription>}
          </Field>

          <Field>
            <FieldLabel htmlFor={ID.PASSWORD}>{SIGNUP_TEXT.PASSWORD_LABEL}</FieldLabel>
            <Input
              id={ID.PASSWORD}
              type="password"
              autoComplete="new-password"
              placeholder={SIGNUP_TEXT.PASSWORD_PLACEHOLDER}
              value={password}
              disabled={!isVerified}
              aria-invalid={fieldErrors.password !== undefined}
              aria-describedby={describedBy(ID.PASSWORD_MESSAGE, !isVerified && ID.VERIFY_FIRST)}
              onChange={(event) => onPasswordChange(event.target.value)}
            />
            {fieldErrors.password !== undefined ? (
              <FieldError id={ID.PASSWORD_MESSAGE}>{fieldErrors.password}</FieldError>
            ) : (
              <FieldDescription id={ID.PASSWORD_MESSAGE}>{SIGNUP_TEXT.PASSWORD_HELP}</FieldDescription>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor={ID.NICKNAME}>{SIGNUP_TEXT.NICKNAME_LABEL}</FieldLabel>
            <Input
              id={ID.NICKNAME}
              autoComplete="nickname"
              placeholder={SIGNUP_TEXT.NICKNAME_PLACEHOLDER}
              value={nickname}
              disabled={!isVerified}
              aria-invalid={fieldErrors.nickname !== undefined}
              aria-describedby={describedBy(ID.NICKNAME_MESSAGE, !isVerified && ID.VERIFY_FIRST)}
              onChange={(event) => onNicknameChange(event.target.value)}
            />
            {fieldErrors.nickname !== undefined ? (
              <FieldError id={ID.NICKNAME_MESSAGE}>{fieldErrors.nickname}</FieldError>
            ) : (
              <FieldDescription id={ID.NICKNAME_MESSAGE}>{SIGNUP_TEXT.NICKNAME_HELP}</FieldDescription>
            )}
          </Field>

          <div className={styles.agreements}>
            <Field orientation="horizontal" className={styles.agreementRow}>
              <Checkbox
                id={ID.ALL_AGREED}
                checked={isAllAgreed}
                disabled={!isVerified}
                onCheckedChange={(checked) => onAllAgreementsChange(checked === true)}
              />
              <FieldLabel htmlFor={ID.ALL_AGREED} className={styles.agreementLabel}>
                {SIGNUP_TEXT.ALL_AGREED_LABEL}
              </FieldLabel>
            </Field>
            <Separator />
            {AGREEMENT_ROWS.map(({ key, label }) => (
              <Field key={key} orientation="horizontal" className={styles.agreementRow}>
                <Checkbox
                  id={`signup-${key}`}
                  checked={agreements[key]}
                  disabled={!isVerified}
                  onCheckedChange={(checked) => onAgreementChange(key, checked === true)}
                />
                <FieldLabel htmlFor={`signup-${key}`} className={styles.agreementLabel}>
                  {label}
                </FieldLabel>
              </Field>
            ))}
          </div>

          <div className={styles.submitGroup}>
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={!isVerified || submitDisabledReason !== null || isSubmitting}
              aria-describedby={submitDescriptionId}
            >
              {SIGNUP_TEXT.SUBMIT}
            </Button>
            {submitDisabledReason !== null && (
              <FieldDescription id={ID.SUBMIT_REASON}>{submitDisabledReason}</FieldDescription>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
