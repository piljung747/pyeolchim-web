export const CLUB_MEMBERS_TEXT = {
  MEMBER_COUNT: (memberCount: number, maxMemberCount: number | null) =>
    maxMemberCount === null ? `모임원 ${memberCount}` : `모임원 ${memberCount}/${maxMemberCount}`,
  INVITE: '초대하기',
} as const;

export const JOIN_REQUEST_SECTION_TEXT = {
  TITLE: (joinRequestCount: number) => `참여 신청 ${joinRequestCount}`,
  AUTO_REJECT_GUIDE: '7일 안에 처리하지 않으면 자동으로 거절돼요',
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요',
  EMPTY: '기다리는 신청이 없어요',
  REQUEST_DT: (dtText: string) => `${dtText} 신청`,
  INFO_SEPARATOR: ' · ',
  JOIN_ANSWER_SHOW: '신청 답 보기',
  JOIN_ANSWER_HIDE: '신청 답 접기',
  JOIN_QUESTION: (joinQuestion: string) => `Q. ${joinQuestion}`,
  REJECT: '거절',
  APPROVE: '승인',
  APPROVED: (nickname: string) => `${nickname}님을 승인했어요`,
  REJECTED: (nickname: string) => `${nickname}님의 신청을 거절했어요`,
  ALREADY_PROCESSED: '이미 처리된 신청이에요',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: '이 신청자는 이미 모임 10개에 참여하고 있어요',
} as const;
