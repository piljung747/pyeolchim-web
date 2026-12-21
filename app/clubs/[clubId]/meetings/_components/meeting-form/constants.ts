import {
  MANUAL_BOOK_AUTHOR_MAX_LENGTH,
  MANUAL_BOOK_TITLE_MAX_LENGTH,
  MEETING_METHOD_TEXT,
  NOTICE_MAX_LENGTH,
  type MeetingMethod,
} from '@/services/club';

import type { MeetingFormVariant } from './types';

const toCountText = (count: number) => count.toLocaleString('ko-KR');

export const MEETING_FORM_TEXT = {
  BOOK_LEGEND: '함께 읽을 책',
  BOOK_EMPTY_TITLE: '함께 읽을 책을 골라 주세요',
  BOOK_EMPTY_DESCRIPTION: '검색하거나 직접 입력할 수 있어요',
  BOOK_SEARCH: '책 찾기',
  BOOK_CHANGE: '바꾸기',
  DT_LABEL: '날짜',
  DT_PLACEHOLDER: '날짜',
  START_TM_LABEL: '시작',
  START_TM_PLACEHOLDER: '시작 시간',
  END_TM_LABEL: '끝',
  END_TM_PLACEHOLDER: '끝 시간',
  SAME_TM_MEETING: (meetingNo: number) => `같은 시간에 ${meetingNo}회차가 있어요`,
  MEETING_METHOD_LEGEND: '어디서 만나요?',
  PLACE_LABEL: '장소',
  PLACE_PLACEHOLDER: '예: 합정역 카페 ○○ 2층',
  ONLINE_URI_LABEL: '링크 주소',
  ONLINE_URI_PLACEHOLDER: 'https://',
  MAX_ATTENDEE_COUNT_LABEL: '정원',
  MAX_ATTENDEE_COUNT_UNIT: '명',
  MAX_ATTENDEE_COUNT_PLACEHOLDER: (maxMemberCount: number) => `2~${maxMemberCount}`,
  MAX_ATTENDEE_COUNT_UNLIMITED: '제한 없음',
  RSVP_DEADLINE_LABEL: '응답 마감',
  RSVP_DEADLINE_PLACEHOLDER: '응답 마감',
  RSVP_DEADLINE_TM_LABEL: '응답 마감 시간',
  PRESENTER_LEGEND: '발제자',
  PRESENTER_MYSELF: (nickname: string) => `${nickname} (나)`,
  PRESENTER_HELP: '기본은 회차를 만든 모임 관리자예요. 모임원에게 맡길 수도 있어요',
  NOTICE_LABEL: '안내문 (선택)',
  NOTICE_LENGTH: (length: number) => `${toCountText(length)} / ${toCountText(NOTICE_MAX_LENGTH)}`,
  CANCEL: '취소',
  SUBMIT: { register: '회차 만들기', update: '저장' } satisfies Record<MeetingFormVariant, string>,
  SUBMIT_FAILED: {
    register: '회차를 만들지 못했어요. 다시 시도해 주세요',
    update: '회차를 저장하지 못했어요. 다시 시도해 주세요',
  } satisfies Record<MeetingFormVariant, string>,
  ONE_TIME_CLUB_MEETING_ALREADY_EXISTS: '이미 열린 회차가 있어요',
} as const;

export const MONTH_CALENDAR_TEXT = {
  MONTH: (year: number, month: number) => `${year}년 ${month}월`,
  PREV_MONTH: '이전 달',
  NEXT_MONTH: '다음 달',
  DT: (year: number, month: number, day: number) => `${year}년 ${month}월 ${day}일`,
  DAY_OF_WEEK_LIST: ['일', '월', '화', '수', '목', '금', '토'],
} as const;

export const BOOK_SEARCH_DIALOG_TEXT = {
  TITLE: '책 찾기',
  CLOSE: '닫기',
  QUERY_LABEL: '책 검색어',
  QUERY_PLACEHOLDER: '책 제목이나 저자',
  SEARCH: '검색',
  SEARCHING: '책을 찾는 중',
  SLOW_GUIDE: '[직접 입력]으로 적을 수 있어요',
  NO_RESULT: '검색 결과가 없어요',
  SEARCH_FAILED: '책 검색이 잠시 안 돼요. 직접 입력할 수 있어요',
  MANUAL_OPEN: '직접 입력하기',
  MORE: '더 보기',
  BOOK_COUNT: (bookCount: number) => `검색 결과 ${toCountText(bookCount)}권`,
  MANUAL_PROMPT: '찾는 책이 없나요?',
  MANUAL_LINK: '직접 입력',
  ATTRIBUTION: '책 정보 제공: 카카오',
  MANUAL_GUIDE: '제목과 저자를 적어 주세요',
  NO_RESULT_MANUAL_GUIDE: (query: string) => `'${query}' 검색 결과가 없어요. 제목과 저자를 적어 주세요`,
  MANUAL_TITLE_LABEL: '제목 (필수)',
  MANUAL_AUTHOR_LABEL: '저자 (선택)',
  MANUAL_AUTHOR_HELP: '표지는 빈 칸으로 보여요. 고른 뒤에도 [바꾸기]로 다시 찾을 수 있어요',
  MANUAL_TITLE_LENGTH: `1~${MANUAL_BOOK_TITLE_MAX_LENGTH}자로 입력해 주세요`,
  MANUAL_AUTHOR_LENGTH: `${MANUAL_BOOK_AUTHOR_MAX_LENGTH}자 안으로 입력해 주세요`,
  BACK_TO_SEARCH: '검색으로 돌아가기',
  MANUAL_SUBMIT: '이 책으로 정하기',
} as const;

export const MEETING_METHOD_OPTION_LIST: readonly { value: Exclude<MeetingMethod, 'BOTH'>; label: string }[] = [
  { value: 'OFFLINE', label: MEETING_METHOD_TEXT.OFFLINE },
  { value: 'ONLINE', label: MEETING_METHOD_TEXT.ONLINE },
];

// 서버는 늦어도 약 4초 안에 끝나므로 5초가 지나도 첫 쪽이 없으면 직접 입력을 안내한다
export const BOOK_SEARCH_SLOW_DURATION_MS = 5_000;

// 시간 칸을 값 없이 열면 이 시각이 보이게 목록을 내린다
export const TM_SELECT_SCROLL_OPTION = '19:00';
