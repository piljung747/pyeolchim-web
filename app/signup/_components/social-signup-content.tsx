'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import type { FieldMessageValue } from '@/components/common/field-message/field-message';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  clearReturnTo,
  clearSocialSignup,
  readReturnTo,
  readSocialSignup,
  saveErrorCode,
  saveOtherSignupMethod,
  withReturnTo,
} from '@/features/auth';
import { useSocialSignup } from '@/hooks/queries/auth/use-auth-queries';
import {
  AUTH_ERROR_CODE,
  AUTH_FIELD_ERROR_MESSAGE,
  getAuthFieldErrorMessages,
  getEmailRegisteredWithOtherSignupMethod,
  getErrorCode,
  signupSchema,
  type SignupAgreementKey,
  type SignupAgreements,
} from '@/services/auth';

import { INITIAL_SIGNUP_AGREEMENTS, SIGNUP_TEXT } from '../constants';
import { SocialSignupView } from './social-signup-view';

const socialSignupSchema = signupSchema.omit({ password: true });

// 이메일 가입의 가입 요청 번호와 결과 모름 처리는 두지 않는다 — 대기 상태가 한 번만 쓰여 다시 낸 제출은 서버가 만료로 거부한다
export function SocialSignupContent() {
  const router = useRouter();
  const { showToast } = useToast();
  const socialSignupMutation = useSocialSignup();
  const hasReadSocialSignupRef = useRef(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [nickname, setNickname] = useState('');
  const [isNicknameTouched, setIsNicknameTouched] = useState(false);
  const [nicknameFieldError, setNicknameFieldError] = useState<string | null>(null);
  const [agreements, setAgreements] = useState<SignupAgreements>(INITIAL_SIGNUP_AGREEMENTS);

  const isNicknameValid = signupSchema.shape.nickname.safeParse(nickname).success;
  const isRequiredAgreed = agreements.ageOver14Agreed && agreements.termsAgreed && agreements.privacyAgreed;
  const isAllAgreed = isRequiredAgreed && agreements.emailNotificationAgreed;
  const isProfileValid = socialSignupSchema.safeParse({ nickname, ...agreements }).success;
  const isSubmitting = socialSignupMutation.isPending || socialSignupMutation.isSuccess;

  const nicknameDangerText =
    nicknameFieldError ?? (isNicknameTouched && !isNicknameValid ? AUTH_FIELD_ERROR_MESSAGE.nickname : null);
  const nicknameMessage: FieldMessageValue = nicknameDangerText
    ? { text: nicknameDangerText, variant: 'danger' }
    : { text: SIGNUP_TEXT.NICKNAME_HELP, variant: 'help' };

  useEffect(() => {
    if (hasReadSocialSignupRef.current) return;
    hasReadSocialSignupRef.current = true;
    const socialSignup = readSocialSignup();
    if (socialSignup === null) {
      const returnTo = readReturnTo();
      clearReturnTo();
      router.replace(withReturnTo(ROUTES.LOGIN, returnTo));
      return;
    }
    setNickname(socialSignup.nickname);
    // 닉네임 때문에 [가입하기] 가 비활성일 때 이유는 칸 아래 문구뿐이라, 제공자가 이름을 주지 않았거나 규칙 밖이면 손대기 전부터 보인다
    setIsNicknameTouched(true);
    setIsLoaded(true);
  }, [router]);

  const leaveToLogin = () => {
    clearSocialSignup();
    const returnTo = readReturnTo();
    clearReturnTo();
    router.replace(withReturnTo(ROUTES.LOGIN, returnTo));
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

  const handleSubmit = () => {
    if (isSubmitting || !isProfileValid) return;
    setNicknameFieldError(null);
    socialSignupMutation.mutate(
      { nickname, ...agreements },
      {
        onSuccess: () => {
          clearSocialSignup();
          showToast({ message: SIGNUP_TEXT.SIGNUP_SUCCEEDED });
          const returnTo = readReturnTo();
          clearReturnTo();
          router.replace(returnTo);
        },
        onError: (error) => {
          const otherSignupMethod = getEmailRegisteredWithOtherSignupMethod(error);
          if (otherSignupMethod !== null) {
            saveOtherSignupMethod(otherSignupMethod);
            return leaveToLogin();
          }
          const errorCode = getErrorCode(error);
          if (errorCode === AUTH_ERROR_CODE.SOCIAL_SIGNUP_EXPIRED) {
            saveErrorCode(errorCode);
            return leaveToLogin();
          }
          const fieldMessages = getAuthFieldErrorMessages(error);
          if (fieldMessages.nickname) return setNicknameFieldError(fieldMessages.nickname);
          showToast({ message: COMMON_MESSAGE.REQ_FAILED });
        },
      }
    );
  };

  if (!isLoaded) return null;

  return (
    <SocialSignupView
      nickname={nickname}
      nicknameMessage={nicknameMessage}
      isInputDisabled={isSubmitting}
      agreements={agreements}
      isAllAgreed={isAllAgreed}
      isSubmittable={isProfileValid && !isSubmitting}
      isSubmitting={isSubmitting}
      submitReason={isRequiredAgreed ? null : SIGNUP_TEXT.SUBMIT_REASON_AGREEMENTS}
      onNicknameChange={(value) => {
        setNickname(value);
        setIsNicknameTouched(false);
        setNicknameFieldError(null);
      }}
      onNicknameBlur={() => setIsNicknameTouched(true)}
      onAgreementChange={handleAgreementChange}
      onAllAgreementsChange={handleAllAgreementsChange}
      onSubmit={handleSubmit}
    />
  );
}
