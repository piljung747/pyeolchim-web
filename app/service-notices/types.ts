import type { RefObject } from 'react';

import type { ServiceNoticeResponse } from '@/services/service-notice';

export interface ServiceNoticesContentProps {
  hasSessionMarker: boolean;
}

export interface ServiceNoticeExpansion {
  // 펼침은 이 주소에 머무는 동안에만 남는다
  href: string;
  expandedByServiceNoticeId: Readonly<Record<number, boolean>>;
}

export interface ServiceNoticesViewProps {
  contentRef: RefObject<HTMLDivElement | null>;
  hasSession: boolean;
  serviceNoticeList: readonly ServiceNoticeResponse[] | undefined;
  isFailed: boolean;
  page: number;
  totalPage: number;
  expandedByServiceNoticeId: Readonly<Record<number, boolean>>;
  onToggle: (serviceNoticeId: number) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
}

export interface ServiceNoticeRowProps {
  serviceNotice: ServiceNoticeResponse;
  isExpanded: boolean;
  onToggle: () => void;
}
