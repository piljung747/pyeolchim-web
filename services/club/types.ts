import type { RecordType } from '@/services/record/types';
import type { VoteType } from '@/services/vote/types';

// 필드명은 서버 JSON 키 그대로라 임의로 개명하지 않는다
export type ClubVisibility = 'PUBLIC' | 'PRIVATE';

export type MeetingMethod = 'OFFLINE' | 'ONLINE' | 'BOTH';

export type RepeatType = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY_NTH_WEEKDAY';

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type ClubMemberRole = 'LEADER' | 'SUB_LEADER' | 'MEMBER';

export type ClubMemberMenuAction = 'assignSubLeader' | 'unassignSubLeader' | 'transferLeader' | 'removeClubMember';

export type ClubType = 'REGULAR' | 'ONE_TIME';

// 응답 마감·기록 받는 중·지난 회차는 서버가 조회 시각으로 판정한 값이라 화면이 일시로 다시 계산하지 않는다
export type MeetingStat = 'PREPARING' | 'RSVP_OPEN' | 'RSVP_CLOSED' | 'RECORD_OPEN' | 'PAST' | 'CANCELLED';

export type RsvpStat = 'ATTENDING' | 'WAITING' | 'ABSENT' | 'NO_RSVP';

export type ReminderAvailability = 'AVAILABLE' | 'REMINDER_ALREADY_SENT' | 'REMINDER_TARGET_EMPTY';

export type MeetingPeriod = 'UPCOMING' | 'PAST';

// 버튼과 문구는 이 값으로 고르고 참여 가능 여부를 화면이 다시 계산하지 않는다.
// 초대 링크에서 신청인지 바로 참여인지(버튼 글자)만 joinRequestRequired 로 고른다
export type JoinAvailability =
  | 'CLUB_MEMBER_ALREADY_EXISTS'
  | 'JOIN_REQUEST_ALREADY_EXISTS'
  | 'RECRUIT_CLOSED'
  | 'REMOVED_MEMBER_JOIN_BLOCKED'
  | 'JOIN_REQUEST_RECENTLY_REJECTED'
  | 'PENDING_JOIN_REQUEST_COUNT_EXCEEDED'
  | 'PARTICIPATING_CLUB_COUNT_EXCEEDED'
  | 'RECRUIT_CLOSED_BY_MANAGER'
  | 'CLUB_MEMBER_COUNT_EXCEEDED'
  | 'AVAILABLE';

export type ApproveAvailability = 'AVAILABLE' | 'RECRUIT_CLOSED' | 'CLUB_MEMBER_COUNT_EXCEEDED';

// 모집 마감(CLOSED)은 정원이 찼거나 모임 관리자가 모집을 닫은 것이고, 시작한 한 번 모임과 끝난 모임의 RECRUIT_CLOSED 와 다르다. 인원 수로 다시 계산하지 않는다
export type RecruitStat = 'OPEN' | 'CLOSED';

export type ClubSort = 'NEXT_MEETING' | 'NEWEST';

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
  clubType: ClubType;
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
  clubType: ClubType;
  regularSchedule: RegularScheduleResponse | null;
  maxMemberCount: number;
  leaderNickname: string | null;
  // 끝난 모임인지는 정기·한 번 모두 서버가 판정한다. 회차 일시로 다시 계산하지 않는다
  clubClosed: boolean;
  clubCloseDt: string | null;
  chatEnabled: boolean;
  // 채팅을 끈 모임에만 값이 있다
  openChatUri: string | null;
}

// 정원이 찬 것(CLUB_MEMBER_COUNT_EXCEEDED)은 모집을 닫았는지와 관계없이 앞선다
export type RecruitUpdateAvailability =
  | 'RECRUIT_CLOSED'
  | 'CLUB_MEMBER_COUNT_EXCEEDED'
  | 'REOPEN_AVAILABLE'
  | 'CLOSE_AVAILABLE';

export type ClubCloseAvailability = 'AVAILABLE' | 'MEETING_NOT_ENDED';

export interface RegularScheduleSettingResponse {
  repeatType: RepeatType;
  dayOfWeek: DayOfWeek;
  weekOfMonth: number | null;
  startTm: string;
  endTm: string;
  defaultPlace: string | null;
  nextDtList: string[];
}

export interface ClubSettingResponse {
  clubName: string;
  introduction: string | null;
  meetingMethod: MeetingMethod;
  sidoName: string | null;
  sigunguName: string | null;
  maxMemberCount: number;
  // 정원을 바꿀 때만 보는 하한이라 저장된 정원이 더 작을 수 있다. 취소되지 않은 회차가 있는 한 번 모임은 참석 수, 그 밖은 모임원 수다
  occupiedCount: number;
  visibility: ClubVisibility;
  pendingJoinRequestCount: number;
  // 비공개 모임과 끝난 모임은 null 이다
  recruitUpdateAvailability: RecruitUpdateAvailability | null;
  joinApprovalEnabled: boolean;
  joinQuestion: string | null;
  chatEnabled: boolean;
  openChatUri: string | null;
  regularSchedule: RegularScheduleSettingResponse | null;
  // 한 번 모임과 끝난 모임은 null 이다
  clubCloseAvailability: ClubCloseAvailability | null;
  // 숨기지 않은 사진이 있을 때만 참이다
  photoSelectable: boolean;
}

export type BasicInfoUpdateRequest = Pick<
  ClubRegisterRequest,
  'clubName' | 'introduction' | 'meetingMethod' | 'sidoName' | 'sigunguName' | 'maxMemberCount'
>;

export type VisibilityUpdateRequest = Pick<ClubRegisterRequest, 'visibility'>;

export interface RecruitUpdateRequest {
  recruitClosedByManager: boolean;
}

export type ChatEnabledUpdateRequest = Pick<ClubRegisterRequest, 'chatEnabled'>;

export type OpenChatUriUpdateRequest = Pick<ClubRegisterRequest, 'openChatUri'>;

export type JoinSettingUpdateRequest = Pick<ClubRegisterRequest, 'joinApprovalEnabled' | 'joinQuestion'>;

export interface ClubImageUpdateRequest {
  clubImage: ClubImage;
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
  nextMeeting: InviteNextMeetingResponse | null;
  clubType: ClubType;
  joinQuestion: string | null;
  // 로그인 조회에서 승인 대기 신청이 있을 때만 값이다
  requestDtm: string | null;
  hasJoinAnswer: boolean;
  // 공개 여부와 가입 승인 설정으로 다시 계산하지 않는다. 막힘이 풀린 사람은 승인을 끈 모임의 초대 링크에서도 신청해야 한다.
  // 초대 코드로 들어오면 신청 없이 바로 모임원이 되므로 코드 확인 응답은 늘 false 다
  joinRequestRequired: boolean;
}

// 공개 초대 응답이라 장소·링크·안내문·회차 번호를 싣지 않는다
export interface InviteNextMeetingResponse {
  startDtm: string;
  bookTitle: string;
  bookAuthor: string | null;
  bookIsbn: string | null;
  bookCoverUri: string | null;
  meetingMethod: Exclude<MeetingMethod, 'BOTH'>;
  regionName: string | null;
}

export interface InviteCodeRequest {
  inviteCode: string;
}

export interface InviteJoinResponse {
  clubId: number;
  nextMeetingId: number | null;
}

export interface InviteLinkResponse {
  inviteLinkToken: string;
}

export interface InviteCodeResponse {
  inviteCodeId: number;
  inviteCode: string;
  inviteCodeStat: InviteCodeStat;
  registerNickname: string | null;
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
  memberCount: number;
  nextMeeting: MyClubNextMeetingResponse | null;
  // nextMeeting 이 null 이고 준비 중 회차가 있을 때만 값이 있다
  preparingMeetingStartDtm: string | null;
  // 내 역할이 모임 관리자인 모임만 수이고 그 밖은 null 이다
  pendingJoinRequestCount: number | null;
  clubClosed: boolean;
}

export interface MyClubNextMeetingResponse {
  startDtm: string;
  bookTitle: string;
}

export interface UpcomingMeetingResponse {
  meetingId: number;
  meetingNo: number;
  startDtm: string;
}

export interface PresenterCandidateResponse {
  accountId: number;
  nickname: string;
  myself: boolean;
}

// nextMeetingNo 는 읽은 시각의 값이라 제목에만 쓴다. 실제 번호는 저장할 때 서버가 정한다
export interface MeetingFormResponse {
  clubType: ClubType;
  maxMemberCount: number;
  nextMeetingNo: number;
  meetingMethod: Exclude<MeetingMethod, 'BOTH'>;
  startDtm: string | null;
  endDtm: string | null;
  place: string | null;
  upcomingMeetingList: UpcomingMeetingResponse[];
  presenterCandidateList: PresenterCandidateResponse[];
}

// 일시는 모두 한국 벽시계 19자 문자열(YYYY-MM-DDTHH:mm:ss)이다
export interface MeetingRegisterRequest {
  meetingRegisterReqId: string;
  bookTitle: string;
  bookAuthor: string | null;
  bookIsbn: string | null;
  startDtm: string;
  endDtm: string;
  rsvpDeadlineDtm: string;
  meetingMethod: Exclude<MeetingMethod, 'BOTH'>;
  place: string | null;
  onlineUri: string | null;
  maxAttendeeCount: number | null;
  presenterAccountId: number | null;
  notice: string | null;
}

export interface MeetingRegisterResponse {
  meetingId: number;
}

export type MeetingUpdateRequest = Omit<MeetingRegisterRequest, 'meetingRegisterReqId'>;

export interface MeetingItemResponse {
  meetingId: number;
  meetingNo: number;
  meetingStat: MeetingStat;
  // 준비 중 회차만 null 이다
  bookTitle: string | null;
  bookCoverUri: string | null;
  startDtm: string;
  endDtm: string;
  attendeeCount: number;
  // 발제와 후기의 수다. 취소된 회차도 실제 수가 온다
  recordCount: number;
}

export interface PreparingMeetingDeleteParams {
  deleteRegularSchedule: boolean;
}

// rsvpReqSeq 는 서버가 준 nextRsvpReqSeq 를 그대로 싣는다. 참석이 될지 대기가 될지는 서버가 정한다
export interface RsvpUpdateRequest {
  rsvpStat: Exclude<RsvpStat, 'WAITING' | 'NO_RSVP'>;
  rsvpReqSeq: number;
}

export interface RsvpResponse {
  rsvpStat: RsvpStat;
  waitingNo: number | null;
  nextRsvpReqSeq: number;
}

export interface MemberRsvpResponse {
  accountId: number;
  nickname: string | null;
  myself: boolean;
  // 참석한 뒤 모임을 떠난 사람이면 null 이다
  memberRole: ClubMemberRole | null;
  rsvpStat: RsvpStat;
  waitingNo: number | null;
  nextRsvpReqSeq: number;
}

export interface RsvpOption {
  value: RsvpUpdateRequest['rsvpStat'];
  label: string;
  isSelected: boolean;
}

export interface ReminderResponse {
  reminderTargetCount: number;
}

// 장소·링크·안내문은 모임원에게만 실린다. 한 번 모임의 maxAttendeeCount 는 모임 정원이다. bookTitle 과 presenterAccountId 는 준비 중 회차만 null 이다
export interface MeetingResponse {
  meetingId: number;
  clubId: number;
  meetingNo: number;
  meetingStat: MeetingStat;
  bookTitle: string | null;
  bookAuthor: string | null;
  bookIsbn: string | null;
  bookCoverUri: string | null;
  publisherName: string | null;
  startDtm: string;
  endDtm: string;
  rsvpDeadlineDtm: string;
  meetingMethod: Exclude<MeetingMethod, 'BOTH'>;
  place: string | null;
  onlineUri: string | null;
  maxAttendeeCount: number | null;
  attendeeCount: number;
  rsvpCount: number;
  waitingCount: number;
  myRsvp: RsvpResponse;
  memberRsvpList: MemberRsvpResponse[];
  reminderAvailability: ReminderAvailability | null;
  presenterAccountId: number | null;
  presenterNickname: string | null;
  notice: string | null;
  cancelDtm: string | null;
  // 사진첩의 그 회차 묶음에 내가 볼 수 있는 장수다
  photoCount: number;
}

// 온라인 회차의 place 는 null 이다. 온라인 링크는 회차 상세만 준다
export interface MyMeetingResponse {
  meetingId: number;
  clubId: number;
  clubName: string;
  clubType: ClubType;
  meetingNo: number;
  meetingStat: Extract<MeetingStat, 'RSVP_OPEN' | 'RSVP_CLOSED'>;
  bookTitle: string;
  bookAuthor: string | null;
  bookCoverUri: string | null;
  startDtm: string;
  endDtm: string;
  rsvpDeadlineDtm: string;
  meetingMethod: Exclude<MeetingMethod, 'BOTH'>;
  place: string | null;
  attendeeCount: number;
  maxAttendeeCount: number | null;
  myRsvp: RsvpResponse;
}

export interface MyPreparingMeetingResponse {
  meetingId: number;
  clubId: number;
  clubName: string;
  meetingNo: number;
  startDtm: string;
  endDtm: string;
  rsvpDeadlineDtm: string;
}

// rsvpTargetMeetingIdList 의 순서가 응답할 회차의 순서다
export interface MyMeetingListResponse {
  rsvpTargetMeetingIdList: number[];
  upcomingMeetingList: MyMeetingResponse[];
  // 내가 모임 관리자인 모임의 회차만 온다
  preparingMeetingList: MyPreparingMeetingResponse[];
}

export type MeetingRegisterAvailability =
  | 'FIRST_REGISTER_AVAILABLE'
  | 'NEXT_REGISTER_AVAILABLE'
  | 'ONE_TIME_CLUB_MEETING_ALREADY_EXISTS'
  | 'CLUB_CLOSED';

export interface ClubHomeMemberResponse {
  accountId: number;
  nickname: string | null;
}

export interface PreparingMeetingResponse {
  startDtm: string;
  // 모임 관리자에게만 값이 있다
  meetingId: number | null;
}

export interface RecentRecordResponse {
  recordId: number;
  meetingNo: number;
  recordType: RecordType;
  bookTitle: string;
  recordDtm: string;
  nickname: string | null;
  questionCount: number;
  answerCount: number;
  commentCount: number;
}

// memberList 는 50명까지만 온다. 전체 수는 모임 조회의 memberCount 다
export interface ClubHomeResponse {
  nextMeeting: MyMeetingResponse | null;
  // nextMeeting 이 null 이고 준비 중 회차가 있을 때만 값이 있다
  preparingMeeting: PreparingMeetingResponse | null;
  meetingRegisterAvailability: MeetingRegisterAvailability;
  memberList: ClubHomeMemberResponse[];
  // 최근에 올린 순으로 3개까지 온다
  recentRecordList: RecentRecordResponse[];
  pinnedAnnouncement: PinnedAnnouncementResponse | null;
  openVoteCount: number;
  nextClosingVote: NextClosingVoteResponse | null;
  // 최근에 올린 순으로 4장까지 온다. 숨긴 사진은 모임 관리자에게도 오지 않는다
  recentPhotoList: RecentPhotoResponse[];
  photoSelectable: boolean;
}

export interface RecentPhotoResponse {
  photoId: number;
  previewFileId: string;
  nickname: string | null;
  uploadDtm: string;
}

export interface NextClosingVoteResponse {
  voteId: number;
  voteType: VoteType;
  voteQuestion: string;
  voteDeadlineDtm: string;
  memberCount: number;
  voterCount: number;
  voted: boolean;
  candidateCount: number;
}

export interface PinnedAnnouncementResponse {
  announcementId: number;
  announcementTitle: string;
  nickname: string | null;
  announcementDtm: string;
}

export interface AnnouncementResponse extends PinnedAnnouncementResponse {
  announcementText: string;
  writable: boolean;
  // 고정을 풀어도 true 다
  pinNotificationSent: boolean;
}

// announcementList 는 고정 공지를 뺀 최대 20개다. 이어 읽는 응답에도 pinnedAnnouncement 가 온다
export interface AnnouncementListResponse {
  pinnedAnnouncement: AnnouncementResponse | null;
  announcementList: AnnouncementResponse[];
  hasNext: boolean;
  announcementRegisterable: boolean;
}

export interface AnnouncementUpdateRequest {
  announcementTitle: string;
  announcementText: string;
  pinned: boolean;
}

export interface AnnouncementRegisterRequest extends AnnouncementUpdateRequest {
  announcementRegisterReqId: string;
}

export interface AnnouncementRegisterResponse {
  announcementId: number;
}

export interface BookshelfItemResponse {
  meetingId: number;
  meetingNo: number;
  startDtm: string;
  bookTitle: string;
  bookAuthor: string | null;
  bookCoverUri: string | null;
  recordCount: number;
}

// readBookCount 는 검색어와 상관없는 전체 권수다
export interface BookshelfResponse {
  readBookCount: number;
  bookshelfItemList: BookshelfItemResponse[];
}

export interface MeetingCountResponse {
  upcomingCount: number;
  pastCount: number;
  hasNotCancelledMeeting: boolean;
}

export interface BookItemResponse {
  bookTitle: string;
  bookAuthor: string | null;
  publisherName: string | null;
  publishYear: number | null;
  bookCoverUri: string | null;
  bookIsbn: string | null;
}

export interface BookSearchResponse {
  bookList: BookItemResponse[];
  hasNext: boolean;
  // 카카오가 준 전체 결과 수라 쪽마다 같다
  bookCount: number;
}

// 질의 이름이 곧 서버 질의 키다. 값이 없는 칸은 보내지 않고 서버 기본값을 쓴다
export interface ClubSearchRequest {
  query?: string;
  clubType?: ClubType;
  sidoName?: string;
  sigunguName?: string;
  online?: boolean;
  dayOfWeekList?: DayOfWeek[];
  recruitOpenOnly?: boolean;
  clubSort?: ClubSort;
  page?: number;
}

// 찾기 응답은 표지를 찾지 않아 nextMeeting.bookCoverUri 가 늘 null 이고, 추천 모임 응답은 표지를 싣는다
export interface ClubSearchItemResponse {
  clubId: number;
  clubName: string;
  clubType: ClubType;
  recruitStat: RecruitStat;
  representativeImage: ClubImage;
  regularSchedule: RegularScheduleResponse | null;
  meetingMethod: MeetingMethod;
  regionName: string | null;
  memberCount: number;
  maxMemberCount: number;
  attendeeCount: number | null;
  nextMeeting: InviteNextMeetingResponse | null;
  // 로그인한 찾기에서만 참일 수 있다. 공개 찾기는 보는 사람을 모르고, 추천 모임은 막힌 모임을 뺀다
  joinBlocked: boolean;
}

export interface ReadBookResponse {
  bookTitle: string;
  bookAuthor: string | null;
  bookCoverUri: string | null;
}

// 공개 조회와 로그인 조회가 같은 모양이다. 장소·링크·명단은 모임원에게도 싣지 않는다
export interface ClubIntroductionResponse {
  clubId: number;
  clubName: string;
  clubType: ClubType;
  visibility: ClubVisibility;
  registerDtm: string;
  introduction: string | null;
  // 모임장은 탈퇴할 수 없어서 null 은 닉네임을 조회하지 못한 것이다. toMemberNickname 을 쓰지 않는다
  leaderNickname: string | null;
  representativeImage: ClubImage;
  coverImage: ClubImage;
  regularSchedule: RegularScheduleResponse | null;
  meetingMethod: MeetingMethod;
  regionName: string | null;
  memberCount: number;
  maxMemberCount: number;
  attendeeCount: number | null;
  recruitStat: RecruitStat;
  nextMeeting: InviteNextMeetingResponse | null;
  joinQuestion: string | null;
  readBookCount: number;
  readBookList: ReadBookResponse[];
  joinAvailability: JoinAvailability;
}

// 질문이 없는 모임이면 서버가 답을 무시한다
export interface JoinRequestRegisterRequest {
  joinAnswer: string | null;
}

export interface JoinRequestItemResponse {
  joinRequestId: number;
  nickname: string | null;
  requestDtm: string;
  joinAnswer: string | null;
}

export interface JoinRequestListResponse {
  joinRequestList: JoinRequestItemResponse[];
  approveAvailability: ApproveAvailability;
}

export interface ClubMemberItemResponse {
  accountId: number;
  nickname: string | null;
  memberRole: ClubMemberRole;
  joinDtm: string;
  // 30일이 지났는지는 서버가 판정한다
  recentlyJoinedByInviteCode: boolean;
  attendedMeetingCount: number;
  myself: boolean;
}

// memberList 는 모임원 전부다. 모임원 수는 목록 길이이고 서버가 준 순서를 그대로 쓴다
export interface ClubMemberListResponse {
  maxMemberCount: number;
  memberList: ClubMemberItemResponse[];
}

export interface ClubMemberRoleUpdateRequest {
  memberRole: Exclude<ClubMemberRole, 'LEADER'>;
}

export interface RemovedMemberResponse {
  removedMemberId: number;
  nickname: string | null;
  removeDtm: string;
}

export interface MyJoinRequestResponse {
  clubId: number;
  clubName: string;
  visibility: ClubVisibility;
  clubType: ClubType;
  memberCount: number;
  regularSchedule: RegularScheduleResponse | null;
  representativeImage: ClubImage;
  nextMeeting: MyClubNextMeetingResponse | null;
  requestDtm: string;
}
