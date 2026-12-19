export const AUTH_API = {
  EMAIL_VERIFICATIONS: '/v1/auth/email-verifications',
  EMAIL_VERIFICATIONS_CONFIRM: '/v1/auth/email-verifications/confirm',
  SIGNUP: '/v1/auth/signup',
  LOGIN: '/v1/auth/login',
  REFRESH: '/v1/auth/refresh',
  LOGOUT: '/v1/auth/logout',
} as const;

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
} as const;

// 서버 message 는 화면에 쓰지 않고 code 로 이 문구를 고른다. 100005·100009 는 화면이 다른 자리에서 다룬다
export const AUTH_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  [AUTH_ERROR_CODE.EMAIL_ALREADY_REGISTERED]: '이미 가입된 이메일이에요. 로그인해 주세요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_MISMATCH]: '인증번호가 맞지 않아요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_EXPIRED]: '시간이 지났어요. 다시 받아 주세요',
  [AUTH_ERROR_CODE.VERIFICATION_CODE_ATTEMPTS_EXCEEDED]: '5번 틀려서 이 번호는 쓸 수 없어요. 다시 받아 주세요',
  [AUTH_ERROR_CODE.EMAIL_NOT_VERIFIED]: '이메일 인증을 다시 해 주세요',
  [AUTH_ERROR_CODE.LOGIN_CREDENTIALS_INVALID]: '이메일 또는 비밀번호가 맞지 않아요',
  [AUTH_ERROR_CODE.LOGIN_LOCKED]: '잠시 후 다시 시도해 주세요',
};

// 900004 의 errors[].field 별 문구다. 서버 reason 은 화면에 쓰지 않는다
export const AUTH_FIELD_ERROR_MESSAGE: Readonly<Partial<Record<string, string>>> = {
  email: '이메일 주소를 확인해 주세요',
  password: '영문과 숫자를 섞어 8~20자로, 띄어쓰기 없이 입력해 주세요',
  nickname: '2~12자로 입력해 주세요',
};
