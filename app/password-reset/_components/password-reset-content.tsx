'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { toFieldMessage } from '@/components/common/field-message/field-message';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  useConfirmPasswordResetVerificationCode,
  useIssuePasswordResetVerificationCode,
  useResetPassword,
} from '@/hooks/queries/auth/use-auth-queries';
import { useEmailVerification } from '@/hooks/use-email-verification';
import {
  AUTH_ERROR_CODE,
  AUTH_ERROR_MESSAGE,
  AUTH_FIELD_ERROR_MESSAGE,
  SIGNUP_METHOD_TEXT,
  clearAccessToken,
  getAuthFieldErrorMessages,
  getEmailRegisteredWithOtherSignupMethod,
  getErrorCode,
  signupSchema,
  type AuthFieldErrorKey,
} from '@/services/auth';

import { PASSWORD_RESET_TEXT } from '../constants';
import { PasswordResetView } from './password-reset-view';

// 바꾸기가 인증을 무른다 — 정상 화면은 두 칸을 잠그므로 100002·100004 는 다른 탭이 번호를 다시 받았을 때만 온다
const VERIFICATION_CODE_ERROR_CODE_LIST: readonly string[] = [
  AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH,
  AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED,
];

// 서버가 data.email 을 늘 null 로 주므로 가입 방법만 읽는다
const getPasswordResetIssueErrorMessage = (error: unknown): string | null => {
  const otherSignupMethod = getEmailRegisteredWithOtherSignupMethod(error);
  return otherSignupMethod === null
    ? null
    : PASSWORD_RESET_TEXT.OTHER_SIGNUP_METHOD(SIGNUP_METHOD_TEXT[otherSignupMethod.signupMethod]);
};

export function PasswordResetContent() {
  const router = useRouter();
  const { showToast } = useToast();
  const issueMutation = useIssuePasswordResetVerificationCode();
  const confirmMutation = useConfirmPasswordResetVerificationCode();
  const resetPasswordMutation = useResetPassword();

  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [touched, setTouched] = useState({ password: false, passwordConfirm: false });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AuthFieldErrorKey, string>>>({});
  const [isVerificationCodeIssued, setIsVerificationCodeIssued] = useState(false);
  const isSubmitting = resetPasswordMutation.isPending || resetPasswordMutation.isSuccess;
  // isPending 은 다음 렌더에야 버튼을 잠근다. 그 사이 둘째 제출(더블클릭·클릭 뒤 Enter)은 첫 요청이 소비한 기록에 100006 을 받아 성공을 덮으므로 동기로 막고, 성공 뒤에는 떠날 때까지 내리지 않는다
  const isSubmitStartedRef = useRef(false);
  const verification = useEmailVerification({
    issueMutation,
    confirmMutation,
    isSubmitting,
    emailFieldError: fieldErrors.email,
    getIssueErrorMessage: getPasswordResetIssueErrorMessage,
    onIssueSucceeded: () => setIsVerificationCodeIssued(true),
  });
  const { email, verificationCode, isVerified, isPending } = verification;

  const isPasswordValid = signupSchema.shape.password.safeParse(password).success;
  const isPasswordConfirmed = password === passwordConfirm;

  const passwordMessage = toFieldMessage(
    fieldErrors.password ??
      (touched.password && password !== '' && !isPasswordValid ? AUTH_FIELD_ERROR_MESSAGE.password : null),
    'danger'
  );

  const passwordConfirmMessage = toFieldMessage(
    touched.passwordConfirm && passwordConfirm !== '' && !isPasswordConfirmed ? PASSWORD_RESET_TEXT.PASSWORD_MISMATCH : null,
    'danger'
  );

  const clearFieldError = (field: AuthFieldErrorKey) =>
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const handleEmailChange = (value: string) => {
    verification.handleEmailChange(value);
    clearFieldError('email');
    setIsVerificationCodeIssued(false);
  };

  const handleResetPasswordError = (error: unknown) => {
    const code = getErrorCode(error);
    if (code === AUTH_ERROR_CODE.EMAIL_NOT_VERIFIED) {
      verification.resetVerification();
      setIsVerificationCodeIssued(false);
      verification.setEmailError(AUTH_ERROR_MESSAGE[code] ?? null);
      return;
    }
    if (code === AUTH_ERROR_CODE.PASSWORD_SAME_AS_CURRENT) {
      setFieldErrors({ password: AUTH_ERROR_MESSAGE[code] });
      return;
    }
    if (code !== null && VERIFICATION_CODE_ERROR_CODE_LIST.includes(code)) {
      verification.resetVerification();
      verification.setVerificationCodeError(AUTH_ERROR_MESSAGE[code] ?? null);
      return;
    }
    const fieldMessages = getAuthFieldErrorMessages(error);
    if (Object.keys(fieldMessages).length > 0) return setFieldErrors(fieldMessages);
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const isSubmittable = isVerified && isPasswordValid && isPasswordConfirmed && !isPending;

  // 서버가 이 계정의 세션과 두 인증 쿠키를 이미 지웠으므로 메모리에 남은 액세스 토큰만 버린다
  const handleSubmit = () => {
    if (!isSubmittable || isSubmitStartedRef.current) return;
    isSubmitStartedRef.current = true;
    resetPasswordMutation.mutate(
      { email, verificationCode, password },
      {
        onSuccess: () => {
          clearAccessToken();
          showToast({ message: PASSWORD_RESET_TEXT.PASSWORD_RESET_SUCCEEDED });
          router.replace(ROUTES.LOGIN);
        },
        onError: (error) => {
          isSubmitStartedRef.current = false;
          handleResetPasswordError(error);
        },
      }
    );
  };

  return (
    <PasswordResetView
      email={email}
      verificationCodeIssuedMessage={isVerificationCodeIssued ? PASSWORD_RESET_TEXT.VERIFICATION_CODE_ISSUED : null}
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
      passwordConfirm={passwordConfirm}
      passwordConfirmMessage={passwordConfirmMessage}
      isPasswordDisabled={!isVerified || isPending}
      isSubmittable={isSubmittable}
      isSubmitting={isSubmitting}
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
      onPasswordConfirmChange={setPasswordConfirm}
      onPasswordConfirmBlur={() => setTouched((current) => ({ ...current, passwordConfirm: true }))}
      onSubmit={handleSubmit}
    />
  );
}
