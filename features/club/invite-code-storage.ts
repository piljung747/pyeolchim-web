import { INVITE_STORAGE_KEY } from './constants';

// 저장소를 막아 둔 브라우저는 접근만으로 예외를 던진다. 코드를 못 넘기면 초대 페이지가 내 모임으로 물러나는 것이 화면을 멈추는 것보다 낫다
export const saveInviteCode = (inviteCode: string): void => {
  try {
    window.sessionStorage.setItem(INVITE_STORAGE_KEY.INVITE_CODE, inviteCode);
  } catch {
    return;
  }
};

export const readInviteCode = (): string | null => {
  try {
    return window.sessionStorage.getItem(INVITE_STORAGE_KEY.INVITE_CODE);
  } catch {
    return null;
  }
};

export const clearInviteCode = (): void => {
  try {
    window.sessionStorage.removeItem(INVITE_STORAGE_KEY.INVITE_CODE);
  } catch {
    return;
  }
};
