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
  JOIN_APPROVAL_REQUIRED: '이 모임은 모임 관리자의 승인이 필요해요. 신청은 곧 열려요',
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요. 모임장에게 문의해 주세요',
  RECRUIT_CLOSED: '모집이 마감됐어요',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: (maxParticipatingClubCount: number) =>
    `모임은 ${maxParticipatingClubCount}개까지 참여할 수 있어요`,
} as const;

// 조회 뒤에 상태가 바뀌어 참여가 거절되면 조회 응답의 joinAvailability 와 같은 갈래로 그린다
export const JOIN_ERROR_JOIN_AVAILABILITY: Readonly<Partial<Record<string, JoinAvailability>>> = {
  [CLUB_ERROR_CODE.CLUB_MEMBER_ALREADY_EXISTS]: 'CLUB_MEMBER_ALREADY_EXISTS',
  [CLUB_ERROR_CODE.JOIN_APPROVAL_REQUIRED]: 'JOIN_APPROVAL_REQUIRED',
  [CLUB_ERROR_CODE.PARTICIPATING_CLUB_COUNT_EXCEEDED]: 'PARTICIPATING_CLUB_COUNT_EXCEEDED',
  [CLUB_ERROR_CODE.CLUB_MEMBER_COUNT_EXCEEDED]: 'CLUB_MEMBER_COUNT_EXCEEDED',
  [CLUB_ERROR_CODE.RECRUIT_CLOSED]: 'RECRUIT_CLOSED',
};
