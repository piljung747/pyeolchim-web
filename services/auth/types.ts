export interface VerificationCodeIssueRequest {
  email: string;
}

export interface VerificationCodeIssueResponse {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

export interface VerificationCodeResendWaitResponse {
  resendAvailableInSeconds: number;
}

export interface VerificationCodeConfirmRequest {
  email: string;
  verificationCode: string;
}

export interface PasswordResetRequest {
  email: string;
  verificationCode: string;
  password: string;
}

export interface SignupRequest {
  signupReqId: string;
  email: string;
  verificationCode: string;
  password: string;
  nickname: string;
  ageOver14Agreed: boolean;
  termsAgreed: boolean;
  privacyAgreed: boolean;
  emailNotificationAgreed: boolean;
}

export type SignupAgreementKey = 'ageOver14Agreed' | 'termsAgreed' | 'privacyAgreed' | 'emailNotificationAgreed';

export type SignupAgreements = Record<SignupAgreementKey, boolean>;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  sessionId: string;
  accessExpiresInSeconds: number;
  refreshExpiresInSeconds: number;
}

export type SocialProvider = 'KAKAO' | 'NAVER' | 'GOOGLE';

export type SocialProviderSegment = Lowercase<SocialProvider>;

export type SignupMethod = 'EMAIL' | SocialProvider;

export interface SocialAuthorizationResponse {
  authorizationUri: string;
}

export interface SocialLoginRequest {
  state: string;
  authorizationCode?: string;
  error?: string;
}

export interface SocialUnlinkResponse {
  // 끊기를 요청했지만 끊지 못한 제공자다. 끊기를 요청하지 않는 네이버와 Google 은 들지 않는다
  failedUnlinkProviderList: SocialProvider[];
}

export interface SocialSignupRequiredResponse {
  nickname: string | null;
}

export interface EmailRegisteredWithOtherSignupMethodResponse {
  signupMethod: SignupMethod;
  email: string | null;
}

export interface SocialSignupRequest {
  nickname: string;
  ageOver14Agreed: boolean;
  termsAgreed: boolean;
  privacyAgreed: boolean;
  emailNotificationAgreed: boolean;
}
