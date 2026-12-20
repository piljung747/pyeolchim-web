'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { ROUTES } from '@/constants/routes';
import {
  SIGNUP_VARIANT_PARAM,
  clearReturnTo,
  readReturnTo,
  saveErrorCode,
  saveOtherSignupMethod,
  saveSocialSignup,
  withReturnTo,
} from '@/features/auth';
import { useSocialLogin } from '@/hooks/queries/auth/use-auth-queries';
import {
  AUTH_ERROR_CODE,
  getEmailRegisteredWithOtherSignupMethod,
  getErrorCode,
  getSocialSignupRequired,
} from '@/services/auth';

import type { SocialLoginCallbackContentProps } from '../types';

const SOCIAL_SIGNUP_HREF = `${ROUTES.SIGNUP}?${new URLSearchParams({ [SIGNUP_VARIANT_PARAM]: 'social' }).toString()}`;

// 결과와 상관없이 replace 로 떠난다 — 인가 코드가 실린 이 주소를 방문 기록에 남기지 않는다
export function SocialLoginCallbackContent({
  provider,
  state,
  authorizationCode,
  error,
}: SocialLoginCallbackContentProps) {
  const router = useRouter();
  const { mutateAsync: requestSocialLogin } = useSocialLogin();
  const hasRequestedRef = useRef(false);

  useEffect(() => {
    // 인가 코드와 state 는 한 번만 쓸 수 있어, 개발 모드가 효과를 두 번 돌려도 요청은 한 번만 보낸다
    if (hasRequestedRef.current) return;
    hasRequestedRef.current = true;

    const leaveToLogin = () => {
      const returnTo = readReturnTo();
      clearReturnTo();
      router.replace(withReturnTo(ROUTES.LOGIN, returnTo));
    };

    if (provider === null) return leaveToLogin();
    if (state === null) {
      saveErrorCode(null);
      return leaveToLogin();
    }

    requestSocialLogin({
      provider,
      state,
      ...(authorizationCode === null ? {} : { authorizationCode }),
      ...(error === null ? {} : { error }),
    }).then(
      () => {
        const returnTo = readReturnTo();
        clearReturnTo();
        router.replace(returnTo);
      },
      (requestError: unknown) => {
        const socialSignupRequired = getSocialSignupRequired(requestError);
        if (socialSignupRequired !== null) {
          saveSocialSignup({ provider, nickname: socialSignupRequired.nickname ?? '' });
          router.replace(SOCIAL_SIGNUP_HREF);
          return;
        }
        const otherSignupMethod = getEmailRegisteredWithOtherSignupMethod(requestError);
        if (otherSignupMethod !== null) {
          saveOtherSignupMethod(otherSignupMethod);
          leaveToLogin();
          return;
        }
        const errorCode = getErrorCode(requestError);
        if (errorCode !== AUTH_ERROR_CODE.SOCIAL_LOGIN_CANCELLED) saveErrorCode(errorCode);
        leaveToLogin();
      }
    );
  }, [provider, state, authorizationCode, error, router, requestSocialLogin]);

  return null;
}
