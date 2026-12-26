import { z } from 'zod';

import { HOME_STORAGE_KEY } from '../constants';

// 저장소 값은 사용자가 고칠 수 있어서 쓰기 전에 모양을 확인한다
const closedServiceNoticeIdListSchema = z.array(z.number());

// 저장소를 막아 둔 브라우저는 접근만으로 예외를 던진다. 닫은 공지를 기억하지 못해도 화면은 떠야 한다
export const readClosedServiceNoticeIdList = (): number[] => {
  try {
    const stored = window.localStorage.getItem(HOME_STORAGE_KEY.CLOSED_SERVICE_NOTICE_ID_LIST);
    return stored === null ? [] : (closedServiceNoticeIdListSchema.safeParse(JSON.parse(stored)).data ?? []);
  } catch {
    return [];
  }
};

export const saveClosedServiceNoticeIdList = (closedServiceNoticeIdList: number[]): void => {
  try {
    window.localStorage.setItem(
      HOME_STORAGE_KEY.CLOSED_SERVICE_NOTICE_ID_LIST,
      JSON.stringify(closedServiceNoticeIdList)
    );
  } catch {
    return;
  }
};
