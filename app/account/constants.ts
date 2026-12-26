import type { EmailNotificationType } from '@/services/account';

export const EMAIL_NOTIFICATION_TYPE_TEXT: Readonly<Record<EmailNotificationType, string>> = {
  NEW_MEETING: '새 회차',
  RSVP_REMINDER: '응답 리마인드',
  RECORD_COMMENT: '내 기록에 달린 댓글',
};

export const ACCOUNT_TEXT = {
  TITLE: '내 정보',
  PROFILE_TITLE: '프로필',
  PROFILE_IMAGE_CHANGE: '사진 바꾸기',
  PROFILE_IMAGE_DELETE: '사진 지우기',
  PROFILE_IMAGE_FILE_INPUT_LABEL: '프로필 사진 파일',
  PROFILE_IMAGE_UPLOAD_FAILED: '사진을 올리지 못했어요(10MB 이하 JPG·PNG)',
  NICKNAME_LABEL: '닉네임',
  NICKNAME_HELP: '2~12자, 한글·영문·숫자',
  SAVE: '저장',
  SAVED: '저장했어요',
  NOTIFICATION_TITLE: '알림',
  SERVICE_NOTIFICATION: '서비스 안 알림은 항상 받아요',
  EMAIL_NOTIFICATION_TITLE: '이메일로 받기',
  EMAIL_NOTIFICATION_AGREEMENT: '알림을 켜면 이메일로 알림 받기에 동의하게 돼요',
  REQUIRED_MAIL: '계정 · 이용 정지 · 문의 답변 메일은 꼭 보내 드려요',
  LOGIN_METHOD_TITLE: '로그인 방법',
  LINKED: '연결됨',
  LINKED_WITH_EMAIL: (email: string) => `연결됨 · ${email}`,
  NOT_LINKED: '연결 안 됨',
  LINK: '연결하기',
  UNLINK: '연결 해제',
  UNLINKED: (loginMethodText: string) => `${loginMethodText} 연결을 해제했어요`,
  ALREADY_LINKED: (loginMethodText: string) => `이미 다른 계정에 연결된 ${loginMethodText} 계정이에요`,
  LAST_LOGIN_METHOD: '로그인 방법이 하나뿐이라 해제할 수 없어요',
  LOGOUT: '로그아웃',
  WITHDRAWAL: '회원 탈퇴',
} as const;

export const ACCOUNT_ID = {
  NICKNAME: 'account-nickname',
  NICKNAME_MESSAGE: 'account-nickname-message',
  EMAIL_NOTIFICATION_TITLE: 'account-email-notification-title',
  EMAIL_NOTIFICATION_AGREEMENT: 'account-email-notification-agreement',
  EMAIL_NOTIFICATION_TYPE: (emailNotificationType: EmailNotificationType) =>
    `account-email-notification-${emailNotificationType}`,
  LAST_LOGIN_METHOD: 'account-last-login-method',
} as const;
