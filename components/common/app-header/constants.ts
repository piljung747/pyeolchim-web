import { ROUTES } from '@/constants/routes';

export const APP_HEADER_TEXT = {
  LOGO: '펼침',
  HOME: '홈',
  SEARCH: '찾기',
  CLUB: '모임',
  CLUB_WITH_CHAT_UNREAD_COUNT: (chatUnreadCountText: string) => `모임, ${chatUnreadCountText}`,
  MY_RECORD: '내 기록',
  NOTIFICATION: '알림',
  NOTIFICATION_WITH_UNREAD_COUNT: (unreadCount: number) => `알림, 안 읽은 알림 ${unreadCount}개`,
  MENU: '메뉴',
  LOGIN: '로그인',
  NICKNAME_SUFFIX: ' 님',
  MY_INFO: '내 정보',
  LOGOUT: '로그아웃',
} as const;

// 비로그인도 여는 화면이지만 세션이 있으면 세션 조회를 실행하므로, 닉네임이 올 때까지 헤더의 오른쪽을 비워 둘 수 있다
export const OPTIONAL_SESSION_ROUTES: readonly string[] = [
  ROUTES.HOME,
  ROUTES.TERMS(),
  ROUTES.SERVICE_NOTICES(),
  ROUTES.INQUIRIES,
];

export const APP_HEADER_MENU_CLASS_NAME = {
  content: 'min-w-40 rounded-md border-border-default bg-bg-page p-1',
  item: 'px-3 py-2 text-label-15-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary',
} as const;
