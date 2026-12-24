import type { ClubImage } from '@/services/club';

export type NotificationScreenType =
  | 'MEETING'
  | 'MEETING_LIST'
  | 'MEETING_UPDATE'
  | 'MEETING_RECORD'
  | 'RECORD'
  | 'CLUB_MEMBER'
  | 'CLUB_HOME'
  | 'CLUB_INTRODUCTION'
  | 'CLUB_SEARCH'
  | 'CLUB_SETTING'
  | 'CLUB_ANNOUNCEMENT'
  | 'VOTE'
  | 'CLUB_PHOTO'
  | 'MY_CLUB'
  | 'NONE';

export interface NotificationResponse {
  notificationId: number;
  notificationType: string;
  notificationText: string;
  // 서버가 나중에 더한 값이 이 화면에 올 수 있어서 NotificationScreenType 으로 좁히지 않는다
  screenType: string;
  clubId: number | null;
  meetingId: number | null;
  // screenType 이 RECORD 일 때만 값이 있다
  recordId: number | null;
  // screenType 이 VOTE 일 때만 값이 있다
  voteId: number | null;
  clubName: string | null;
  representativeImage: ClubImage | null;
  notificationDtm: string;
  read: boolean;
}

export interface NotificationListResponse {
  notificationList: NotificationResponse[];
  hasNext: boolean;
}

export interface NotificationUnreadCountResponse {
  unreadCount: number;
}
