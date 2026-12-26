import { INQUIRY_FIELD_ERROR_MESSAGE, type InquiryStat } from '@/services/inquiry';

export const INQUIRIES_ID = {
  REGISTER: 'inquiry-register',
  LIST_TITLE: 'inquiry-list-title',
  TOGGLE: (inquiryId: number) => `inquiry-toggle-${inquiryId}`,
  CONTENT: (inquiryId: number) => `inquiry-content-${inquiryId}`,
  FORM: 'inquiry-form',
  FORM_TITLE: 'inquiry-form-title',
  FORM_TYPE: 'inquiry-form-type',
  FORM_TYPE_MESSAGE: 'inquiry-form-type-message',
  FORM_REPLY_EMAIL: 'inquiry-form-reply-email',
  FORM_REPLY_EMAIL_MESSAGE: 'inquiry-form-reply-email-message',
  FORM_TEXT: 'inquiry-form-text',
  FORM_TEXT_MESSAGE: 'inquiry-form-text-message',
  FORM_SUBMIT: 'inquiry-form-submit',
} as const;

export const INQUIRY_STAT_BADGE_VARIANT = {
  RECEIVED: 'outline',
  ANSWERED: 'brandSubtle',
} as const satisfies Record<InquiryStat, string>;

export const INQUIRIES_TEXT = {
  TITLE: '문의하기',
  REGISTER: '새 문의',
  REGISTERED: '문의를 보냈어요. 답변이 오면 알려 드릴게요',
  LIST_TITLE: '내 문의',
  EMPTY: '아직 문의한 내역이 없어요',
  ROW_TITLE: (inquiryTypeText: string, firstLine: string) => `[${inquiryTypeText}] ${firstLine}`,
  ANSWER_INFO: (answerDtText: string) => `펼침 운영자 · ${answerDtText}`,
} as const;

export const INQUIRY_FORM_TEXT = {
  TITLE: '새 문의',
  TYPE_LABEL: '유형',
  TYPE_PLACEHOLDER: INQUIRY_FIELD_ERROR_MESSAGE.inquiryType,
  REPLY_EMAIL_LABEL: '답변 받을 이메일',
  TEXT_LABEL: '내용',
  TEXT_PLACEHOLDER: '어떤 화면에서 무엇이 불편했는지 적어 주세요',
  TEXT_LENGTH: (length: number, maxLength: number) =>
    `${length.toLocaleString('ko-KR')} / ${maxLength.toLocaleString('ko-KR')}`,
  CANCEL: '취소',
  SUBMIT: '보내기',
} as const;

export const INQUIRY_EMAIL_MESSAGE_BOX_TEXT = {
  MESSAGE: '로그인하지 않아도 메일로 문의할 수 있어요',
  COPY: '복사',
  COPIED: '메일 주소를 복사했어요',
} as const;
