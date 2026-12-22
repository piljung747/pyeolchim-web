import { HOME_STORAGE_KEY, UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST } from '../constants';
import type { UpcomingMeetingViewType } from '../types';

const DEFAULT_VIEW_TYPE: UpcomingMeetingViewType = 'list';

// 저장소를 막아 둔 브라우저는 접근만으로 예외를 던진다. 보기를 기억하지 못해도 화면은 떠야 한다
export const readUpcomingMeetingViewType = (): UpcomingMeetingViewType => {
  try {
    const stored = window.localStorage.getItem(HOME_STORAGE_KEY.UPCOMING_MEETING_VIEW_TYPE);
    return UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST.find(({ value }) => value === stored)?.value ?? DEFAULT_VIEW_TYPE;
  } catch {
    return DEFAULT_VIEW_TYPE;
  }
};

export const saveUpcomingMeetingViewType = (viewType: UpcomingMeetingViewType): void => {
  try {
    window.localStorage.setItem(HOME_STORAGE_KEY.UPCOMING_MEETING_VIEW_TYPE, viewType);
  } catch {
    return;
  }
};
