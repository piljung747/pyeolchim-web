import type { ClubSort, DayOfWeek } from '@/services/club';

import type { ClubSearchClubTypeTab } from './types';

export const CLUB_SEARCH_TEXT = {
  TITLE: '찾기',
  SEARCH_LABEL: '모임 검색어',
  SEARCH_PLACEHOLDER: '모임 이름, 책 제목, 저자로 찾아보세요',
  REGION_VALUE: (valueText: string) => `지역: ${valueText}`,
  REGION_ALL: '전체',
  REGION_ONLINE: '온라인',
  REGION_SIDO_ALL: (sidoName: string) => `${sidoName} 전체`,
  REGION_SIGUNGU: (sidoName: string, sigunguName: string) => `${sidoName} ${sigunguName}`,
  DAY_OF_WEEK_VALUE: (valueText: string) => `요일: ${valueText}`,
  DAY_OF_WEEK_ALL: '전체',
  RECRUIT_OPEN_ONLY: '모집 중만 보기',
  RESULT_COUNT: (count: number) => `모임 ${count}개`,
  SORT_TRIGGER: (sortText: string) => `정렬: ${sortText}`,
  RESULT_DOT: '·',
  EMPTY_TITLE: '조건에 맞는 모임이 없어요',
  FILTER_CLEAR: '필터 지우기',
  CLUB_REGISTER_GUIDE: '직접 모임을 열어 보세요',
  CLUB_REGISTER: '모임 만들기',
  PAGINATION: '쪽 번호',
  PAGE: (page: number) => `${page}쪽`,
  FIRST_PAGE: '첫 쪽',
  PREVIOUS_PAGE: '이전 쪽',
  NEXT_PAGE: '다음 쪽',
  LAST_PAGE: '마지막 쪽',
  ELLIPSIS: '…',
} as const;

export const CLUB_SEARCH_STORAGE_KEY = {
  REGION: 'clubSearch.region',
} as const;

export const CLUB_TYPE_TAB_OPTION_LIST: readonly { value: ClubSearchClubTypeTab; label: string }[] = [
  { value: 'ALL', label: '전체' },
  { value: 'REGULAR', label: '정기 모임' },
  { value: 'ONE_TIME', label: '한 번 모임' },
];

export const CLUB_SORT_OPTION_LIST: readonly { value: ClubSort; label: string }[] = [
  { value: 'NEXT_MEETING', label: '가까운 날짜 순' },
  { value: 'NEWEST', label: '새로 열린 순' },
];

export const DAY_OF_WEEK_OPTION_LIST: readonly DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

// 서버는 앞뒤 공백을 지운 검색어가 2자 미만이면 조건에서 빼고, 100자를 넘으면 거부한다
export const CLUB_SEARCH_QUERY_MIN_LENGTH = 2;
export const CLUB_SEARCH_QUERY_MAX_LENGTH = 100;

// 서버는 이 쪽 번호를 넘는 요청을 거부한다
export const CLUB_SEARCH_PAGE_MAX = 10_000;
