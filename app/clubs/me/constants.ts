export const MY_CLUBS_TEXT = {
  TITLE: '내 모임',
  PARTICIPATING_CLUB_COUNT: (participatingClubCount: number, maxParticipatingClubCount: number) =>
    `${participatingClubCount}/${maxParticipatingClubCount}`,
  INVITE_CODE_JOIN: '코드로 참여',
  CLUB_REGISTER: '모임 만들기',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: (maxParticipatingClubCount: number) =>
    `모임은 ${maxParticipatingClubCount}개까지 참여할 수 있어요`,
  TAB_PARTICIPATING: (count: number) => `참여 중 ${count}`,
  TAB_JOIN_REQUESTED: (count: number | null) => (count === null ? '신청 중' : `신청 중 ${count}`),
  TAB_ENDED: (count: number) => `끝난 모임 ${count}`,
  EMPTY_PARTICIPATING: '아직 참여한 모임이 없어요',
  EMPTY_PARTICIPATING_GUIDE: '찾기에서 같이 읽을 모임을 골라 보세요',
  EMPTY_JOIN_REQUESTED: '기다리는 신청이 없어요',
  EMPTY_ENDED: '끝난 모임이 없어요',
  INVITE_CODE_GUIDE: '초대 코드를 받았다면',
  NEXT_MEETING: (dtText: string, bookTitle: string) => `다음 모임 ${dtText} · ${bookTitle}`,
  BOOK_PREPARING: '책 준비 중',
  PENDING_JOIN_REQUEST_COUNT: (pendingJoinRequestCount: number) => `신청 ${pendingJoinRequestCount}`,
  JOIN_REQUEST_WAITING_APPROVAL: '승인 대기',
  JOIN_REQUEST_DT: (dtText: string) => `${dtText} 신청 · 7일 안에 결과를 알려 드려요`,
  JOIN_REQUEST_CANCEL: '신청 취소',
} as const;
