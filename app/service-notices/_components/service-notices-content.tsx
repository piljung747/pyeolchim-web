'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { ROUTES } from '@/constants/routes';
import { useHasSession } from '@/features/auth';
import { useServiceNotices } from '@/hooks/queries/service-notice/use-service-notice-queries';
import { isFocusLost } from '@/hooks/use-return-focus';

import { SERVICE_NOTICES_ID } from '../constants';
import type { ServiceNoticeExpansion, ServiceNoticesContentProps } from '../types';
import { ServiceNoticesView } from './service-notices-view';
import { toServiceNoticeSearchRequest } from './to-service-notice-search-request';

const getInitialExpansion = (href: string, serviceNoticeId: number | undefined): ServiceNoticeExpansion => ({
  href,
  expandedByServiceNoticeId: serviceNoticeId === undefined ? {} : { [serviceNoticeId]: true },
});

const focusServiceNotice = (serviceNoticeId: number): void => {
  const toggle = document.getElementById(SERVICE_NOTICES_ID.TOGGLE(serviceNoticeId));
  toggle?.focus({ preventScroll: true });
  // 본문까지 보이게 줄을 맞춘 뒤, 본문이 화면보다 길어 밀려난 제목을 다시 들인다
  toggle?.closest('li')?.scrollIntoView({ block: 'nearest' });
  toggle?.scrollIntoView({ block: 'nearest' });
};

export function ServiceNoticesContent({ hasSessionMarker }: ServiceNoticesContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasSession = useHasSession(hasSessionMarker);
  const contentRef = useRef<HTMLDivElement>(null);
  const focusedServiceNoticeIdRef = useRef<number | undefined>(undefined);

  const searchRequest = toServiceNoticeSearchRequest(searchParams);
  const { serviceNoticeId } = searchRequest;
  const href = ROUTES.SERVICE_NOTICES(searchRequest);
  const { data, isError, refetch } = useServiceNotices(searchRequest);
  const isLoaded = data !== undefined;

  const [expansion, setExpansion] = useState(() => getInitialExpansion(href, serviceNoticeId));
  if (expansion.href !== href) setExpansion(getInitialExpansion(href, serviceNoticeId));

  // 목록을 다시 받을 때마다 초점을 빼앗지 않게 주소가 가리키는 공지마다 한 번만 옮긴다.
  // 받는 사이 사람이 다른 곳으로 옮겨 갔으면 두고, 쪽을 옮길 때 맡겨 둔 본문에 있으면 옮긴다
  useEffect(() => {
    if (!isLoaded || focusedServiceNoticeIdRef.current === serviceNoticeId) return;
    focusedServiceNoticeIdRef.current = serviceNoticeId;
    const isFocusMovable = isFocusLost() || document.activeElement === contentRef.current;
    if (serviceNoticeId !== undefined && isFocusMovable) focusServiceNotice(serviceNoticeId);
  }, [isLoaded, serviceNoticeId]);

  const page = data?.pagination.page ?? 1;
  const totalPage = data?.pagination.totalPage ?? 0;
  const isPageOverLast = data?.list.length === 0 && totalPage > 0 && page > totalPage;
  const lastPageHref = isPageOverLast ? ROUTES.SERVICE_NOTICES({ page: totalPage }) : undefined;
  useEffect(() => {
    if (lastPageHref !== undefined) router.replace(lastPageHref, { scroll: false });
  }, [lastPageHref, router]);

  const handleToggle = (toggledServiceNoticeId: number) =>
    setExpansion((current) => ({
      ...current,
      expandedByServiceNoticeId: {
        ...current.expandedByServiceNoticeId,
        [toggledServiceNoticeId]: !current.expandedByServiceNoticeId[toggledServiceNoticeId],
      },
    }));

  const handlePageChange = (nextPage: number) => {
    const nextHref = ROUTES.SERVICE_NOTICES({ page: nextPage });
    if (nextHref === href) return;
    // 불러오는 동안 누른 쪽 번호가 사라져 초점이 문서 처음으로 돌아가는 것을 막는다
    contentRef.current?.focus({ preventScroll: true });
    router.push(nextHref);
  };

  return (
    <ServiceNoticesView
      contentRef={contentRef}
      hasSession={hasSession}
      serviceNoticeList={isPageOverLast ? undefined : data?.list}
      isFailed={isError && !isLoaded}
      page={page}
      totalPage={isPageOverLast ? 0 : totalPage}
      expandedByServiceNoticeId={expansion.expandedByServiceNoticeId}
      onToggle={handleToggle}
      onPageChange={handlePageChange}
      onRetry={() => void refetch()}
    />
  );
}
