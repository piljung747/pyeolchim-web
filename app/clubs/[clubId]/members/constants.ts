import type { ClubMemberMenuAction } from '@/services/club';

export const VISIBLE_CLUB_MEMBER_COUNT = 6;

export const CLUB_MEMBERS_TEXT = {
  MEMBER_COUNT: (memberCount: number, maxMemberCount: number | null) =>
    maxMemberCount === null ? `모임원 ${memberCount}` : `모임원 ${memberCount}/${maxMemberCount}`,
  INVITE: '초대하기',
  NICKNAME_HEADER: '이름',
  MEMBER_ROLE_HEADER: '역할',
  JOIN_DT_HEADER: '가입일',
  ATTENDED_MEETING_COUNT_HEADER: '참석',
  MENU_HEADER: '관리',
  MY_NICKNAME: (nickname: string) => `${nickname} (나)`,
  JOIN_DT: (year: string, dtText: string) => `${year}년 ${dtText}`,
  RECENTLY_JOINED_BY_INVITE_CODE: ' · 코드로 들어옴',
  ATTENDED_MEETING_COUNT: (attendedMeetingCount: number) => `${attendedMeetingCount}회`,
  JOIN_DT_MOBILE_PREFIX: '가입 ',
  ATTENDED_MEETING_COUNT_MOBILE_PREFIX: ' · 참석 ',
  MORE: (hiddenMemberCount: number) => `모임원 ${hiddenMemberCount}명 더 보기`,
  MENU_LABEL: (nickname: string) => `${nickname} 관리 메뉴`,
  MENU_ACTION: {
    assignSubLeader: '부모임장으로 지정',
    unassignSubLeader: '부모임장 해제',
    transferLeader: '모임장 넘기기',
    removeClubMember: '내보내기',
  } satisfies Record<ClubMemberMenuAction, string>,
  SUB_LEADER_ASSIGNED: (nickname: string) => `${nickname}님을 부모임장으로 지정했어요`,
  SUB_LEADER_UNASSIGNED: (nickname: string) => `${nickname}님의 부모임장을 해제했어요`,
  CLUB_MEMBER_NOT_FOUND: '모임에 없는 모임원이에요',
} as const;

export const CLUB_MEMBER_REMOVE_ALERT_TEXT = {
  TITLE: (nickname: string) => `${nickname}님을 내보낼까요?`,
  DESCRIPTION: '남긴 기록은 그대로 있어요.\n다시 받기 전까지 이 모임에 다시 신청할 수 없어요.',
  BACK: '돌아가기',
  CONFIRM: '내보내기',
  REMOVED: (nickname: string) => `${nickname}님을 내보냈어요`,
  ALREADY_LEFT: '이미 모임을 나간 사람이에요',
} as const;

export const LEADER_TRANSFER_ALERT_TEXT = {
  TITLE: (nickname: string) => `${nickname}님에게 모임장을 넘길까요?`,
  DESCRIPTION: '나는 부모임장이 돼요.',
  BACK: '돌아가기',
  CONFIRM: '넘기기',
  TRANSFERRED: (nickname: string) => `${nickname}님이 모임장이 됐어요`,
} as const;

export const REMOVED_MEMBER_SECTION_TEXT = {
  TITLE: (removedMemberCount: number) => `내보낸 사람 ${removedMemberCount}`,
  CLUB_MANAGER_ONLY: '모임 관리자에게만 보여요',
  REMOVE_DT: (dtText: string) => `${dtText} 내보냄`,
  RELEASE: '다시 받을 수 있게',
  RELEASE_LABEL: (nickname: string) => `${nickname} 다시 받을 수 있게`,
  RELEASE_GUIDE: '다시 받을 수 있게 하면 그 사람이 다시 신청할 수 있어요. 신청하면 늘 승인 대기예요',
  RELEASED: (nickname: string) => `${nickname}님이 다시 신청할 수 있어요`,
  ALREADY_RELEASED: '이미 다시 받을 수 있게 했어요',
} as const;

export const JOIN_REQUEST_SECTION_TEXT = {
  TITLE: (joinRequestCount: number) => `참여 신청 ${joinRequestCount}`,
  AUTO_REJECT_GUIDE: '7일 안에 처리하지 않으면 자동으로 거절돼요',
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요',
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
