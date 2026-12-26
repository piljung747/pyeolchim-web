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

export const APP_HEADER_MENU_CLASS_NAME = {
  content: 'min-w-40 rounded-md border-border-default bg-bg-page p-1',
  item: 'px-3 py-2 text-label-15-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary',
} as const;
