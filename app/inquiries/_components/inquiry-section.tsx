import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';

import { INQUIRIES_TEXT, INQUIRIES_ID } from '../constants';
import type { InquirySectionProps } from '../types';
import { InquiryRow } from './inquiry-row';

const styles = {
  root: 'flex flex-col gap-6 max-md:gap-3 max-md:px-5 max-md:pt-6 max-md:pb-7',
  title: 'text-label-18-bold text-text-primary max-md:text-label-17-bold',
  list: 'border-t border-border-default',
  item: 'border-b border-border-default',
} as const;

export function InquirySection({
  inquiryList,
  isFailed,
  expandedByInquiryId,
  onToggle,
  onRetry,
}: InquirySectionProps) {
  const renderInquiryList = () => {
    if (isFailed) return <SectionFailed onRetry={onRetry} />;
    if (inquiryList === undefined) return <SectionSkeleton variant="list" />;
    if (inquiryList.length === 0) return <SectionEmpty title={INQUIRIES_TEXT.EMPTY} />;
    return (
      <ul className={styles.list}>
        {inquiryList.map((inquiry) => (
          <li key={inquiry.inquiryId} className={styles.item}>
            <InquiryRow
              inquiry={inquiry}
              isExpanded={expandedByInquiryId[inquiry.inquiryId] ?? false}
              onToggle={() => onToggle(inquiry.inquiryId)}
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section aria-labelledby={INQUIRIES_ID.LIST_TITLE} className={styles.root}>
      <h2 id={INQUIRIES_ID.LIST_TITLE} className={styles.title}>
        {INQUIRIES_TEXT.LIST_TITLE}
      </h2>
      {renderInquiryList()}
    </section>
  );
}
