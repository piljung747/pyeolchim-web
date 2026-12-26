interface ClubSearchKeyParams {
  query?: string;
  clubType?: string;
  sidoName?: string;
  sigunguName?: string;
  online?: boolean;
  dayOfWeekList?: readonly string[];
  recruitOpenOnly?: boolean;
  clubSort?: string;
  page?: number;
}

// 훅·화면에 배열 리터럴을 쓰면 invalidate 대상이 어긋나므로 쿼리 키는 여기서만 만든다 — 여는 줄은 /new-fe-domain 의 앵커다
export const queryKeys = {
  club: {
    all: ['club'] as const,
    byIdRoot: () => [...queryKeys.club.all, 'byId'] as const,
    byId: (clubId: number) => [...queryKeys.club.byIdRoot(), clubId] as const,
    myParticipation: () => [...queryKeys.club.all, 'me', 'participation'] as const,
    myClubs: () => [...queryKeys.club.all, 'me', 'clubs'] as const,
    myMeetings: () => [...queryKeys.club.all, 'me', 'meetings'] as const,
    clubHomeRoot: () => [...queryKeys.club.all, 'clubHome'] as const,
    clubHome: (clubId: number) => [...queryKeys.club.clubHomeRoot(), clubId] as const,
    regions: () => [...queryKeys.club.all, 'regions'] as const,
    regularScheduleNextDtsRoot: () => [...queryKeys.club.all, 'regularScheduleNextDts'] as const,
    regularScheduleNextDts: (params: { repeatType: string; dayOfWeek: string; weekOfMonth: number | null }) =>
      [...queryKeys.club.regularScheduleNextDtsRoot(), params] as const,
    inviteLinkRoot: () => [...queryKeys.club.all, 'inviteLink'] as const,
    inviteLink: (clubId: number) => [...queryKeys.club.inviteLinkRoot(), clubId] as const,
    inviteCodesRoot: () => [...queryKeys.club.all, 'inviteCodes'] as const,
    inviteCodes: (clubId: number) => [...queryKeys.club.inviteCodesRoot(), clubId] as const,
    publicInviteRoot: () => [...queryKeys.club.all, 'publicInvite'] as const,
    publicInvite: (inviteLinkToken: string) => [...queryKeys.club.publicInviteRoot(), inviteLinkToken] as const,
    inviteRoot: () => [...queryKeys.club.all, 'invite'] as const,
    invite: (inviteLinkToken: string) => [...queryKeys.club.inviteRoot(), inviteLinkToken] as const,
    meetingFormRoot: () => [...queryKeys.club.all, 'meetingForm'] as const,
    meetingForm: (clubId: number) => [...queryKeys.club.meetingFormRoot(), clubId] as const,
    // 회차 개수는 목록과 같은 때 바뀌므로 목록 뿌리 아래에 두어 한 번에 무효화한다
    meetingsRoot: (clubId: number) => [...queryKeys.club.all, 'meetings', clubId] as const,
    meetings: (clubId: number, meetingPeriod: string) =>
      [...queryKeys.club.meetingsRoot(clubId), 'list', meetingPeriod] as const,
    meetingCount: (clubId: number) => [...queryKeys.club.meetingsRoot(clubId), 'count'] as const,
    meetingRoot: () => [...queryKeys.club.all, 'meeting'] as const,
    meeting: (clubId: number, meetingId: number) => [...queryKeys.club.meetingRoot(), clubId, meetingId] as const,
    booksRoot: () => [...queryKeys.club.all, 'books'] as const,
    books: (query: string) => [...queryKeys.club.booksRoot(), query] as const,
    publicSearchRoot: () => [...queryKeys.club.all, 'publicSearch'] as const,
    publicSearch: (params: ClubSearchKeyParams) => [...queryKeys.club.publicSearchRoot(), params] as const,
    // 로그인 찾기는 막힘 표시가 보는 사람마다 달라서 공개 찾기와 캐시를 나눈다
    searchRoot: () => [...queryKeys.club.all, 'search'] as const,
    search: (params: ClubSearchKeyParams) => [...queryKeys.club.searchRoot(), params] as const,
    publicIntroductionRoot: () => [...queryKeys.club.all, 'publicIntroduction'] as const,
    publicIntroduction: (clubId: number) => [...queryKeys.club.publicIntroductionRoot(), clubId] as const,
    introductionRoot: () => [...queryKeys.club.all, 'introduction'] as const,
    introduction: (clubId: number) => [...queryKeys.club.introductionRoot(), clubId] as const,
    joinRequestsRoot: () => [...queryKeys.club.all, 'joinRequests'] as const,
    joinRequests: (clubId: number) => [...queryKeys.club.joinRequestsRoot(), clubId] as const,
    clubMembersRoot: () => [...queryKeys.club.all, 'clubMembers'] as const,
    clubMembers: (clubId: number) => [...queryKeys.club.clubMembersRoot(), clubId] as const,
    clubSettingRoot: () => [...queryKeys.club.all, 'clubSetting'] as const,
    clubSetting: (clubId: number) => [...queryKeys.club.clubSettingRoot(), clubId] as const,
    removedMembersRoot: () => [...queryKeys.club.all, 'removedMembers'] as const,
    removedMembers: (clubId: number) => [...queryKeys.club.removedMembersRoot(), clubId] as const,
    myJoinRequests: () => [...queryKeys.club.all, 'me', 'joinRequests'] as const,
    recommendedClubs: () => [...queryKeys.club.all, 'recommended'] as const,
    announcementsRoot: () => [...queryKeys.club.all, 'announcements'] as const,
    announcements: (clubId: number) => [...queryKeys.club.announcementsRoot(), clubId] as const,
    bookshelfRoot: (clubId: number) => [...queryKeys.club.all, 'bookshelf', clubId] as const,
    bookshelf: (clubId: number, query: string) => [...queryKeys.club.bookshelfRoot(clubId), query] as const,
  },
  record: {
    all: ['record'] as const,
    // 모임을 나가거나 모임이 끝나면 그 모임의 기록 조회를 한 번에 지우거나 다시 받으므로 모임을 앞에 둔다
    clubRoot: (clubId: number) => [...queryKeys.record.all, clubId] as const,
    listRoot: (clubId: number) => [...queryKeys.record.clubRoot(clubId), 'list'] as const,
    list: (clubId: number, meetingId: number) => [...queryKeys.record.listRoot(clubId), meetingId] as const,
    byId: (clubId: number, recordId: number) => [...queryKeys.record.clubRoot(clubId), 'byId', recordId] as const,
    comments: (clubId: number, recordId: number) =>
      [...queryKeys.record.clubRoot(clubId), 'comments', recordId] as const,
    meetingNoteRoot: (clubId: number) => [...queryKeys.record.clubRoot(clubId), 'meetingNote'] as const,
    meetingNote: (clubId: number, meetingId: number) =>
      [...queryKeys.record.meetingNoteRoot(clubId), meetingId] as const,
    // 내 기록·통계·책 기록은 모임을 넘어 모은 값이라 모임 뿌리에 둘 수 없고, 내 글이 바뀌면 함께 무효화한다
    myRoot: () => [...queryKeys.record.all, 'me'] as const,
    myRecords: (params: { clubId?: number }) => [...queryKeys.record.myRoot(), 'records', params] as const,
    myRecordSummary: () => [...queryKeys.record.myRoot(), 'recordSummary'] as const,
    readingStatistics: (year: number) => [...queryKeys.record.myRoot(), 'readingStatistics', year] as const,
    bookRecord: (meetingId: number) => [...queryKeys.record.myRoot(), 'bookRecord', meetingId] as const,
    leftClubRecord: (recordId: number) => [...queryKeys.record.myRoot(), 'leftClubRecord', recordId] as const,
  },
  vote: {
    all: ['vote'] as const,
    // 모임원 수와 할 수 있는 일은 모임의 투표 전부에서 함께 바뀌므로 모임을 앞에 둔다
    clubRoot: (clubId: number) => [...queryKeys.vote.all, clubId] as const,
    list: (clubId: number) => [...queryKeys.vote.clubRoot(clubId), 'list'] as const,
    byId: (clubId: number, voteId: number) => [...queryKeys.vote.clubRoot(clubId), 'byId', voteId] as const,
  },
  photo: {
    all: ['photo'] as const,
    clubRoot: (clubId: number) => [...queryKeys.photo.all, clubId] as const,
    album: (clubId: number) => [...queryKeys.photo.clubRoot(clubId), 'album'] as const,
    form: (clubId: number) => [...queryKeys.photo.clubRoot(clubId), 'form'] as const,
    // 모임 뿌리 아래에 두면 사진첩을 무효화할 때마다 보이는 그림을 모두 다시 받는다
    fileRoot: () => [...queryKeys.photo.all, 'file'] as const,
    file: (fileId: string) => [...queryKeys.photo.fileRoot(), fileId] as const,
    thumbnailRoot: () => [...queryKeys.photo.all, 'thumbnail'] as const,
    thumbnail: (previewFileId: string) => [...queryKeys.photo.thumbnailRoot(), previewFileId] as const,
  },
  chat: {
    all: ['chat'] as const,
    clubRoot: (clubId: number) => [...queryKeys.chat.all, clubId] as const,
    byClubId: (clubId: number) => [...queryKeys.chat.clubRoot(clubId), 'byClubId'] as const,
    managerChat: (clubId: number) => [...queryKeys.chat.clubRoot(clubId), 'managerChat'] as const,
    // 모든 모임의 수를 한 번에 받아 모임 뿌리에 둘 수 없으므로, 모임 하나를 무효화할 때 따로 넣는다
    unreadCounts: () => [...queryKeys.chat.all, 'unreadCounts'] as const,
  },
  notification: {
    all: ['notification'] as const,
    list: () => [...queryKeys.notification.all, 'list'] as const,
    unreadCount: () => [...queryKeys.notification.all, 'unreadCount'] as const,
  },
  session: {
    all: ['session'] as const,
    me: () => [...queryKeys.session.all, 'me'] as const,
  },
  account: {
    all: ['account'] as const,
    me: () => [...queryKeys.account.all, 'me'] as const,
    profileImage: () => [...queryKeys.account.all, 'profileImage'] as const,
  },
  serviceNotice: {
    all: ['serviceNotice'] as const,
    list: (params: { page?: number; serviceNoticeId?: number }) =>
      [...queryKeys.serviceNotice.all, 'list', params] as const,
    important: () => [...queryKeys.serviceNotice.all, 'important'] as const,
  },
  terms: {
    all: ['terms'] as const,
    versions: (termsType: string) => [...queryKeys.terms.all, 'versions', termsType] as const,
    version: (termsVersionId: number | null) => [...queryKeys.terms.all, 'version', termsVersionId] as const,
  },
  inquiry: {
    all: ['inquiry'] as const,
    list: () => [...queryKeys.inquiry.all, 'list'] as const,
  },
} as const;
