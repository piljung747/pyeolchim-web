import type { UseMutationResult } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { toFieldMessage, type FieldMessageValue } from '@/components/common/field-message/field-message';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  AUTH_ERROR_CODE,
  AUTH_ERROR_MESSAGE,
  AUTH_FIELD_ERROR_MESSAGE,
  emailSchema,
  getAuthFieldErrorMessages,
  getErrorCode,
  getResendAvailableInSeconds,
  verificationCodeSchema,
  type VerificationCodeConfirmRequest,
  type VerificationCodeIssueRequest,
  type VerificationCodeIssueResponse,
} from '@/services/auth';

const COUNTDOWN_INTERVAL_MS = 500;
const VERIFICATION_CODE_MAX_LENGTH = 6;

const VERIFICATION_CODE_ERROR_CODE_LIST: readonly string[] = [
  AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH,
  AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED,
  AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
];

const secondsUntil = (deadlineDtm: number, nowDtm: number) => Math.max(0, Math.ceil((deadlineDtm - nowDtm) / 1000));

interface UseEmailVerificationParams {
  issueMutation: UseMutationResult<VerificationCodeIssueResponse, Error, VerificationCodeIssueRequest>;
  confirmMutation: UseMutationResult<void, Error, VerificationCodeConfirmRequest>;
  isSubmitting: boolean;
  emailFieldError?: string;
  getIssueErrorMessage: (error: unknown) => string | null;
  onIssueSucceeded?: () => void;
}

export function useEmailVerification({
  issueMutation,
  confirmMutation,
  isSubmitting,
  emailFieldError,
  getIssueErrorMessage,
  onIssueSucceeded,
}: UseEmailVerificationParams) {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isEmailTouched, setIsEmailTouched] = useState(false);
  const [hasIssued, setHasIssued] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  // 5분·1분은 서버가 정한다. 응답을 받은 시각에 서버가 준 남은 초를 더해 마감 시각으로 둔다
  const [expireDtm, setExpireDtm] = useState<number | null>(null);
  const [resendAvailableDtm, setResendAvailableDtm] = useState<number | null>(null);
  const [nowDtm, setNowDtm] = useState(0);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [verificationCodeError, setVerificationCodeError] = useState<string | null>(null);

  const expiresInSeconds = expireDtm === null ? null : secondsUntil(expireDtm, nowDtm);
  const resendAvailableInSeconds = resendAvailableDtm === null ? 0 : secondsUntil(resendAvailableDtm, nowDtm);
  const isCountingDown = !isVerified && ((expiresInSeconds ?? 0) > 0 || resendAvailableInSeconds > 0);

  useEffect(() => {
    if (!isCountingDown) return;
    const timer = setInterval(() => setNowDtm(Date.now()), COUNTDOWN_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isCountingDown]);

  const isEmailValid = emailSchema.safeParse({ email }).success;
  const isVerificationCodeComplete = verificationCodeSchema.safeParse({ verificationCode }).success;
  const isPending = issueMutation.isPending || confirmMutation.isPending || isSubmitting;
  const isExpired = expiresInSeconds === 0;

  const emailMessage: FieldMessageValue | null =
    toFieldMessage(emailError ?? emailFieldError, 'danger') ??
    toFieldMessage(isEmailTouched && email.trim() !== '' && !isEmailValid ? AUTH_FIELD_ERROR_MESSAGE.email : null, 'danger') ??
    toFieldMessage(
      resendAvailableInSeconds > 0 ? AUTH_ERROR_MESSAGE[AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON] : null,
      'help'
    );

  const verificationCodeErrorMessage =
    verificationCodeError ?? (isExpired ? (AUTH_ERROR_MESSAGE[AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED] ?? null) : null);

  const showReqFailedToast = () => showToast({ message: COMMON_MESSAGE.REQ_FAILED });

  const resetVerification = () => {
    setIsVerified(false);
    setHasIssued(false);
    setExpireDtm(null);
    setVerificationCodeError(null);
  };

  const startResendWait = (seconds: number) => {
    const receivedDtm = Date.now();
    setNowDtm(receivedDtm);
    setHasIssued(true);
    setResendAvailableDtm(receivedDtm + seconds * 1000);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailError(null);
    resetVerification();
    setResendAvailableDtm(null);
  };

  const handleIssueVerificationCode = () => {
    if (isPending || isVerified || !isEmailValid || resendAvailableInSeconds > 0) return;
    setEmailError(null);
    setVerificationCodeError(null);
    issueMutation.mutate(
      { email },
      {
        onSuccess: (response) => {
          const receivedDtm = Date.now();
          setNowDtm(receivedDtm);
          setHasIssued(true);
          setExpireDtm(receivedDtm + response.expiresInSeconds * 1000);
          setResendAvailableDtm(receivedDtm + response.resendAvailableInSeconds * 1000);
          onIssueSucceeded?.();
        },
        onError: (error) => {
          // 앞선 발급 응답을 잃은 경우(새로고침·다른 탭)도 서버가 알려 준 남은 초로 [다시 받기] 를 막는다
          const resendWait = getResendAvailableInSeconds(error);
          if (resendWait !== null) return startResendWait(resendWait);
          const issueErrorMessage = getIssueErrorMessage(error);
          if (issueErrorMessage !== null) return setEmailError(issueErrorMessage);
          if (getErrorCode(error) === AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON) {
            return setEmailError(AUTH_ERROR_MESSAGE[AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON] ?? null);
          }
          const fieldMessages = getAuthFieldErrorMessages(error);
          if (fieldMessages.email) return setEmailError(fieldMessages.email);
          showReqFailedToast();
        },
      }
    );
  };

  // 붙여 넣은 '482 913' 처럼 숫자 사이의 다른 글자를 먼저 지운 뒤 자른다
  const handleVerificationCodeChange = (value: string) => {
    setVerificationCode(value.replace(/[^0-9]/g, '').slice(0, VERIFICATION_CODE_MAX_LENGTH));
    setVerificationCodeError(null);
  };

  const handleConfirmVerificationCode = () => {
    if (isPending || isVerified || !isVerificationCodeComplete || isExpired) return;
    setVerificationCodeError(null);
    confirmMutation.mutate(
      { email, verificationCode },
      {
        onSuccess: () => setIsVerified(true),
        onError: (error) => {
          const code = getErrorCode(error);
          if (code !== null && VERIFICATION_CODE_ERROR_CODE_LIST.includes(code)) {
            return setVerificationCodeError(AUTH_ERROR_MESSAGE[code] ?? null);
          }
          const fieldMessages = getAuthFieldErrorMessages(error);
          if (fieldMessages.email) return setEmailError(fieldMessages.email);
          showReqFailedToast();
        },
      }
    );
  };

  return {
    email,
    verificationCode,
    hasIssued,
    isVerified,
    expiresInSeconds,
    resendAvailableInSeconds,
    isEmailValid,
    isVerificationCodeComplete,
    isExpired,
    isPending,
    emailMessage,
    verificationCodeErrorMessage,
    setEmailError,
    setVerificationCodeError,
    resetVerification,
    handleEmailChange,
    handleEmailBlur: () => setIsEmailTouched(true),
    handleIssueVerificationCode,
    handleVerificationCodeChange,
    handleConfirmVerificationCode,
  };
}
