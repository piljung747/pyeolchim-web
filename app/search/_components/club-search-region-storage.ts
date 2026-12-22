import { CLUB_SEARCH_STORAGE_KEY } from '../constants';
import type { ClubSearchRegion } from '../types';

const listenerSet = new Set<() => void>();

// 같은 탭의 저장은 storage 이벤트가 오지 않으므로, 저장한 쪽이 직접 알린다
const notifyListeners = () => {
  for (const listener of listenerSet) listener();
};

export const subscribeClubSearchRegion = (listener: () => void): (() => void) => {
  listenerSet.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listenerSet.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

// 저장소를 막아 둔 브라우저는 접근만으로 예외를 던진다. 지역을 기억하지 못해도 화면은 떠야 한다
export const readClubSearchRegionSnapshot = (): string | null => {
  try {
    return window.localStorage.getItem(CLUB_SEARCH_STORAGE_KEY.REGION);
  } catch {
    return null;
  }
};

// 서버 HTML 에는 저장한 지역이 없다. 읽기 전(undefined)과 저장한 것이 없음(null)을 가른다
export const readClubSearchRegionServerSnapshot = (): undefined => undefined;

export const toStoredClubSearchRegion = (snapshot: string | null): ClubSearchRegion | null => {
  if (snapshot === null) return null;
  try {
    const stored: unknown = JSON.parse(snapshot);
    if (typeof stored !== 'object' || stored === null || !('sidoName' in stored)) return null;
    const { sidoName } = stored;
    const sigunguName = 'sigunguName' in stored ? stored.sigunguName : undefined;
    if (typeof sidoName !== 'string') return null;
    return { sidoName, sigunguName: typeof sigunguName === 'string' ? sigunguName : undefined };
  } catch {
    return null;
  }
};

// 시 · 도와 구만 저장한다. 지역 전체를 고르면 저장한 지역을 지운다
export const saveClubSearchRegion = (region: ClubSearchRegion): void => {
  try {
    if (region.sidoName === undefined) {
      window.localStorage.removeItem(CLUB_SEARCH_STORAGE_KEY.REGION);
    } else {
      window.localStorage.setItem(
        CLUB_SEARCH_STORAGE_KEY.REGION,
        JSON.stringify({ sidoName: region.sidoName, sigunguName: region.sigunguName })
      );
    }
  } catch {
    return;
  }
  notifyListeners();
};
