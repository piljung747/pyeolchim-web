import Link from 'next/link';

import { RecordTypeBadge } from '@/components/common/record-type-badge/record-type-badge';
import { toDtText, toMemberNickname } from '@/services/club';

import { MEETING_NOTE_REFLECTION_TEXT, MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteReflectionCardProps } from '../types';

const styles = {
  root: 'flex h-full flex-col gap-2.5 rounded-lg border border-border-default bg-bg-page px-6 py-5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus max-md:gap-2 max-md:border-0 max-md:bg-bg-subtle max-md:p-3.5',
  head: 'flex items-center gap-2 max-md:gap-1.5',
  badge:
    'max-md:border max-md:border-border-default max-md:bg-bg-page max-md:px-1.75 max-md:py-px max-md:text-caption-12-semibold max-md:text-text-secondary',
  author: 'min-w-0 truncate text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  preview:
    'line-clamp-2 text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
  recordLink:
    'mt-auto text-label-13-regular text-text-tertiary max-md:text-caption-12-semibold max-md:text-text-secondary',
  arrow: 'md:hidden',
} as const;

export function MeetingNoteReflectionCard({ reflection, recordHref }: MeetingNoteReflectionCardProps) {
  const { nickname, recordDtm, previewRecordText } = reflection;
  return (
    <Link href={recordHref} className={styles.root}>
      <span className={styles.head}>
        <RecordTypeBadge recordType="REFLECTION" variant="meetingNote" className={styles.badge} />
        <span className={styles.author}>
          {MEETING_NOTE_TEXT.AUTHOR(toMemberNickname(nickname), toDtText(recordDtm))}
        </span>
      </span>
      <span className={styles.preview}>{previewRecordText}</span>
      <span className={styles.recordLink}>
        {MEETING_NOTE_REFLECTION_TEXT.RECORD_LINK}
        <span aria-hidden="true" className={styles.arrow}>
          {MEETING_NOTE_TEXT.LINK_ARROW}
        </span>
      </span>
    </Link>
  );
}
