import type { SignupMethod, SocialProvider, SocialProviderSegment } from './types';

export const AUTH_API = {
  EMAIL_VERIFICATIONS: '/v1/auth/email-verifications',
  EMAIL_VERIFICATIONS_CONFIRM: '/v1/auth/email-verifications/confirm',
  SIGNUP: '/v1/auth/signup',
  LOGIN: '/v1/auth/login',
  REFRESH: '/v1/auth/refresh',
  LOGOUT: '/v1/auth/logout',
  SOCIAL_AUTHORIZATION: (provider: SocialProviderSegment) => `/v1/auth/social/${provider}/authorization`,
  SOCIAL_LOGIN: (provider: SocialProviderSegment) => `/v1/auth/social/${provider}/login`,
  SOCIAL_SIGNUP: '/v1/auth/social/signup',
  SOCIAL_LINK_AUTHORIZATION: (provider: SocialProviderSegment) => `/v1/auth/social/${provider}/link-authorization`,
  SOCIAL_LINK: (provider: SocialProviderSegment) => `/v1/auth/social/${provider}/link`,
  PASSWORD_RESETS_EMAIL_VERIFICATIONS: '/v1/auth/password-resets/email-verifications',
  PASSWORD_RESETS_EMAIL_VERIFICATIONS_CONFIRM: '/v1/auth/password-resets/email-verifications/confirm',
  PASSWORD_RESETS: '/v1/auth/password-resets',
} as const;

export const SOCIAL_PROVIDER_SEGMENT: Readonly<Record<SocialProvider, SocialProviderSegment>> = {
  KAKAO: 'kakao',
  NAVER: 'naver',
  GOOGLE: 'google',
};

export const SIGNUP_METHOD_TEXT: Readonly<Record<SignupMethod, string>> = {
  EMAIL: '이메일',
  KAKAO: '카카오',
  NAVER: '네이버',
  GOOGLE: 'Google',
};

export const SOCIAL_LINKED_MESSAGE: Readonly<Record<SocialProvider, string>> = {
  KAKAO: '카카오를 연결했어요',
  NAVER: '네이버를 연결했어요',
  GOOGLE: 'Google을 연결했어요',
};

export const AUTH_ERROR_CODE = {
  EMAIL_ALREADY_REGISTERED: '100001',
  VERIFICATION_CODE_MISMATCH: '100002',
  VERIFICATION_CODE_EXPIRED: '100003',
  VERIFICATION_CODE_ATTEMPTS_EXCEEDED: '100004',
  VERIFICATION_CODE_RESEND_TOO_SOON: '100005',
  EMAIL_NOT_VERIFIED: '100006',
  LOGIN_CREDENTIALS_INVALID: '100007',
  LOGIN_LOCKED: '100008',
  VERIFICATION_MAIL_SEND_FAILED: '100009',
  SOCIAL_AUTHORIZATION_INVALID: '100010',
  SOCIAL_PROVIDER_FAILED: '100011',
  SOCIAL_LOGIN_CANCELLED: '100012',
  SOCIAL_EMAIL_NOT_PROVIDED: '100013',
  SOCIAL_SIGNUP_REQUIRED: '100014',
  EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD: '100015',
  SOCIAL_SIGNUP_EXPIRED: '100016',
  PASSWORD_SAME_AS_CURRENT: '100017',
  SOCIAL_ALREADY_LINKED: '100018',
  LAST_LOGIN_METHOD_UNLINK_NOT_ALLOWED: '100019',
  LEADER_WITHDRAWAL_NOT_ALLOWED: '100020',
  PROFILE_IMAGE_FILE_INVALID: '100021',
} as const;

export const SOCIAL_LOGIN_FAILED_MESSAGE = '로그인하지 못했어요. 다시 시도해 주세요';

// 서버 message 는 화면에 쓰지 않고 code 로 이 문구를 고른다. 100009·900002 는 요청 실패 토스트(COMMON_MESSAGE)이고 100012 는 문구 없이 로그인 화면으로 간다
export const AUTH_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  [AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED]: '이미 가입된 이메일이에요. 로그인해 주세요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH]: '인증번호가 맞지 않아요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED]: '시간이 지났어요. 다시 받아 주세요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED]: '5번 틀려서 이 번호는 쓸 수 없어요. 다시 받아 주세요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON]: '1분 뒤에 다시 받을 수 있어요',
  [AUTH_ERROR_CODE.EMAIL_NOT_VERIFIED]: '이메일 인증을 다시 해 주세요',
  [AUTH_ERROR_CODE.LOGIN_CREDENTIALS_INVALID]: '이메일 또는 비밀번호가 맞지 않아요',
  [AUTH_ERROR_CODE.LOGIN_LOCKED]: '잠시 후 다시 시도해 주세요',
  [AUTH_ERROR_CODE.SOCIAL_AUTHORIZATION_INVALID]: SOCIAL_LOGIN_FAILED_MESSAGE,
  [AUTH_ERROR_CODE.SOCIAL_PROVIDER_FAILED]: SOCIAL_LOGIN_FAILED_MESSAGE,
  [AUTH_ERROR_CODE.SOCIAL_EMAIL_NOT_PROVIDED]: '이메일 제공에 동의해야 가입할 수 있어요. 다시 시도해 주세요',
  [AUTH_ERROR_CODE.SOCIAL_SIGNUP_EXPIRED]: SOCIAL_LOGIN_FAILED_MESSAGE,
  [AUTH_ERROR_CODE.PASSWORD_SAME_AS_CURRENT]: '지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요',
};

// 900004 의 errors[].field 별 칸 문구다. 서버 reason 은 화면에 쓰지 않는다
export const AUTH_FIELD_ERROR_MESSAGE = {
  email: '이메일 주소를 확인해 주세요',
  password: '영문과 숫자를 섞어 8~20자로, 띄어쓰기 없이 입력해 주세요',
  nickname: '2~12자로 입력해 주세요',
} as const;

export type AuthFieldErrorKey = keyof typeof AUTH_FIELD_ERROR_MESSAGE;
