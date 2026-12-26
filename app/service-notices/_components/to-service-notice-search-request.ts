import type { ServiceNoticeSearchRequest } from '@/services/service-notice';
import { resolveRouteId } from '@/shared/lib/route-id';

import { SERVICE_NOTICES_PAGE_MAX } from '../constants';

const PAGE_PATTERN = /^[1-9]\d*$/;

const toValidPage = (rawPage: string | null): number =>
  rawPage !== null && PAGE_PATTERN.test(rawPage) ? Math.min(Number(rawPage), SERVICE_NOTICES_PAGE_MAX) : 1;

// 공지를 가리키면 쪽은 서버가 찾으므로 둘을 함께 싣지 않는다
export const toServiceNoticeSearchRequest = (
  searchParams: Pick<URLSearchParams, 'get'>
): ServiceNoticeSearchRequest => {
  const serviceNoticeId = resolveRouteId(searchParams.get('serviceNoticeId') ?? '');
  return serviceNoticeId === null ? { page: toValidPage(searchParams.get('page')) } : { serviceNoticeId };
};
