'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { ROUTES } from '@/constants/routes';
import {
  SIGNUP_VARIANT_PARAM,
  clearReturnTo,
  clearSocialLink,
  readReturnTo,
  readSocialLink,
  saveErrorCode,
  saveOtherSignupMethod,
  saveSocialLinkResult,
  saveSocialSignup,
  useHasSession,
  withReturnTo,
} from '@/features/auth';
import { useLinkSocial, useSocialLogin } from '@/hooks/queries/auth/use-auth-queries';
import {
  AUTH_ERROR_CODE,
  getEmailRegisteredWithOtherSignupMethod,
  getErrorCode,
  getSocialSignupRequired,
  isUnauthorizedError,
} from '@/services/auth';

import type { SocialLoginCallbackContentProps } from '../types';

const SOCIAL_SIGNUP_HREF = `${ROUTES.SIGNUP}?${new URLSearchParams({ [SIGNUP_VARIANT_PARAM]: 'social' }).toString()}`;

// 결과와 상관없이 replace 로 떠난다 — 인가 코드가 실린 이 주소를 방문 기록에 남기지 않는다
export function SocialLoginCallbackContent({
  provider,
  state,
  authorizationCode,
  error,
  hasSessionMarker,
}: SocialLoginCallbackContentProps) {
  const router = useRouter();
  const { mutateAsync: requestSocialLogin } = useSocialLogin();
  const { mutateAsync: requestSocialLink } = useLinkSocial();
  const hasSession = useHasSession(hasSessionMarker);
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

    const authorizationResult = {
      ...(authorizationCode === null ? {} : { authorizationCode }),
      ...(error === null ? {} : { error }),
    };

    // 한 번 읽으면 지워야 남은 표시가 이 탭의 다음 소셜 로그인을 연결로 바꾸지 않는다
    const linkingProvider = readSocialLink();
    clearSocialLink();
    if (linkingProvider !== null) {
      const leaveToAccount = (errorCode: string | null) => {
        saveSocialLinkResult({ provider: linkingProvider, errorCode });
        router.replace(ROUTES.ACCOUNT);
      };
      // 이 탭이 시작한 연결의 응답이 아니므로 로그인으로도 연결로도 보내지 않는다
      if (provider !== linkingProvider || state === null) return leaveToAccount('');

      requestSocialLink({ provider, state, ...authorizationResult }).then(
        () => leaveToAccount(null),
        (requestError: unknown) => {
          // 보호 화면이 아니라서 세션이 끝나도 세션 종료 절차가 이 화면을 옮기지 않는다
          if (isUnauthorizedError(requestError)) {
            router.replace(withReturnTo(ROUTES.LOGIN, ROUTES.ACCOUNT));
            return;
          }
          const errorCode = getErrorCode(requestError);
          if (errorCode === AUTH_ERROR_CODE.SOCIAL_LOGIN_CANCELLED) router.replace(ROUTES.ACCOUNT);
          else leaveToAccount(errorCode ?? '');
        }
      );
      return;
    }

    // 세션이 있으면 로그인 화면이 열리지 않아, 남긴 실패가 다음 로그아웃 뒤에 보인다
    const leaveToLoginWith = (saveFailure: () => void) => {
      if (!hasSession) saveFailure();
      leaveToLogin();
    };

    if (provider === null) return leaveToLogin();
    if (state === null) return leaveToLoginWith(() => saveErrorCode(null));

    requestSocialLogin({ provider, state, ...authorizationResult }).then(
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
          leaveToLoginWith(() => saveOtherSignupMethod(otherSignupMethod));
          return;
        }
        const errorCode = getErrorCode(requestError);
        if (errorCode === AUTH_ERROR_CODE.SOCIAL_LOGIN_CANCELLED) leaveToLogin();
        else leaveToLoginWith(() => saveErrorCode(errorCode));
      }
    );
  }, [provider, state, authorizationCode, error, hasSession, router, requestSocialLogin, requestSocialLink]);

  return null;
}
