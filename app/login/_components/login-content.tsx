'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  clearErrorCode,
  clearOtherSignupMethod,
  clearReturnTo,
  clearSocialLink,
  readErrorCode,
  readOtherSignupMethod,
  saveReturnTo,
  withReturnTo,
} from '@/features/auth';
import { useIssueSocialAuthorization, useLogin } from '@/hooks/queries/auth/use-auth-queries';
import {
  AUTH_ERROR_CODE,
  AUTH_ERROR_MESSAGE,
  SOCIAL_LOGIN_FAILED_MESSAGE,
  getErrorCode,
  loginSchema,
  type EmailRegisteredWithOtherSignupMethodResponse,
  type SocialProvider,
} from '@/services/auth';

import type { LoginContentProps } from '../types';
import { LoginView } from './login-view';
import { OtherSignupMethodAlert } from './other-signup-method-alert';

const LOGIN_FAILURE_CODES: readonly string[] = [
  AUTH_ERROR_CODE.LOGIN_CREDENTIALS_INVALID,
  AUTH_ERROR_CODE.LOGIN_LOCKED,
];

const toSocialLoginErrorMessage = (errorCode: string): string =>
  errorCode === AUTH_ERROR_CODE.SOCIAL_EMAIL_NOT_PROVIDED
    ? (AUTH_ERROR_MESSAGE[errorCode] ?? SOCIAL_LOGIN_FAILED_MESSAGE)
    : SOCIAL_LOGIN_FAILED_MESSAGE;

export function LoginContent({ returnTo }: LoginContentProps) {
  const router = useRouter();
  const loginMutation = useLogin();
  const issueSocialAuthorizationMutation = useIssueSocialAuthorization();
  const { reset: resetIssueSocialAuthorization } = issueSocialAuthorizationMutation;
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [socialLoginErrorMessage, setSocialLoginErrorMessage] = useState<string | null>(null);
  const [otherSignupMethod, setOtherSignupMethod] = useState<EmailRegisteredWithOtherSignupMethodResponse | null>(
    null
  );

  const signupHref = withReturnTo(ROUTES.SIGNUP, returnTo);
  const isSubmittable = loginSchema.safeParse({ email, password }).success;
  // 성공 뒤 이동이 끝나기 전에 다시 누르면 세션이 하나 더 발급되므로 성공도 제출 중으로 본다
  const isSubmitting = loginMutation.isPending || loginMutation.isSuccess;
  // 제공자로 떠나는 사이 다른 버튼을 누르면 먼저 받은 인가 상태 쿠키를 덮어써 돌아온 응답이 거부되므로 성공도 처리 중으로 본다
  const pendingSocialProvider =
    issueSocialAuthorizationMutation.isPending || issueSocialAuthorizationMutation.isSuccess
      ? (issueSocialAuthorizationMutation.variables ?? null)
      : null;

  // 콜백 화면이 남긴 안내는 한 번만 보이고, 알럿의 이메일이 탭 저장소에 남지 않게 읽자마자 지운다
  useEffect(() => {
    const savedErrorCode = readErrorCode();
    const savedOtherSignupMethod = readOtherSignupMethod();
    clearErrorCode();
    clearOtherSignupMethod();
    if (savedErrorCode !== null) setSocialLoginErrorMessage(toSocialLoginErrorMessage(savedErrorCode));
    if (savedOtherSignupMethod !== null) setOtherSignupMethod(savedOtherSignupMethod);
  }, []);

  // 제공자 화면에서 뒤로 오면 브라우저가 처리 중 상태 그대로 이 화면을 되살리므로 버튼을 다시 연다
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resetIssueSocialAuthorization();
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [resetIssueSocialAuthorization]);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setErrorMessage(null);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setErrorMessage(null);
  };

  const handleSubmit = () => {
    if (!isSubmittable || isSubmitting || pendingSocialProvider !== null) return;
    setErrorMessage(null);
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: () => {
          router.replace(returnTo);
          // 로그인 전에 returnTo 를 눌러 이 화면으로 돌려보내졌으면 라우터 캐시가 그 이동을 또 여기로 보내므로, 새 쿠키로 다시 받아 풀어 준다
          router.refresh();
        },
        onError: (error) => {
          const code = getErrorCode(error);
          if (code !== null && LOGIN_FAILURE_CODES.includes(code)) {
            setErrorMessage(AUTH_ERROR_MESSAGE[code] ?? null);
            return;
          }
          showToast({ message: COMMON_MESSAGE.REQ_FAILED });
        },
      }
    );
  };

  const handleSocialLogin = (provider: SocialProvider) => {
    if (isSubmitting || pendingSocialProvider !== null) return;
    setSocialLoginErrorMessage(null);
    setOtherSignupMethod(null);
    saveReturnTo(returnTo);
    // 내 정보에서 연결하다 만 표시가 남아 있으면 콜백 화면이 이 로그인을 연결로 처리한다
    clearSocialLink();
    issueSocialAuthorizationMutation.mutate(provider, {
      onSuccess: ({ authorizationUri }) => window.location.assign(authorizationUri),
      onError: () => {
        clearReturnTo();
        setSocialLoginErrorMessage(SOCIAL_LOGIN_FAILED_MESSAGE);
      },
    });
  };

  const handleEmailLogin = () => {
    if (otherSignupMethod?.email) setEmail(otherSignupMethod.email);
    setErrorMessage(null);
    setOtherSignupMethod(null);
  };

  return (
    <>
      <LoginView
        email={email}
        password={password}
        errorMessage={errorMessage}
        socialLoginErrorMessage={socialLoginErrorMessage}
        isSubmittable={isSubmittable}
        isSubmitting={isSubmitting}
        pendingSocialProvider={pendingSocialProvider}
        signupHref={signupHref}
        onEmailChange={handleEmailChange}
        onPasswordChange={handlePasswordChange}
        onSubmit={handleSubmit}
        onSocialLogin={handleSocialLogin}
      />
      <OtherSignupMethodAlert
        signupMethod={otherSignupMethod?.signupMethod ?? null}
        onClose={() => setOtherSignupMethod(null)}
        onEmailLogin={handleEmailLogin}
        onSocialLogin={handleSocialLogin}
      />
    </>
  );
}
