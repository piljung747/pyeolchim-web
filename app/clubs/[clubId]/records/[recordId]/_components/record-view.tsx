import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { ROUTES } from '@/constants/routes';
import { toMemberNickname } from '@/services/club';
import { RECORD_TYPE_TEXT } from '@/services/record';

import { RECORD_TEXT } from '../constants';
import type { RecordViewProps } from '../types';
import { RecordBody } from './record-body';
import { RecordMenu } from './record-menu';
import { RecordMobileHeader } from './record-mobile-header';

const styles = {
  root: 'flex flex-col md:gap-6',
  record: 'flex flex-col gap-6 max-md:gap-3.5 max-md:px-5 max-md:py-6',
  back: 'relative flex items-start gap-1 self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus max-md:hidden',
  backIcon: 'mt-0.75 shrink-0 text-icon-secondary',
  backTitle: 'min-w-0 wrap-anywhere',
  actions: 'ml-auto flex shrink-0 items-center gap-2.5 max-md:hidden',
  // 나란한 두 버튼의 누르는 영역이 만나는 곳은 간격 10 의 가운데다
  action:
    'relative rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:-inset-x-1.25 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function RecordView({ clubId, record, onDelete, children }: RecordViewProps) {
  const nickname = toMemberNickname(record.nickname);
  const meetingTitle = RECORD_TEXT.MEETING_TITLE(record.meetingNo, record.bookTitle);
  const meetingHref = ROUTES.MEETING(clubId, record.meetingId);
  const updateHref = record.myself && record.writable ? ROUTES.RECORD_UPDATE(clubId, record.recordId) : null;

  return (
    <div className={styles.root}>
      <RecordMobileHeader
        title={meetingTitle}
        backHref={meetingHref}
        backLabel={RECORD_TEXT.BACK}
        menu={
          updateHref !== null && (
            <RecordMenu
              label={RECORD_TEXT.RECORD_MENU}
              variant="mobileHeader"
              updateHref={updateHref}
              onDelete={onDelete}
            />
          )
        }
      />
      <div className={styles.record}>
        <h1 className="sr-only">{RECORD_TEXT.TITLE(nickname, RECORD_TYPE_TEXT[record.recordType])}</h1>
        <Link href={meetingHref} className={styles.back}>
          <ChevronLeftIcon variant="recordContent" className={styles.backIcon} />
          <span className={styles.backTitle}>{meetingTitle}</span>
        </Link>
        <RecordBody
          recordType={record.recordType}
          accountId={record.accountId}
          nickname={nickname}
          recordDtm={record.recordDtm}
          quoteText={record.quoteText}
          quotePageNo={record.quotePageNo}
          recordText={record.recordText}
          actions={
            updateHref !== null && (
              <div className={styles.actions}>
                <Link href={updateHref} className={styles.action}>
                  {RECORD_TEXT.UPDATE}
                </Link>
                <button type="button" className={styles.action} onClick={(event) => onDelete(event.currentTarget)}>
                  {RECORD_TEXT.DELETE}
                </button>
              </div>
            )
          }
        />
      </div>
      {children}
    </div>
  );
}
