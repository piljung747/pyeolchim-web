import type { BookshelfViewType } from './types';

export const BOOKSHELF_QUERY_MAX_LENGTH = 100;

export const BOOKSHELF_VIEW_TYPE_OPTION_LIST: readonly { value: BookshelfViewType; label: string }[] = [
  { value: 'cover', label: '표지' },
  { value: 'list', label: '목록' },
];

export const BOOKSHELF_TEXT = {
  TITLE: (readBookCount: number) => `함께 읽은 책 ${readBookCount}권`,
  SEARCH_PLACEHOLDER: '책 제목이나 저자로 찾기',
  VIEW_TYPE: '책장 보기 방식',
  MEETING_NO_HEAD: '회차',
  BOOK_HEAD: '책',
  DT_HEAD: '날짜',
  RECORD_COUNT_HEAD: '기록',
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  RECORD_COUNT: (recordCount: number) => `기록 ${recordCount}`,
  RECORD_EMPTY: '-',
  INFO_SEPARATOR: ' · ',
  LINK_LABEL_SEPARATOR: ', ',
  MEETING_NOTE_LINK: '회차 노트 보기 ›',
  MEETING_NOTE_LINK_LABEL: '회차 노트 보기',
  EMPTY: '첫 회차가 끝나면 여기에 책이 꽂혀요',
  SEARCH_EMPTY: (query: string) => `"${query}"로 찾은 책이 없어요`,
} as const;
