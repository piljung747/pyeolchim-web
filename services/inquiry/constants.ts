import { AUTH_FIELD_ERROR_MESSAGE } from '@/services/auth/constants';

import type { InquiryStat, InquiryType } from './types';

export const INQUIRY_API = {
  INQUIRIES: '/v1/inquiries',
} as const;

export const INQUIRY_EMAIL = 'help@pyeolchim.kr';

export const INQUIRY_TEXT_MIN_LENGTH = 10;
export const INQUIRY_TEXT_MAX_LENGTH = 1000;

export const INQUIRY_TYPE_TEXT: Readonly<Record<InquiryType, string>> = {
  USAGE: '이용 방법',
  ERROR: '오류',
  ACCOUNT: '계정',
  SUGGESTION: '제안',
  ETC: '기타',
};

export const INQUIRY_TYPE_LIST = [
  'USAGE',
  'ERROR',
  'ACCOUNT',
  'SUGGESTION',
  'ETC',
] as const satisfies readonly InquiryType[];

export const INQUIRY_TYPE_OPTION_LIST: readonly { value: InquiryType; label: string }[] = INQUIRY_TYPE_LIST.map(
  (inquiryType) => ({ value: inquiryType, label: INQUIRY_TYPE_TEXT[inquiryType] })
);

export const INQUIRY_STAT_TEXT: Readonly<Record<InquiryStat, string>> = {
  RECEIVED: '접수',
  ANSWERED: '답변 완료',
};

export const INQUIRY_TEXT_ERROR_MESSAGE = {
  BLANK: '내용을 입력해 주세요',
  MIN_LENGTH_NOT_REACHED: `${INQUIRY_TEXT_MIN_LENGTH}자 이상 적어 주세요`,
  MAX_LENGTH_EXCEEDED: `${INQUIRY_TEXT_MAX_LENGTH.toLocaleString('ko-KR')}자까지 쓸 수 있어요`,
} as const;

export const INQUIRY_FIELD_ERROR_MESSAGE = {
  inquiryType: '유형을 골라 주세요',
  inquiryText: INQUIRY_TEXT_ERROR_MESSAGE.MIN_LENGTH_NOT_REACHED,
  replyEmail: AUTH_FIELD_ERROR_MESSAGE.email,
} as const;

export type InquiryFieldErrorKey = keyof typeof INQUIRY_FIELD_ERROR_MESSAGE;
