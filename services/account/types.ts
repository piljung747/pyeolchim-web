import type { SignupMethod, SocialProvider } from '@/services/auth';

export interface LoginMethodResponse {
  loginMethod: SignupMethod;
  // EMAIL 은 비밀번호가 있는지다
  linked: boolean;
  // 소셜은 연결할 때 제공자가 준 값이라 연결돼 있어도 null 일 수 있다
  email: string | null;
}

export interface AccountResponse {
  nickname: string;
  // 가입한 이메일이다. 비밀번호가 없거나 가입한 소셜을 해제해도 있다
  email: string;
  profileFileId: string | null;
  // 지금 켜져 있는지가 아니라 동의한 적이 있는지다
  emailNotificationAgreed: boolean;
  newMeetingEmailEnabled: boolean;
  rsvpReminderEmailEnabled: boolean;
  recordCommentEmailEnabled: boolean;
  loginMethodList: LoginMethodResponse[];
}

export interface NicknameUpdateRequest {
  nickname: string;
}

export interface ProfileImageUpdateRequest {
  fileId: string;
}

export type EmailNotificationType = 'NEW_MEETING' | 'RSVP_REMINDER' | 'RECORD_COMMENT';

export interface EmailNotificationUpdateRequest {
  emailNotificationType: EmailNotificationType;
  enabled: boolean;
}

export interface AccountWithdrawalRequest {
  withdrawReqId: string;
}

export interface AccountWithdrawalResponse {
  failedUnlinkProviderList: SocialProvider[];
}

export interface AccountWithdrawalResultResponse {
  withdrawn: boolean;
  failedUnlinkProviderList: SocialProvider[];
}
