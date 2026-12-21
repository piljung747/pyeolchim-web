import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';
import { MEETING_STAT_TEXT } from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT } from '../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingHeaderProps } from '../types';

const styles = {
  root: 'flex items-start gap-8',
  cover: 'h-47.5 w-33 rounded-[6px] border border-border-default',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5',
  badgeRow: 'flex items-center gap-2',
  meetingNo: 'text-label-15-semibold text-text-secondary',
  bookTitle: 'text-heading-32-bold break-words text-text-primary',
  bookAuthor: 'text-label-15-regular text-text-secondary',
  infoList: 'flex flex-col gap-2 pt-3.5',
  infoRow: 'flex items-center gap-4',
  infoLabel: 'w-20 shrink-0 text-label-15-regular text-text-tertiary',
  infoValue: 'min-w-0 flex-1 text-label-15-medium text-text-primary',
} as const;

export function MeetingHeader({
  meetingStat,
  meetingNo,
  bookTitle,
  bookCoverUri,
  bookAuthorText,
  infoRowList,
}: MeetingHeaderProps) {
  return (
    <div className={styles.root}>
      <BookCover src={bookCoverUri} alt="" className={styles.cover} />
      <div className={styles.body}>
        <div className={styles.badgeRow}>
          <Badge variant={MEETING_STAT_BADGE_VARIANT[meetingStat]}>{MEETING_STAT_TEXT[meetingStat]}</Badge>
          <span className={styles.meetingNo}>{MEETING_TEXT.MEETING_NO(meetingNo)}</span>
        </div>
        <h2 className={styles.bookTitle}>{bookTitle}</h2>
        {bookAuthorText !== null && <p className={styles.bookAuthor}>{bookAuthorText}</p>}
        <dl className={styles.infoList}>
          {infoRowList.map(({ label, value }) => (
            <div key={label} className={styles.infoRow}>
              <dt className={styles.infoLabel}>{label}</dt>
              <dd className={styles.infoValue}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
