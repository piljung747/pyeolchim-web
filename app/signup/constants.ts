import type { SignupAgreementKey, SignupAgreements } from '@/services/auth';
import type { TermsType } from '@/services/terms/types';

export const SIGNUP_TEXT = {
  TITLE: '가입하기',
  STEPS_LABEL: '가입 단계',
  STEP_EMAIL: '1 이메일 인증',
  STEP_PROFILE: '2 정보 입력',
  SOCIAL_STEP_PROFILE: '정보 입력',
  EMAIL_LABEL: '이메일',
  EMAIL_PLACEHOLDER: '이메일 주소',
  PASSWORD_LABEL: '비밀번호',
  PASSWORD_PLACEHOLDER: '8~20자',
  PASSWORD_HELP: '영문과 숫자를 섞어 8~20자, 특수문자 가능',
  NICKNAME_LABEL: '닉네임',
  NICKNAME_PLACEHOLDER: '2~12자',
  NICKNAME_HELP: '모임에서 불릴 이름이에요',
  ALL_AGREED_LABEL: '전체 동의',
  AGE_OVER_14_AGREED_LABEL: '[필수] 만 14세 이상이에요',
  TERMS_AGREED_LABEL: '[필수] 이용약관',
  PRIVACY_AGREED_LABEL: '[필수] 개인정보 수집·이용',
  EMAIL_NOTIFICATION_AGREED_LABEL: '[선택] 이메일로 알림 받기',
  VIEW_AGREEMENT: '보기',
  SUBMIT: '가입하기',
  SUBMIT_REASON_AGREEMENTS: '필수 항목에 동의해 주세요',
  SIGNUP_SUCCEEDED: '가입했어요. 환영해요',
} as const;

// termsType 은 [보기] 가 여는 약관이고, null 이면 [보기] 가 없다
export const SIGNUP_AGREEMENT_ITEMS: readonly {
  key: SignupAgreementKey;
  label: string;
  termsType: TermsType | null;
}[] = [
  { key: 'ageOver14Agreed', label: SIGNUP_TEXT.AGE_OVER_14_AGREED_LABEL, termsType: 'TERMS_OF_SERVICE' },
  { key: 'termsAgreed', label: SIGNUP_TEXT.TERMS_AGREED_LABEL, termsType: 'TERMS_OF_SERVICE' },
  { key: 'privacyAgreed', label: SIGNUP_TEXT.PRIVACY_AGREED_LABEL, termsType: 'PRIVACY_POLICY' },
  { key: 'emailNotificationAgreed', label: SIGNUP_TEXT.EMAIL_NOTIFICATION_AGREED_LABEL, termsType: null },
];

export const INITIAL_SIGNUP_AGREEMENTS: SignupAgreements = {
  ageOver14Agreed: false,
  termsAgreed: false,
  privacyAgreed: false,
  emailNotificationAgreed: false,
};
