import Link from 'next/link';

import { RecordTypeBadge } from '@/components/common/record-type-badge/record-type-badge';
import { ROUTES } from '@/constants/routes';
import { toDtText, toMemberNickname } from '@/services/club';

import { CLUB_HOME_TEXT, RECORD_CHILD_COUNT_TEXT } from '../constants';
import type { RecentRecordRowProps } from '../types';

const styles = {
  root: 'flex h-18.75 items-center gap-4 border-b border-border-default px-1 outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  title: 'truncate text-label-16-semibold text-text-primary',
  meta: 'truncate text-label-13-regular text-text-tertiary',
  recordDt: 'shrink-0 text-label-13-regular text-text-tertiary',
} as const;

export function RecentRecordRow({ clubId, recentRecord }: RecentRecordRowProps) {
  const { recordId, recordType, meetingNo, bookTitle, nickname, recordDtm } = recentRecord;

  return (
    <Link href={ROUTES.RECORD(clubId, recordId)} className={styles.root}>
      <RecordTypeBadge recordType={recordType} />
      <span className={styles.body}>
        <span className={styles.title}>{CLUB_HOME_TEXT.MEETING_TITLE(meetingNo, bookTitle)}</span>
        <span className={styles.meta}>
          {CLUB_HOME_TEXT.RECENT_RECORD_META(toMemberNickname(nickname), RECORD_CHILD_COUNT_TEXT[recordType](recentRecord))}
        </span>
      </span>
      <span className={styles.recordDt}>{toDtText(recordDtm)}</span>
    </Link>
  );
}
