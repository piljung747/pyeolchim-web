// 필드명은 서버 JSON 키 그대로라 임의로 개명하지 않는다
export type ClubVisibility = 'PUBLIC' | 'PRIVATE';

export type MeetingMethod = 'OFFLINE' | 'ONLINE' | 'BOTH';

export type RepeatType = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY_NTH_WEEKDAY';

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type ClubMemberRole = 'LEADER' | 'MEMBER';

export type ClubType = 'REGULAR';

// 버튼과 문구는 이 값 하나로 고른다. 참여 가능 여부를 화면이 다시 계산하지 않는다
export type JoinAvailability =
  | 'AVAILABLE'
  | 'CLUB_MEMBER_ALREADY_EXISTS'
  | 'JOIN_APPROVAL_REQUIRED'
  | 'CLUB_MEMBER_COUNT_EXCEEDED'
  | 'PARTICIPATING_CLUB_COUNT_EXCEEDED';

export type InviteCodeStat = 'UNUSED' | 'USED' | 'EXPIRED' | 'CANCELLED';

// defaultImageId 와 fileId 가운데 정확히 하나만 값이다
export interface ClubImage {
  defaultImageId: number | null;
  fileId: string | null;
}

export type ClubImageFieldKey = 'representativeImage' | 'coverImage';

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
  myMemberRole: ClubMemberRole;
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

export interface RegularScheduleResponse {
  repeatType: RepeatType;
  dayOfWeek: DayOfWeek;
  weekOfMonth: number | null;
  startTm: string;
  endTm: string;
}

export interface ClubInviteResponse {
  clubId: number;
  clubName: string;
  introduction: string | null;
  visibility: ClubVisibility;
  joinApprovalEnabled: boolean;
  memberCount: number;
  regularSchedule: RegularScheduleResponse | null;
  leaderNickname: string;
  representativeImage: ClubImage;
  coverImage: ClubImage;
  joinAvailability: JoinAvailability;
}

export interface InviteCodeRequest {
  inviteCode: string;
}

export interface InviteJoinResponse {
  clubId: number;
}

export interface InviteLinkResponse {
  inviteLinkToken: string;
}

export interface InviteCodeResponse {
  inviteCodeId: number;
  inviteCode: string;
  inviteCodeStat: InviteCodeStat;
  registerNickname: string;
  expiresInDays: number | null;
  useNickname: string | null;
  useDtm: string | null;
  endDtm: string | null;
}

export interface InviteCodeListResponse {
  unusedInviteCodeCount: number;
  maxUnusedInviteCodeCount: number;
  unusedInviteCodeList: InviteCodeResponse[];
  usedInviteCodeList: InviteCodeResponse[];
  endedInviteCodeList: InviteCodeResponse[];
}

export interface InviteCodeCancelParams {
  clubId: number;
  inviteCodeId: number;
}

export interface MyClubResponse {
  clubId: number;
  clubName: string;
  visibility: ClubVisibility;
  clubType: ClubType;
  myMemberRole: ClubMemberRole;
  regularSchedule: RegularScheduleResponse | null;
  representativeImage: ClubImage;
}
