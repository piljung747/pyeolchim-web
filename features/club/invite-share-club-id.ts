// 모임 만들기 직후 한 번만 공유 팝업을 열려는 신호라, 새로고침·뒤로 가기에서 다시 뜨지 않게 주소나 탭 저장소가 아닌 메모리에 둔다
let inviteShareClubId: number | null = null;

export const saveInviteShareClubId = (clubId: number): void => {
  inviteShareClubId = clubId;
};

export const readInviteShareClubId = (): number | null => inviteShareClubId;

export const clearInviteShareClubId = (): void => {
  inviteShareClubId = null;
};
