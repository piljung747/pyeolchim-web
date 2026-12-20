'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { toFieldMessage } from '@/components/common/field-message/field-message';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  useConfirmVerificationCode,
  useIssueVerificationCode,
  useSignup,
} from '@/hooks/queries/auth/use-auth-queries';
import { useEmailVerification } from '@/hooks/use-email-verification';
import {
  AUTH_ERROR_CODE,
  AUTH_ERROR_MESSAGE,
  AUTH_FIELD_ERROR_MESSAGE,
  getAuthFieldErrorMessages,
  getErrorCode,
  isSignupRejectedError,
  isUnknownResultError,
  signupSchema,
  type AuthFieldErrorKey,
  type SignupAgreementKey,
  type SignupAgreements,
  type SignupRequest,
} from '@/services/auth';

import { INITIAL_SIGNUP_AGREEMENTS, SIGNUP_TEXT } from '../constants';
import type { SignupContentProps } from '../types';
import { SignupView } from './signup-view';

const VERIFICATION_CODE_ERROR_CODE_LIST: readonly string[] = [
  AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH,
  AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED,
  AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
];
// 가입 제출이 인증을 무른다 — 이메일을 바꾸거나 인증번호를 다시 받아야 하므로 두 칸을 푼다
const VERIFICATION_RESET_ERROR_CODE_LIST: readonly string[] = [
  AUTH_ERROR_CODE.EMAIL_NOT_VERIFIED,
  AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED,
];

const getSignupIssueErrorMessage = (error: unknown): string | null =>
  getErrorCode(error) === AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED
    ? (AUTH_ERROR_MESSAGE[AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED] ?? null)
    : null;

export function SignupContent({ returnTo }: SignupContentProps) {
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  const issueMutation = useIssueVerificationCode();
  const confirmMutation = useConfirmVerificationCode();
  const signupMutation = useSignup();

  // 결과 모름 뒤 [다시 확인]·[가입하기] 가 같은 번호로 다시 보내야 서버가 두 번 처리하지 않는다
  const [signupReqId] = useState(() => crypto.randomUUID());
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [agreements, setAgreements] = useState<SignupAgreements>(INITIAL_SIGNUP_AGREEMENTS);
  const [touched, setTouched] = useState({ password: false, nickname: false });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AuthFieldErrorKey, string>>>({});
  // 처리됐을지 모르는 본문이 바뀌면 같은 번호의 재제출을 서버가 거부하므로 결과를 알 때까지 그 본문을 그대로 보낸다
  const [unknownResultSignupReq, setUnknownResultSignupReq] = useState<SignupRequest | null>(null);
  const unknownResultToastIdRef = useRef<number | null>(null);
  const isSubmitting = signupMutation.isPending || signupMutation.isSuccess;
  const verification = useEmailVerification({
    issueMutation,
    confirmMutation,
    isSubmitting,
    emailFieldError: fieldErrors.email,
    getIssueErrorMessage: getSignupIssueErrorMessage,
  });
  const { email, verificationCode, isVerified, isPending, resetVerification, setEmailError, setVerificationCodeError } =
    verification;

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast]
  );

  const isPasswordValid = signupSchema.shape.password.safeParse(password).success;
  const isNicknameValid = signupSchema.shape.nickname.safeParse(nickname).success;
  const isRequiredAgreed = agreements.ageOver14Agreed && agreements.termsAgreed && agreements.privacyAgreed;
  const isAllAgreed = isRequiredAgreed && agreements.emailNotificationAgreed;
  const isProfileValid = signupSchema.safeParse({ password, nickname, ...agreements }).success;
  const isUnknownResult = unknownResultSignupReq !== null;

  const passwordMessage =
    toFieldMessage(
      fieldErrors.password ??
        (touched.password && password !== '' && !isPasswordValid ? AUTH_FIELD_ERROR_MESSAGE.password : null),
      'danger'
    ) ?? { text: SIGNUP_TEXT.PASSWORD_HELP, variant: 'help' };

  const nicknameMessage =
    toFieldMessage(
      fieldErrors.nickname ??
        (touched.nickname && nickname !== '' && !isNicknameValid ? AUTH_FIELD_ERROR_MESSAGE.nickname : null),
      'danger'
    ) ?? { text: SIGNUP_TEXT.NICKNAME_HELP, variant: 'help' };

  const clearFieldError = (field: AuthFieldErrorKey) =>
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const showReqFailedToast = () => showToast({ message: COMMON_MESSAGE.REQ_FAILED });

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  const handleEmailChange = (value: string) => {
    verification.handleEmailChange(value);
    clearFieldError('email');
  };

  const handleAgreementChange = (key: SignupAgreementKey, checked: boolean) =>
    setAgreements((current) => ({ ...current, [key]: checked }));

  const handleAllAgreementsChange = (checked: boolean) =>
    setAgreements({
      ageOver14Agreed: checked,
      termsAgreed: checked,
      privacyAgreed: checked,
      emailNotificationAgreed: checked,
    });

  const handleSignupError = (error: unknown, body: SignupRequest, isUnknownResultRetry: boolean) => {
    if (isUnknownResultError(error)) {
      setUnknownResultSignupReq(body);
      unknownResultToastIdRef.current = showToast({
        variant: 'unknownResult',
        onRetry: () => submitSignup(body, true),
      });
      return;
    }
    // 결과 모름 뒤의 5xx 봉투는 계정이 이미 만들어졌는지 말하지 않으므로 보관한 본문과 잠금을 그대로 둔다
    if (isUnknownResultRetry && !isSignupRejectedError(error)) {
      hideUnknownResultToast();
      showReqFailedToast();
      return;
    }
    // 서버가 판정해 거부했으면 계정이 만들어지지 않은 것이라 입력을 풀고 같은 번호로 다시 내도 된다
    setUnknownResultSignupReq(null);
    hideUnknownResultToast();
    const code = getErrorCode(error);
    if (code !== null && VERIFICATION_RESET_ERROR_CODE_LIST.includes(code)) {
      resetVerification();
      setEmailError(AUTH_ERROR_MESSAGE[code] ?? null);
      return;
    }
    if (code !== null && VERIFICATION_CODE_ERROR_CODE_LIST.includes(code)) {
      resetVerification();
      setVerificationCodeError(AUTH_ERROR_MESSAGE[code] ?? null);
      return;
    }
    const fieldMessages = getAuthFieldErrorMessages(error);
    if (Object.keys(fieldMessages).length > 0) return setFieldErrors(fieldMessages);
    showReqFailedToast();
  };

  const submitSignup = (body: SignupRequest, isUnknownResultRetry: boolean) => {
    signupMutation.mutate(body, {
      onSuccess: () => {
        showToast({ message: SIGNUP_TEXT.SIGNUP_SUCCEEDED });
        router.replace(returnTo);
      },
      onError: (error) => handleSignupError(error, body, isUnknownResultRetry),
    });
  };

  const handleSubmit = () => {
    if (isPending || !isVerified) return;
    if (unknownResultSignupReq !== null) return submitSignup(unknownResultSignupReq, true);
    if (!isProfileValid) return;
    submitSignup({ signupReqId, email, verificationCode, password, nickname, ...agreements }, false);
  };

  return (
    <SignupView
      currentStep={isVerified ? 'profile' : 'email'}
      email={email}
      emailMessage={verification.emailMessage}
      isEmailDisabled={isVerified || isPending}
      hasIssued={verification.hasIssued}
      isIssueDisabled={isPending || isVerified || !verification.isEmailValid || verification.resendAvailableInSeconds > 0}
      isIssuing={issueMutation.isPending}
      verificationCode={verificationCode}
      verificationCodeErrorMessage={verification.verificationCodeErrorMessage}
      expiresInSeconds={verification.expiresInSeconds}
      isVerified={isVerified}
      isVerificationCodeDisabled={isVerified || isPending}
      isConfirmDisabled={isPending || isVerified || !verification.isVerificationCodeComplete || verification.isExpired}
      isConfirming={confirmMutation.isPending}
      password={password}
      passwordMessage={passwordMessage}
      nickname={nickname}
      nicknameMessage={nicknameMessage}
      isProfileDisabled={!isVerified || isPending || isUnknownResult}
      agreements={agreements}
      isAllAgreed={isAllAgreed}
      isSubmittable={isVerified && (isUnknownResult || isProfileValid) && !isPending}
      isSubmitting={isSubmitting}
      submitReason={isVerified && !isRequiredAgreed ? SIGNUP_TEXT.SUBMIT_REASON_AGREEMENTS : null}
      onEmailChange={handleEmailChange}
      onEmailBlur={verification.handleEmailBlur}
      onIssueVerificationCode={verification.handleIssueVerificationCode}
      onVerificationCodeChange={verification.handleVerificationCodeChange}
      onConfirmVerificationCode={verification.handleConfirmVerificationCode}
      onPasswordChange={(value) => {
        setPassword(value);
        clearFieldError('password');
      }}
      onPasswordBlur={() => setTouched((current) => ({ ...current, password: true }))}
      onNicknameChange={(value) => {
        setNickname(value);
        clearFieldError('nickname');
      }}
      onNicknameBlur={() => setTouched((current) => ({ ...current, nickname: true }))}
      onAgreementChange={handleAgreementChange}
      onAllAgreementsChange={handleAllAgreementsChange}
      onSubmit={handleSubmit}
    />
  );
}
