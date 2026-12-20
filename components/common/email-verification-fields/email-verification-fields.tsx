import { FieldMessage, toFieldMessage, type FieldMessageValue } from '@/components/common/field-message/field-message';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const EMAIL_VERIFICATION_FIELDS_TEXT = {
  ISSUE_VERIFICATION_CODE: '인증번호 받기',
  RESEND_VERIFICATION_CODE: '다시 받기',
  VERIFICATION_CODE_LABEL: '인증번호 6자리',
  CONFIRM_VERIFICATION_CODE: '확인',
  EXPIRES_IN_SUFFIX: ' 남음',
  EMAIL_VERIFIED: '인증을 마쳤어요',
  VERIFY_FIRST: '인증번호를 먼저 확인해 주세요',
} as const;

export interface EmailVerificationFieldsProps {
  idPrefix: string;
  emailLabel: string;
  emailPlaceholder: string;
  verificationCodePlaceholder?: string;
  email: string;
  verificationCodeIssuedMessage?: string | null;
  emailMessage: FieldMessageValue | null;
  isEmailDisabled: boolean;
  hasIssued: boolean;
  isIssueDisabled: boolean;
  isIssuing: boolean;
  verificationCode: string;
  verificationCodeErrorMessage: string | null;
  expiresInSeconds: number | null;
  isVerified: boolean;
  isVerificationCodeDisabled: boolean;
  isConfirmDisabled: boolean;
  isConfirming: boolean;
  onEmailChange: (value: string) => void;
  onEmailBlur: () => void;
  onIssueVerificationCode: () => void;
  onVerificationCodeChange: (value: string) => void;
  onConfirmVerificationCode: () => void;
}

const styles = {
  inputRow: 'flex gap-2',
  verificationCodeIssuedMessage: 'mt-0',
};

const formatMinutesSeconds = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

export function EmailVerificationFields({
  idPrefix,
  emailLabel,
  emailPlaceholder,
  verificationCodePlaceholder,
  email,
  verificationCodeIssuedMessage = null,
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
  onEmailChange,
  onEmailBlur,
  onIssueVerificationCode,
  onVerificationCodeChange,
  onConfirmVerificationCode,
}: EmailVerificationFieldsProps) {
  const emailId = `${idPrefix}-email`;
  const verificationCodeIssuedMessageId = `${idPrefix}-verification-code-issued-message`;
  const emailMessageId = `${idPrefix}-email-message`;
  const verificationCodeId = `${idPrefix}-verification-code`;
  const verificationCodeMessageId = `${idPrefix}-verification-code-message`;
  const verifyFirstId = `${idPrefix}-verify-first`;

  const verificationCodeMessage = isVerified
    ? toFieldMessage(EMAIL_VERIFICATION_FIELDS_TEXT.EMAIL_VERIFIED, 'brand')
    : (toFieldMessage(verificationCodeErrorMessage, 'danger') ??
      toFieldMessage(
        expiresInSeconds === null
          ? null
          : `${formatMinutesSeconds(expiresInSeconds)}${EMAIL_VERIFICATION_FIELDS_TEXT.EXPIRES_IN_SUFFIX}`,
        'help'
      ));

  return (
    <>
      <Field>
        <FieldLabel htmlFor={emailId}>{emailLabel}</FieldLabel>
        <div className={styles.inputRow}>
          <Input
            id={emailId}
            type="email"
            autoComplete="email"
            placeholder={emailPlaceholder}
            value={email}
            disabled={isEmailDisabled}
            aria-invalid={emailMessage?.variant === 'danger'}
            aria-describedby={describedBy(
              verificationCodeIssuedMessage !== null && verificationCodeIssuedMessageId,
              emailMessage !== null && emailMessageId
            )}
            onChange={(event) => onEmailChange(event.target.value)}
            onBlur={onEmailBlur}
          />
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={isIssueDisabled}
            isPending={isIssuing}
            onClick={onIssueVerificationCode}
          >
            {hasIssued
              ? EMAIL_VERIFICATION_FIELDS_TEXT.RESEND_VERIFICATION_CODE
              : EMAIL_VERIFICATION_FIELDS_TEXT.ISSUE_VERIFICATION_CODE}
          </Button>
        </div>
        {verificationCodeIssuedMessage && (
          <FieldDescription id={verificationCodeIssuedMessageId} className={styles.verificationCodeIssuedMessage}>
            {verificationCodeIssuedMessage}
          </FieldDescription>
        )}
        {emailMessage && <FieldMessage id={emailMessageId} message={emailMessage} />}
      </Field>
      <Field>
        <FieldLabel htmlFor={verificationCodeId}>{EMAIL_VERIFICATION_FIELDS_TEXT.VERIFICATION_CODE_LABEL}</FieldLabel>
        <div className={styles.inputRow}>
          <Input
            id={verificationCodeId}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={verificationCodePlaceholder}
            value={verificationCode}
            disabled={isVerificationCodeDisabled}
            aria-invalid={verificationCodeMessage?.variant === 'danger'}
            aria-describedby={describedBy(
              verificationCodeMessage !== null && verificationCodeMessageId,
              !isVerified && verifyFirstId
            )}
            onChange={(event) => onVerificationCodeChange(event.target.value)}
          />
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={isConfirmDisabled}
            isPending={isConfirming}
            onClick={onConfirmVerificationCode}
          >
            {EMAIL_VERIFICATION_FIELDS_TEXT.CONFIRM_VERIFICATION_CODE}
          </Button>
        </div>
        {verificationCodeMessage && <FieldMessage id={verificationCodeMessageId} message={verificationCodeMessage} />}
        {!isVerified && (
          <FieldMessage
            id={verifyFirstId}
            message={{ text: EMAIL_VERIFICATION_FIELDS_TEXT.VERIFY_FIRST, variant: 'help' }}
          />
        )}
      </Field>
    </>
  );
}
