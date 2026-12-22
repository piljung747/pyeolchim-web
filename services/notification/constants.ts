// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const NOTIFICATION_API = {
  NOTIFICATIONS: '/v1/notifications',
  UNREAD_COUNT: '/v1/notifications/unread-count',
  READ: (notificationId: number) => `/v1/notifications/${notificationId}/read`,
  ALL_READ: '/v1/notifications/read',
} as const;

export const NOTIFICATION_UNREAD_COUNT_REFETCH_INTERVAL_MS = 60_000;

export const NOTIFICATION_DTM_TEXT = {
  JUST_NOW: '방금',
  MINUTES_AGO: (minutes: number) => `${minutes}분 전`,
  HOURS_AGO: (hours: number) => `${hours}시간 전`,
  YESTERDAY: '어제',
  MONTH_DAY: (month: number, day: number) => `${month}월 ${day}일`,
} as const;
