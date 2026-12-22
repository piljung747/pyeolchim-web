export const MY_CLUBS_TEXT = {
  TITLE: '내 모임',
  PARTICIPATING_CLUB_COUNT: (participatingClubCount: number, maxParticipatingClubCount: number) =>
    `${participatingClubCount}/${maxParticipatingClubCount}`,
  INVITE_CODE_JOIN: '코드로 참여',
  CLUB_REGISTER: '모임 만들기',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: (maxParticipatingClubCount: number) =>
    `모임은 ${maxParticipatingClubCount}개까지 참여할 수 있어요`,
  TAB_PARTICIPATING: (count: number) => `참여 중 ${count}`,
  TAB_JOIN_REQUESTED: (count: number) => `신청 중 ${count}`,
  TAB_ENDED: (count: number) => `끝난 모임 ${count}`,
  EMPTY_PARTICIPATING: '아직 참여한 모임이 없어요',
  EMPTY_JOIN_REQUESTED: '기다리는 신청이 없어요',
  EMPTY_ENDED: '끝난 모임이 없어요',
  INVITE_CODE_GUIDE: '초대 코드를 받았다면',
  NEXT_MEETING: (dtText: string, bookTitle: string) => `다음 모임 ${dtText} · ${bookTitle}`,
} as const;
