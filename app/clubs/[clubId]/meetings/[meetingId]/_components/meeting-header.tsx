import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';
import { MEETING_STAT_TEXT } from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT } from '../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingHeaderProps } from '../types';
import { PreparingBookCover } from './preparing-book-cover';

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
  mobileMeetingNo: 'text-label-13-semibold text-text-secondary',
  mobileBookRow: 'flex items-center gap-4',
  mobileCover: 'h-27.5 w-19 rounded-[6px]',
  mobileBookBody: 'flex min-w-0 flex-1 flex-col gap-1',
  mobileBookTitle: 'text-heading-22-bold break-words text-text-primary',
  mobileBookAuthor: 'text-label-14-regular text-text-tertiary',
  mobileInfoList: 'flex flex-col gap-2.5 rounded-lg bg-bg-subtle p-4 text-label-14-medium',
  mobileInfoRow: 'flex items-center gap-3',
  mobileInfoLabel: 'w-16 shrink-0 text-text-tertiary',
  mobileInfoValue: 'min-w-0 flex-1 text-text-primary',
} as const;

export function MeetingHeader({
  meetingStat,
  meetingNo,
  bookTitle,
  bookCoverUri,
  bookAuthorText,
  infoRowList,
  variant,
}: MeetingHeaderProps) {
  const badge = <Badge variant={MEETING_STAT_BADGE_VARIANT[meetingStat]}>{MEETING_STAT_TEXT[meetingStat]}</Badge>;
  const coverClassName = variant === 'web' ? styles.cover : styles.mobileCover;
  const cover =
    meetingStat === 'PREPARING' ? (
      <PreparingBookCover className={coverClassName} />
    ) : (
      <BookCover src={bookCoverUri} alt="" className={coverClassName} />
    );

  if (variant === 'mobile') {
    return (
      <>
        <div className={styles.badgeRow}>
          {badge}
          <span className={styles.mobileMeetingNo}>{MEETING_TEXT.MEETING_NO(meetingNo)}</span>
        </div>
        <div className={styles.mobileBookRow}>
          {cover}
          <div className={styles.mobileBookBody}>
            <h2 className={styles.mobileBookTitle}>{bookTitle}</h2>
            {bookAuthorText !== null && <p className={styles.mobileBookAuthor}>{bookAuthorText}</p>}
          </div>
        </div>
        <dl className={styles.mobileInfoList}>
          {infoRowList.map(({ label, value }) => (
            <div key={label} className={styles.mobileInfoRow}>
              <dt className={styles.mobileInfoLabel}>{label}</dt>
              <dd className={styles.mobileInfoValue}>{value}</dd>
            </div>
          ))}
        </dl>
      </>
    );
  }

  return (
    <div className={styles.root}>
      {cover}
      <div className={styles.body}>
        <div className={styles.badgeRow}>
          {badge}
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
