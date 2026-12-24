import Link from 'next/link';
import { useId } from 'react';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toDtText } from '@/services/club';

import { MEETING_TEXT } from '../constants';
import type { MeetingLayoutVariant, RecordSectionProps } from '../types';
import { RecordCard } from './record-card';

const styles = {
  mobileRoot: 'flex flex-col gap-2.5',
  mobileHead: 'flex items-center justify-between gap-3',
  mobileTitle: 'text-label-16-bold text-text-primary',
  recordRegister: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  guide: 'text-label-13-regular text-text-tertiary',
  list: 'flex flex-col',
} as const;

const LIST_GAP_CLASS_NAME: Readonly<Record<MeetingLayoutVariant, string>> = {
  web: 'gap-6',
  mobile: 'gap-2.5',
};

export function RecordSection({
  clubId,
  meetingId,
  records,
  isRecordsPending,
  onRecordsRetry,
  isCancelled,
  variant,
  className,
}: RecordSectionProps) {
  const titleId = useId();
  const recordCount = records?.recordList.length ?? 0;
  // 취소된 회차는 기록이 없으면 절을 두지 않는다. 받는 동안 자리를 만들면 기록이 없을 때 나타났다 사라진다
  const isEmptyOrPending = records === null ? isRecordsPending : recordCount === 0;
  if (isCancelled && isEmptyOrPending) return null;

  const title = MEETING_TEXT.RECORD_TITLE(recordCount);
  const recordRegisterAvailability = records?.recordRegisterAvailability;
  const recordDeadlineDtm = records?.recordDeadlineDtm ?? null;

  const renderRecordRegister = (href: string) => (
    <Button asChild variant="secondary" size="sm" className={styles.recordRegister}>
      <Link href={href}>{MEETING_TEXT.RECORD_REGISTER}</Link>
    </Button>
  );
  const permissionGuide = recordRegisterAvailability === 'RECORD_PERMISSION_REQUIRED' && (
    <p className={styles.guide}>{MEETING_TEXT.RECORD_PERMISSION_REQUIRED}</p>
  );
  const recordDeadline = recordDeadlineDtm !== null && (
    <p className={styles.guide}>{MEETING_TEXT.RECORD_DEADLINE(toDtText(recordDeadlineDtm))}</p>
  );

  const renderRecordList = () => {
    if (records === null) {
      return isRecordsPending ? <SectionSkeleton variant="card" /> : <SectionFailed onRetry={onRecordsRetry} />;
    }
    if (recordCount === 0) {
      return (
        <SectionEmpty
          title={
            recordRegisterAvailability === 'CLUB_CLOSED'
              ? MEETING_TEXT.CLUB_CLOSED_RECORD_EMPTY
              : MEETING_TEXT.RECORD_EMPTY
          }
        />
      );
    }
    return (
      <ul className={cn(styles.list, LIST_GAP_CLASS_NAME[variant])}>
        {records.recordList.map((recordItem) => (
          <li key={recordItem.recordId}>
            <RecordCard clubId={clubId} recordItem={recordItem} variant={variant} />
          </li>
        ))}
      </ul>
    );
  };

  if (variant === 'web') {
    return (
      <SectionFrame
        title={title}
        className={className}
        action={
          recordRegisterAvailability === 'AVAILABLE'
            ? renderRecordRegister(ROUTES.RECORD_REGISTER(clubId, meetingId))
            : permissionGuide
        }
      >
        {recordDeadline}
        {renderRecordList()}
      </SectionFrame>
    );
  }

  return (
    <section aria-labelledby={titleId} className={cn(styles.mobileRoot, className)}>
      <div className={styles.mobileHead}>
        <h2 id={titleId} className={styles.mobileTitle}>
          {title}
        </h2>
        {records?.availableRecordTypeList.includes('PRESENTATION') &&
          renderRecordRegister(ROUTES.RECORD_REGISTER(clubId, meetingId, 'PRESENTATION'))}
      </div>
      {recordDeadline}
      {permissionGuide}
      {renderRecordList()}
    </section>
  );
}
