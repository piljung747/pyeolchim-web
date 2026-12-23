import { CLUB_ERROR_CODE, type JoinAvailability } from '@/services/club';

export const INVITE_TEXT = {
  LOGO: '펼침',
  LINK_CHANGED: '초대 링크가 바뀌었어요. 모임장에게 새 링크를 받아 주세요',
  COVER_IMAGE: '커버 이미지',
  INVITED_BY: (leaderNickname: string) => `${leaderNickname}님이 초대했어요`,
  MEMBER_COUNT: (memberCount: number) => `모임원 ${memberCount.toLocaleString('ko-KR')}명`,
  NEXT_MEETING: '다음 모임',
  NO_NEXT_MEETING: '아직 잡힌 회차가 없어요',
  JOIN_BY_LINK: '참여하기',
  JOIN_BY_CODE: '바로 참여하기',
  JOINED: (clubName: string) => `${clubName}에 들어왔어요`,
  JOIN_REQUEST: '참여 신청',
  JOIN_REQUEST_WAITING_APPROVAL: '승인을 기다리고 있어요. 승인되면 알려 드릴게요.',
  JOIN_REQUEST_DTM: (dtText: string, tmText: string, hasJoinAnswer: boolean) =>
    `${dtText} ${tmText} 신청${hasJoinAnswer ? ' · 신청 질문에 답했어요' : ''}`,
  JOIN_REQUEST_CANCEL: '신청 취소',
  REMOVED_MEMBER_JOIN_BLOCKED: '이 모임에는 다시 신청할 수 없어요',
  JOIN_REQUEST_RECENTLY_REJECTED: '이번에는 함께하기 어려워요',
  PENDING_JOIN_REQUEST_COUNT_EXCEEDED: '신청은 5개까지 할 수 있어요',
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요. 모임장에게 문의해 주세요',
  RECRUIT_CLOSED: '모집이 마감됐어요',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: (maxParticipatingClubCount: number) =>
    `모임은 ${maxParticipatingClubCount}개까지 참여할 수 있어요`,
} as const;

// 조회 뒤에 상태가 바뀌어 참여가 거절되면 조회 응답의 joinAvailability 와 같은 갈래로 그린다
export const JOIN_ERROR_JOIN_AVAILABILITY: Readonly<Partial<Record<string, JoinAvailability>>> = {
  [CLUB_ERROR_CODE.CLUB_MEMBER_ALREADY_EXISTS]: 'CLUB_MEMBER_ALREADY_EXISTS',
  [CLUB_ERROR_CODE.PARTICIPATING_CLUB_COUNT_EXCEEDED]: 'PARTICIPATING_CLUB_COUNT_EXCEEDED',
  [CLUB_ERROR_CODE.CLUB_MEMBER_COUNT_EXCEEDED]: 'CLUB_MEMBER_COUNT_EXCEEDED',
  [CLUB_ERROR_CODE.RECRUIT_CLOSED]: 'RECRUIT_CLOSED',
  [CLUB_ERROR_CODE.REMOVED_MEMBER_JOIN_BLOCKED]: 'REMOVED_MEMBER_JOIN_BLOCKED',
};
