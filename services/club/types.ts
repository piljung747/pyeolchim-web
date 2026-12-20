// 필드명은 서버 JSON 키 그대로라 임의로 개명하지 않는다
export type ClubVisibility = 'PUBLIC' | 'PRIVATE';

export type MeetingMethod = 'OFFLINE' | 'ONLINE' | 'BOTH';

export type RepeatType = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY_NTH_WEEKDAY';

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

// defaultImageId 와 fileId 가운데 정확히 하나만 값이다
export interface ClubImage {
  defaultImageId: number | null;
  fileId: string | null;
}

export interface RegularScheduleRequest {
  repeatType: RepeatType;
  dayOfWeek: DayOfWeek;
  weekOfMonth: number | null;
  startTm: string;
  endTm: string;
  defaultPlace: string | null;
}

export interface ClubRegisterRequest {
  clubRegisterReqId: string;
  visibility: ClubVisibility;
  clubName: string;
  introduction: string | null;
  meetingMethod: MeetingMethod;
  sidoName: string | null;
  sigunguName: string | null;
  maxMemberCount: number;
  joinApprovalEnabled: boolean;
  joinQuestion: string | null;
  chatEnabled: boolean;
  openChatUri: string | null;
  regularSchedule: RegularScheduleRequest | null;
  representativeImage: ClubImage;
  coverImage: ClubImage;
}

export interface ClubRegisterResponse {
  clubId: number;
}

export interface ClubResponse {
  clubId: number;
  clubName: string;
  visibility: ClubVisibility;
  memberCount: number;
  representativeImage: ClubImage;
  coverImage: ClubImage;
}

export interface ClubParticipationResponse {
  participatingClubCount: number;
  maxParticipatingClubCount: number;
}

export interface RegionResponse {
  sidoName: string;
  sigunguNameList: string[];
}

export interface RegularScheduleNextDtParams {
  repeatType: RepeatType;
  dayOfWeek: DayOfWeek;
  weekOfMonth: number | null;
}

export interface RegularScheduleNextDtResponse {
  nextDtList: string[];
}
