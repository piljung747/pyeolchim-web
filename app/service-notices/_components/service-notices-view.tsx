import { Pagination } from '@/components/common/pagination/pagination';
import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { SideMenuFrame } from '@/components/common/side-menu/side-menu-frame';

import { SERVICE_NOTICES_TEXT } from '../constants';
import type { ServiceNoticesViewProps } from '../types';
import { ServiceNoticeRow } from './service-notice-row';

const styles = {
  root: 'flex flex-col gap-6 max-md:px-5 max-md:pt-4 max-md:pb-7',
  list: 'border-t border-border-default',
  item: 'border-b border-border-default',
} as const;

export function ServiceNoticesView({
  contentRef,
  hasSession,
  serviceNoticeList,
  isFailed,
  page,
  totalPage,
  expandedByServiceNoticeId,
  onToggle,
  onPageChange,
  onRetry,
}: ServiceNoticesViewProps) {
  const renderServiceNoticeList = () => {
    if (isFailed) return <SectionFailed onRetry={onRetry} />;
    if (serviceNoticeList === undefined) return <SectionSkeleton variant="list" />;
    if (serviceNoticeList.length === 0) return <SectionEmpty title={SERVICE_NOTICES_TEXT.EMPTY} />;
    return (
      <ul className={styles.list}>
        {serviceNoticeList.map((serviceNotice) => (
          <li key={serviceNotice.serviceNoticeId} className={styles.item}>
            <ServiceNoticeRow
              serviceNotice={serviceNotice}
              isExpanded={expandedByServiceNoticeId[serviceNotice.serviceNoticeId] ?? false}
              onToggle={() => onToggle(serviceNotice.serviceNoticeId)}
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <SideMenuFrame title={SERVICE_NOTICES_TEXT.TITLE} hasSession={hasSession} contentRef={contentRef}>
      <div className={styles.root}>
        {renderServiceNoticeList()}
        <Pagination align="start" page={page} totalPage={totalPage} onPageChange={onPageChange} />
      </div>
    </SideMenuFrame>
  );
}
