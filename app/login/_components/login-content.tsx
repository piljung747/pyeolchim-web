'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { COMMON_MESSAGE } from '@/constants/messages';
import { RETURN_TO_PARAM, ROUTES } from '@/constants/routes';
import { resolveReturnTo } from '@/features/auth';
import { useLogin } from '@/hooks/queries/auth/use-auth-queries';
import { AUTH_ERROR_CODE, AUTH_ERROR_MESSAGE, loginSchema, parseAuthError } from '@/services/auth';

import type { LoginContentProps } from '../types';
import { LoginView } from './login-view';

const LOGIN_FAILURE_CODES: readonly string[] = [
  AUTH_ERROR_CODE.LOGIN_CREDENTIALS_INVALID,
  AUTH_ERROR_CODE.LOGIN_LOCKED,
];

export function LoginContent({ returnTo }: LoginContentProps) {
  const router = useRouter();
  const loginMutation = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const destination = resolveReturnTo(returnTo);
  const signupHref =
    destination === ROUTES.HOME
      ? ROUTES.SIGNUP
      : `${ROUTES.SIGNUP}?${new URLSearchParams({ [RETURN_TO_PARAM]: destination }).toString()}`;
  const isSubmittable = loginSchema.safeParse({ email, password }).success;
  // 성공한 뒤 이동이 끝나기 전에 다시 누르면 세션이 하나 더 발급되므로 성공도 제출 중으로 본다
  const isSubmitting = loginMutation.isPending || loginMutation.isSuccess;

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setErrorMessage(null);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setErrorMessage(null);
  };

  const handleSubmit = () => {
    if (!isSubmittable || isSubmitting) return;
    setErrorMessage(null);
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: () => router.replace(destination),
        onError: (error) => {
          const { code } = parseAuthError(error);
          if (code !== null && LOGIN_FAILURE_CODES.includes(code)) {
            setErrorMessage(AUTH_ERROR_MESSAGE[code] ?? null);
            return;
          }
          toast(COMMON_MESSAGE.NETWORK_ERROR);
        },
      }
    );
  };

  return (
    <LoginView
      email={email}
      password={password}
      errorMessage={errorMessage}
      isSubmittable={isSubmittable}
      isSubmitting={isSubmitting}
      signupHref={signupHref}
      onEmailChange={handleEmailChange}
      onPasswordChange={handlePasswordChange}
      onSubmit={handleSubmit}
    />
  );
}
