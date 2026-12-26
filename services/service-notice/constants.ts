import type { ServiceNoticeType } from './types';

export const SERVICE_NOTICE_API = {
  SERVICE_NOTICES: '/v1/service-notices',
  IMPORTANT: '/v1/service-notices/important',
} as const;

export const SERVICE_NOTICE_TYPE_TEXT: Readonly<Record<ServiceNoticeType, string>> = {
  GENERAL: '안내',
  MAINTENANCE: '점검',
  UPDATE: '업데이트',
  TERMS: '약관',
};
