import type { ServiceNoticeType } from '@/services/service-notice';

export const SERVICE_NOTICES_ID = {
  TOGGLE: (serviceNoticeId: number) => `service-notice-toggle-${serviceNoticeId}`,
  CONTENT: (serviceNoticeId: number) => `service-notice-content-${serviceNoticeId}`,
} as const;

// 서버가 받지 못하는 큰 수도 마지막 쪽을 넘은 쪽으로 다룰 수 있게 이 값으로 줄여 보낸다
export const SERVICE_NOTICES_PAGE_MAX = 10_000;

export const SERVICE_NOTICE_TYPE_BADGE_VARIANT = {
  UPDATE: 'accentPoint',
  MAINTENANCE: 'muted',
  GENERAL: 'subtle',
  TERMS: 'outline',
} as const satisfies Record<ServiceNoticeType, string>;

export const SERVICE_NOTICES_TEXT = {
  TITLE: '서비스 공지',
  EMPTY: '공지가 없어요',
  INFO_WITH_EDIT_DT: (publishDtText: string, editDtText: string) => `${publishDtText} · 수정됨 ${editDtText}`,
} as const;
