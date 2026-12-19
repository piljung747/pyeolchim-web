'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { COMMON_MESSAGE } from '@/constants/messages';
import { resolveReturnTo } from '@/features/auth';
import {
  useConfirmVerificationCode,
  useIssueVerificationCode,
  useSignup,
} from '@/hooks/queries/auth/use-auth-queries';
import {
  AUTH_ERROR_CODE,
  AUTH_ERROR_MESSAGE,
  AUTH_FIELD_ERROR_MESSAGE,
  parseAuthError,
  signupSchema,
  verificationCodeSchema,
} from '@/services/auth';

import { SIGNUP_TEXT } from '../constants';
import type { SignupAgreementKey, SignupAgreements, SignupContentProps, SignupFieldErrors } from '../types';
import { SignupView } from './signup-view';

const INITIAL_AGREEMENTS: SignupAgreements = {
  ageOver14Agreed: false,
  termsAgreed: false,
  privacyAgreed: false,
  emailNotificationAgreed: false,
};

const SERVER_VALIDATED_FIELDS = ['email', 'password', 'nickname'] as const;

const VERIFICATION_CODE_FAILURE_CODES: readonly string[] = [
  AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH,
  AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED,
  AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
];

// 가입 제출에서 이 코드가 오면 확인한 번호가 더는 유효하지 않으니 잠금을 풀어 다시 인증하게 한다
const REVERIFY_FAILURE_CODES: readonly string[] = [
  AUTH_ERROR_CODE.EMAIL_NOT_VERIFIED,
  AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH,
  AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
];

function formatRemainingTime(remainingInSeconds: number): string {
  const minutes = String(Math.floor(remainingInSeconds / 60)).padStart(2, '0');
  const seconds = String(remainingInSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function toServerFieldErrors(fields: string[]): SignupFieldErrors {
  const errors: SignupFieldErrors = {};
  for (const field of SERVER_VALIDATED_FIELDS) {
    const message = AUTH_FIELD_ERROR_MESSAGE[field];
    if (fields.includes(field) && message) errors[field] = message;
  }
  return errors;
}

export function SignupContent({ returnTo }: SignupContentProps) {
  const router = useRouter();
  const issueMutation = useIssueVerificationCode();
  const confirmMutation = useConfirmVerificationCode();
  const signupMutation = useSignup();

  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [agreements, setAgreements] = useState<SignupAgreements>(INITIAL_AGREEMENTS);
  const [fieldErrors, setFieldErrors] = useState<SignupFieldErrors>({});
  const [isVerificationCodeIssued, setIsVerificationCodeIssued] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationCodeExpiresAt, setVerificationCodeExpiresAt] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const latestEmailRef = useRef('');

  // 성공한 뒤 이동이 끝나기 전에 다시 누르면 같은 가입이 한 번 더 나가므로 성공도 제출 중으로 본다
  const isSubmitting = signupMutation.isPending || signupMutation.isSuccess;
  const isResendWaiting = resendAvailableAt !== null && now < resendAvailableAt;
  const isCountingDown = !isVerified && verificationCodeExpiresAt !== null && now < verificationCodeExpiresAt;
  const isTicking = isResendWaiting || isCountingDown;

  useEffect(() => {
    if (!isTicking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isTicking]);

  const isVerificationCodeExpired =
    !isVerified && verificationCodeExpiresAt !== null && now >= verificationCodeExpiresAt;
  const remainingTime =
    verificationCodeExpiresAt === null || isVerified || isVerificationCodeExpired
      ? null
      : formatRemainingTime(Math.max(0, Math.ceil((verificationCodeExpiresAt - now) / 1000)));
  // 만료 문구는 남은 시간 자리를 대신하고, 앞서 받은 오입력 문구보다 지금 상태가 우선이다
  const visibleFieldErrors: SignupFieldErrors = isVerificationCodeExpired
    ? { ...fieldErrors, verificationCode: AUTH_ERROR_MESSAGE[AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED] }
    : fieldErrors;

  // 인증 전의 이유는 인증번호 묶음 아래 한 곳에만 보이므로 이 이유 줄은 인증 뒤의 이유만 맡는다
  const submitDisabledReason = (() => {
    if (!isVerified) return null;
    if (!signupSchema.shape.password.safeParse(password).success) return AUTH_FIELD_ERROR_MESSAGE.password ?? null;
    if (!signupSchema.shape.nickname.safeParse(nickname).success) return AUTH_FIELD_ERROR_MESSAGE.nickname ?? null;
    if (!signupSchema.safeParse({ password, nickname, ...agreements }).success) return SIGNUP_TEXT.AGREEMENTS_REQUIRED;
    return null;
  })();

  const clearFieldError = (field: keyof SignupFieldErrors) =>
    setFieldErrors((previous) => ({ ...previous, [field]: undefined }));

  const startResendWait = (seconds: number) => {
    const issuedAt = Date.now();
    setNow(issuedAt);
    setResendAvailableAt(issuedAt + seconds * 1000);
  };

  // 다시 받기 제한과 살아 있는 번호는 이메일마다 따로라, 인증 전에 이메일이 바뀌면 앞 이메일의 발급 상태를 버린다
  const handleEmailChange = (value: string) => {
    latestEmailRef.current = value;
    setEmail(value);
    setIsVerificationCodeIssued(false);
    setVerificationCodeExpiresAt(null);
    setResendAvailableAt(null);
    setVerificationCode('');
    setFieldErrors((previous) => ({ ...previous, email: undefined, verificationCode: undefined }));
  };

  // 발급 제한·살아 있는 번호·인증 완료는 이메일마다 따로라, 응답 전에 이메일이 바뀌었으면 앞 이메일의 결과를 버린다
  const isEmailChangedSince = (requestedEmail: string) => requestedEmail !== latestEmailRef.current;

  const handleIssueVerificationCode = () => {
    if (issueMutation.isPending) return;
    setFieldErrors((previous) => ({ ...previous, email: undefined, verificationCode: undefined }));
    issueMutation.mutate(
      { email },
      {
        onSuccess: (data, variables) => {
          if (isEmailChangedSince(variables.email)) return;
          const issuedAt = Date.now();
          setIsVerificationCodeIssued(true);
          setVerificationCode('');
          setNow(issuedAt);
          setVerificationCodeExpiresAt(issuedAt + data.expiresInSeconds * 1000);
          setResendAvailableAt(issuedAt + data.resendAvailableInSeconds * 1000);
        },
        onError: (error, variables) => {
          if (isEmailChangedSince(variables.email)) return;
          const { code, fields, resendAvailableInSeconds } = parseAuthError(error);
          if (code === AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED) {
            setFieldErrors((previous) => ({ ...previous, email: AUTH_ERROR_MESSAGE[code] }));
            return;
          }
          if (code === AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON && resendAvailableInSeconds !== null) {
            setIsVerificationCodeIssued(true);
            startResendWait(resendAvailableInSeconds);
            return;
          }
          const serverErrors = toServerFieldErrors(fields);
          if (serverErrors.email) {
            setFieldErrors((previous) => ({ ...previous, ...serverErrors }));
            return;
          }
          toast(COMMON_MESSAGE.NETWORK_ERROR);
        },
      }
    );
  };

  const handleConfirmVerificationCode = () => {
    if (confirmMutation.isPending) return;
    clearFieldError('verificationCode');
    confirmMutation.mutate(
      { email, verificationCode },
      {
        onSuccess: (_data, variables) => {
          if (isEmailChangedSince(variables.email)) return;
          setIsVerified(true);
        },
        onError: (error, variables) => {
          if (isEmailChangedSince(variables.email)) return;
          const { code, fields } = parseAuthError(error);
          if (code !== null && VERIFICATION_CODE_FAILURE_CODES.includes(code)) {
            setFieldErrors((previous) => ({ ...previous, verificationCode: AUTH_ERROR_MESSAGE[code] }));
            return;
          }
          const serverErrors = toServerFieldErrors(fields);
          if (serverErrors.email) {
            setFieldErrors((previous) => ({ ...previous, ...serverErrors }));
            return;
          }
          toast(COMMON_MESSAGE.NETWORK_ERROR);
        },
      }
    );
  };

  const handleSubmit = () => {
    if (!isVerified || submitDisabledReason !== null || isSubmitting) return;
    signupMutation.mutate(
      { email, verificationCode, password, nickname, ...agreements },
      {
        onSuccess: () => {
          toast(SIGNUP_TEXT.WELCOME);
          router.replace(resolveReturnTo(returnTo));
        },
        onError: (error) => {
          const { code, fields } = parseAuthError(error);
          if (code === AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED) {
            setFieldErrors((previous) => ({ ...previous, email: AUTH_ERROR_MESSAGE[code] }));
            return;
          }
          if (code !== null && REVERIFY_FAILURE_CODES.includes(code)) {
            // 앞 번호는 더 쓸 수 없으니 남은 시간을 함께 버려야 재인증 문구가 만료 문구로 덮이지 않는다
            setIsVerified(false);
            setVerificationCodeExpiresAt(null);
            setVerificationCode('');
            setFieldErrors((previous) => ({ ...previous, verificationCode: AUTH_ERROR_MESSAGE[code] }));
            return;
          }
          const serverErrors = toServerFieldErrors(fields);
          if (Object.keys(serverErrors).length > 0) {
            setFieldErrors((previous) => ({ ...previous, ...serverErrors }));
            return;
          }
          toast(COMMON_MESSAGE.NETWORK_ERROR);
        },
      }
    );
  };

  const handleAgreementChange = (key: SignupAgreementKey, checked: boolean) =>
    setAgreements((previous) => ({ ...previous, [key]: checked }));

  const handleAllAgreementsChange = (checked: boolean) =>
    setAgreements({
      ageOver14Agreed: checked,
      termsAgreed: checked,
      privacyAgreed: checked,
      emailNotificationAgreed: checked,
    });

  return (
    <SignupView
      email={email}
      verificationCode={verificationCode}
      password={password}
      nickname={nickname}
      agreements={agreements}
      fieldErrors={visibleFieldErrors}
      currentStep={isVerified ? 2 : 1}
      isVerified={isVerified}
      isVerificationCodeIssued={isVerificationCodeIssued}
      isIssueDisabled={isVerified || isResendWaiting || email.trim() === '' || issueMutation.isPending}
      isResendWaiting={isResendWaiting && !isVerified}
      isConfirmDisabled={
        isVerified ||
        isVerificationCodeExpired ||
        !verificationCodeSchema.safeParse({ verificationCode }).success ||
        confirmMutation.isPending
      }
      remainingTime={remainingTime}
      submitDisabledReason={submitDisabledReason}
      isSubmitting={isSubmitting}
      onEmailChange={handleEmailChange}
      onVerificationCodeChange={(value) => {
        setVerificationCode(value.replace(/\D/g, '').slice(0, 6));
        clearFieldError('verificationCode');
      }}
      onPasswordChange={(value) => {
        setPassword(value);
        clearFieldError('password');
      }}
      onNicknameChange={(value) => {
        setNickname(value);
        clearFieldError('nickname');
      }}
      onAgreementChange={handleAgreementChange}
      onAllAgreementsChange={handleAllAgreementsChange}
      onIssueVerificationCode={handleIssueVerificationCode}
      onConfirmVerificationCode={handleConfirmVerificationCode}
      onSubmit={handleSubmit}
    />
  );
}
