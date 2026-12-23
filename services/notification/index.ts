import { ROUTES } from '@/constants/routes';
import { httpClient, type ApiResponse } from '@/shared/api';
import { addMinutesToDtm, getMinutesBetweenDtms } from '@/shared/lib/kst-dtm';

import { NOTIFICATION_API, NOTIFICATION_DTM_TEXT } from './constants';
import type { NotificationListResponse, NotificationScreenType, NotificationUnreadCountResponse } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

// 봉투는 여기서 벗긴다. 훅과 화면은 data 만 본다
export const getNotifications = async (lastNotificationId?: number): Promise<NotificationListResponse> => {
  const response = await httpClient.get<ApiResponse<NotificationListResponse>>(NOTIFICATION_API.NOTIFICATIONS, {
    params: { lastNotificationId },
  });
  return response.data;
};

export const getNotificationUnreadCount = async (): Promise<NotificationUnreadCountResponse> => {
  const response = await httpClient.get<ApiResponse<NotificationUnreadCountResponse>>(NOTIFICATION_API.UNREAD_COUNT);
  return response.data;
};

export const markNotificationRead = async (notificationId: number): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(NOTIFICATION_API.READ(notificationId));
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(NOTIFICATION_API.ALL_READ);
};

// 기록 쓰기 화면이 생기기 전까지는 회차 상세로 보낸다. NONE 은 비공개 모임의 거절처럼 열어 볼 화면이 없는 알림이라 읽음만 한다
const NOTIFICATION_ROUTE: Readonly<
  Record<NotificationScreenType, (clubId: number, meetingId: number | null) => string | null>
> = {
  MEETING: (clubId, meetingId) => (meetingId === null ? null : ROUTES.MEETING(clubId, meetingId)),
  MEETING_LIST: (clubId) => ROUTES.MEETINGS(clubId),
  MEETING_UPDATE: (clubId, meetingId) => (meetingId === null ? null : ROUTES.MEETING_UPDATE(clubId, meetingId)),
  MEETING_RECORD: (clubId, meetingId) => (meetingId === null ? null : ROUTES.MEETING(clubId, meetingId)),
  CLUB_MEMBER: (clubId) => ROUTES.CLUB_MEMBERS(clubId),
  CLUB_HOME: (clubId) => ROUTES.CLUB_HOME(clubId),
  CLUB_INTRODUCTION: (clubId) => ROUTES.CLUB_INTRODUCTION(clubId),
  CLUB_SEARCH: () => ROUTES.CLUB_SEARCH,
  CLUB_SETTING: (clubId) => ROUTES.CLUB_SETTING(clubId),
  MY_CLUB: () => ROUTES.MY_CLUBS,
  NONE: () => null,
};

const isNotificationScreenType = (screenType: string): screenType is NotificationScreenType =>
  Object.hasOwn(NOTIFICATION_ROUTE, screenType);

// 서버가 나중에 더한 화면 값이 이 화면에 오면 이동하지 않고 읽음만 한다
export const resolveNotificationRoute = (
  screenType: string,
  clubId: number | null,
  meetingId: number | null
): string | null => {
  if (clubId === null || !isNotificationScreenType(screenType)) return null;
  return NOTIFICATION_ROUTE[screenType](clubId, meetingId);
};

// Date 로 읽으면 브라우저 시간대만큼 밀려서 서버와 같은 한국 벽시계 문자열끼리 계산한다. now 는 getKstNow() 값이다
export const toNotificationDtmText = (notificationDtm: string, now: string): string => {
  const minutes = getMinutesBetweenDtms(notificationDtm, now);
  if (minutes < 1) return NOTIFICATION_DTM_TEXT.JUST_NOW;
  if (minutes < MINUTES_PER_HOUR) return NOTIFICATION_DTM_TEXT.MINUTES_AGO(minutes);
  if (minutes < MINUTES_PER_DAY) return NOTIFICATION_DTM_TEXT.HOURS_AGO(Math.floor(minutes / MINUTES_PER_HOUR));
  if (notificationDtm.slice(0, 10) === addMinutesToDtm(now, -MINUTES_PER_DAY).slice(0, 10)) {
    return NOTIFICATION_DTM_TEXT.YESTERDAY;
  }
  const [, month, day] = notificationDtm.slice(0, 10).split('-').map(Number);
  return NOTIFICATION_DTM_TEXT.MONTH_DAY(month, day);
};
