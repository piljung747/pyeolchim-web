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

export interface SignupRequest {
  email: string;
  verificationCode: string;
  password: string;
  nickname: string;
  ageOver14Agreed: boolean;
  termsAgreed: boolean;
  privacyAgreed: boolean;
  emailNotificationAgreed: boolean;
}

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
