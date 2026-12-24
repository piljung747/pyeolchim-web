import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { RecordTypeBadge } from '@/components/common/record-type-badge/record-type-badge';
import { ROUTES } from '@/constants/routes';
import { toDtText, toMemberNickname } from '@/services/club';
import { RECORD_TYPE_TEXT } from '@/services/record';

import { RecordQuoteBox } from '../../../_components/record-quote-box';
import { RECORD_TEXT } from '../constants';
import type { RecordViewProps } from '../types';
import { RecordMobileHeader } from './record-mobile-header';

const styles = {
  root: 'flex flex-col md:gap-6',
  record: 'flex flex-col gap-6 max-md:gap-3.5 max-md:px-5 max-md:py-6',
  back: 'relative flex items-start gap-1 self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus max-md:hidden',
  backIcon: 'mt-0.75 shrink-0 text-icon-secondary',
  backTitle: 'min-w-0 wrap-anywhere',
  head: 'flex min-h-8 items-center gap-2.5 max-md:flex-col max-md:items-start max-md:gap-3.5',
  author: 'flex min-w-0 items-center gap-2.5',
  avatar: 'text-body-14-semibold max-md:size-9 max-md:text-label-15-semibold',
  authorInfo: 'flex min-w-0 items-center gap-2.5 max-md:flex-col max-md:items-start max-md:gap-0',
  nickname: 'min-w-0 text-label-15-semibold wrap-anywhere text-text-primary max-md:text-label-15-bold',
  recordDt: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  actions: 'ml-auto flex shrink-0 items-center gap-2.5 max-md:hidden',
  // 나란한 두 버튼의 누르는 영역이 만나는 곳은 간격 10 의 가운데다
  action:
    'relative rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:-inset-x-1.25 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  recordText: 'text-body-16-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-15-regular',
} as const;

export function RecordView({ clubId, record, onDelete, children }: RecordViewProps) {
  const nickname = toMemberNickname(record.nickname);
  const meetingTitle = RECORD_TEXT.MEETING_TITLE(record.meetingNo, record.bookTitle);
  const meetingHref = ROUTES.MEETING(clubId, record.meetingId);
  const updateHref = record.myself && record.writable ? ROUTES.RECORD_UPDATE(clubId, record.recordId) : null;

  return (
    <div className={styles.root}>
      <RecordMobileHeader title={meetingTitle} backHref={meetingHref} updateHref={updateHref} onDelete={onDelete} />
      <div className={styles.record}>
        <h1 className="sr-only">{RECORD_TEXT.TITLE(nickname, RECORD_TYPE_TEXT[record.recordType])}</h1>
        <Link href={meetingHref} className={styles.back}>
          <ChevronLeftIcon variant="recordContent" className={styles.backIcon} />
          <span className={styles.backTitle}>{meetingTitle}</span>
        </Link>
        <div className={styles.head}>
          <RecordTypeBadge recordType={record.recordType} />
          <div className={styles.author}>
            <InitialAvatar accountId={record.accountId} nickname={nickname} className={styles.avatar} />
            <div className={styles.authorInfo}>
              <p className={styles.nickname}>{nickname}</p>
              <p className={styles.recordDt}>{toDtText(record.recordDtm)}</p>
            </div>
          </div>
          {updateHref !== null && (
            <div className={styles.actions}>
              <Link href={updateHref} className={styles.action}>
                {RECORD_TEXT.UPDATE}
              </Link>
              <button type="button" className={styles.action} onClick={(event) => onDelete(event.currentTarget)}>
                {RECORD_TEXT.DELETE}
              </button>
            </div>
          )}
        </div>
        {record.quoteText !== null && (
          <RecordQuoteBox quoteText={record.quoteText} quotePageNo={record.quotePageNo} />
        )}
        <p className={styles.recordText}>{record.recordText}</p>
      </div>
      {children}
    </div>
  );
}
