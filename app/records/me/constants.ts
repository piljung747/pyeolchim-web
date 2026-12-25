import type { MyRecordItemResponse } from '@/services/record';

import type { MyRecordTab } from './types';

export const MY_RECORD_TAB_TEXT: Readonly<Record<MyRecordTab, string>> = {
  records: '기록',
  'reading-statistics': '통계',
};

export const MY_RECORDS_TEXT = {
  TITLE: '내 기록',
  TABS_LABEL: '내 기록 메뉴',
  ATTENDED_MEETING_COUNT: '참석한 회차',
  READ_BOOK_COUNT: '읽은 책',
  MY_RECORD_COUNT: '쓴 기록',
  CLUB_FILTER_LABEL: '모임 고르기',
  ALL_CLUBS: '전체 모임',
  CLUB_LEFT: '나간 모임',
  CLUB_AND_BOOK: (clubName: string, bookTitle: string) => `${clubName} · ${bookTitle}`,
  ANSWER_PREVIEW: (questionNo: number, previewLine: string) => `질문 ${questionNo} · ${previewLine}`,
  PRESENTATION_PREVIEW: (questionCount: number, previewLine: string) => `질문 ${questionCount}개 · ${previewLine}`,
  MORE: '더 보기',
  EMPTY: '아직 남긴 기록이 없어요',
} as const;

export const MY_RECORDS_ID = {
  CLUB_FILTER_LABEL: 'my-records-club-filter-label',
  LIST: 'my-records-list',
  ROW: ({ recordId, answerId }: Pick<MyRecordItemResponse, 'recordId' | 'answerId'>) =>
    `my-record-${recordId}-${answerId ?? 'record'}`,
} as const;
