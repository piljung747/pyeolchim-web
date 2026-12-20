export const PASSWORD_RESET_TEXT = {
  TITLE: '비밀번호 재설정',
  EMAIL_LABEL: '가입한 이메일',
  EMAIL_PLACEHOLDER: '이메일 주소',
  VERIFICATION_CODE_PLACEHOLDER: '6자리',
  VERIFICATION_CODE_ISSUED: '가입된 이메일이면 인증번호를 보냈어요',
  OTHER_SIGNUP_METHOD: (signupMethodText: string) =>
    `${signupMethodText}로 가입된 이메일이에요. ${signupMethodText}로 로그인해 주세요`,
  PASSWORD_LABEL: '새 비밀번호',
  PASSWORD_PLACEHOLDER: '8~20자',
  PASSWORD_PLACEHOLDER_BEFORE_VERIFIED: '인증 후 입력할 수 있어요',
  PASSWORD_CONFIRM_LABEL: '새 비밀번호 확인',
  PASSWORD_MISMATCH: '비밀번호가 서로 달라요',
  SUBMIT: '바꾸기',
  PASSWORD_RESET_SUCCEEDED: '비밀번호를 바꿨어요. 다시 로그인해 주세요',
} as const;
