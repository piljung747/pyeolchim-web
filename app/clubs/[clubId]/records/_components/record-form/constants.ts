import type { RecordType } from '@/services/record';

import type { RecordFormVariant } from './types';

export const REFLECTION_TEMPLATE_TEXT = '나눈 이야기: \n기억에 남는 구절: \n해 보고 싶은 것: ';

export const RECORD_FORM_ID = {
  RECORD_TYPE_LEGEND: 'record-form-record-type-legend',
  QUESTION: (fieldKey: string) => `record-form-question-${fieldKey}`,
  QUOTE_TEXT: 'record-form-quote-text',
  QUOTE_MESSAGE: 'record-form-quote-message',
  RECORD_TEXT: 'record-form-record-text',
  RECORD_TEXT_MESSAGE: 'record-form-record-text-message',
  CLOSE: 'record-form-close',
} as const;

const UPDATE_TITLE: Readonly<Record<RecordType, string>> = {
  PRESENTATION: '발제 고치기',
  REFLECTION: '후기 고치기',
};

export const RECORD_FORM_TEXT = {
  CLUB: (clubName: string) => `${clubName} · 회차`,
  MEETING: (meetingNo: number, bookTitle: string) => `${meetingNo}회차 · ${bookTitle}`,
  UPDATE_TITLE,
  MOBILE_TITLE: {
    register: { PRESENTATION: '발제 쓰기', REFLECTION: '후기 쓰기' },
    update: UPDATE_TITLE,
  } satisfies Record<RecordFormVariant, Record<RecordType, string>>,
  RECORD_TYPE_LEGEND: '무엇을 남길까요?',
  RECORD_TYPE_HELP: {
    PRESENTATION: '발제는 회차마다 하나예요. 발제자로 정해진 분이 써요.',
    REFLECTION: '후기는 이 회차에 참석한 분마다 하나씩 남길 수 있어요.',
  } satisfies Record<RecordType, string>,
  TEMPLATE_INSERT: '서식 넣기',
  QUESTION_LIST_TITLE: '발제 질문',
  QUESTION_COUNT: (questionCount: number, maxQuestionCount: number) => `${questionCount}/${maxQuestionCount}`,
  QUESTION_LABEL: (questionNo: number) => `질문 ${questionNo}`,
  QUESTION_PLACEHOLDER: '예: 주인공의 선택에 동의하나요? 왜 그런가요?',
  QUESTION_DELETE: (questionNo: number) => `질문 ${questionNo} 지우기`,
  QUESTION_ADD: '질문 더하기',
  ANSWERED_QUESTION: (questionNoList: readonly number[]) =>
    `답이 달린 질문은 지울 수 없어요 (질문 ${questionNoList.join('·')})`,
  QUOTE_LABEL: '기억에 남는 구절 (선택)',
  QUOTE_PLACEHOLDER: '마음에 남은 문장을 옮겨 적어 주세요',
  QUOTE_MOBILE_PLACEHOLDER: '기억에 남는 구절이 있으면 옮겨 적어 주세요',
  QUOTE_PAGE_NO_LABEL: '쪽수',
  QUOTE_PAGE_NO_PREFIX: 'p.',
  QUOTE_MOBILE_GUIDE: '· 구절 (선택)',
  RECORD_TEXT_LABEL: { PRESENTATION: '발제 소개', REFLECTION: '후기' } satisfies Record<RecordType, string>,
  RECORD_TEXT_PLACEHOLDER: {
    PRESENTATION: '모임 전에 읽어 올 범위나 생각해 볼 점을 적어 주세요',
    REFLECTION: '오늘 모임은 어땠나요? 나눈 이야기나 새로 든 생각을 적어 주세요',
  } satisfies Record<RecordType, string>,
  RECORD_TEXT_LENGTH: (length: number, maxLength: number) =>
    `${length.toLocaleString('ko-KR')} / ${maxLength.toLocaleString('ko-KR')}`,
  VISIBILITY: '이 모임 모임원만 볼 수 있어요. 답도 모임원끼리만 보여요.',
  CANCEL: '취소',
  CLOSE: '닫기',
  SUBMIT: { register: '올리기', update: '저장' } satisfies Record<RecordFormVariant, string>,
} as const;

export const RECORD_FORM_LEAVE_ALERT_TEXT = {
  TITLE: {
    register: '작성 중인 글은 임시 저장돼요.',
    update: '고친 내용이 저장되지 않아요.',
  } satisfies Record<RecordFormVariant, string>,
  DESCRIPTION: '나갈까요?',
  CANCEL: '계속 쓰기',
  CONFIRM: '나가기',
} as const;
