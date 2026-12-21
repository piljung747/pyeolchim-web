import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import {
  MEETING_STAT_TEXT,
  toMeetingDtmRangeText,
  toMeetingDtmText,
  type MeetingResponse,
} from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT } from '../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingInfoRow, MeetingViewProps } from '../types';
import { MeetingCancelledBanner } from './meeting-cancelled-banner';
import { MeetingHeader } from './meeting-header';
import { MeetingMobileHeader } from './meeting-mobile-header';
import { MeetingNotice } from './meeting-notice';
import { MeetingSection } from './meeting-section';
import { MeetingSidePanel } from './meeting-side-panel';

// 웹과 모바일은 줄의 순서와 종류가 달라 한 트리의 클래스로 바꿀 수 없어서 두 트리를 형제로 두고 768 에서 하나만 보인다
const styles = {
  web: 'flex items-start gap-12 pt-10 max-md:hidden',
  webMain: 'flex min-w-0 flex-1 flex-col',
  webBanner: 'mb-6',
  webNotice: 'mt-12.25',
  mobile: 'md:hidden',
  mobileBody: 'flex flex-col gap-6 px-5 pt-2 pb-6',
  mobileBodyCancelled: 'pt-6',
  mobileStatusRow: 'flex items-center gap-2',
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
  onlineUri: 'block truncate',
  join: 'before:absolute before:inset-x-0 before:-inset-y-1.5',
} as const;

// 링크 주소는 모임 관리자가 적은 값이다. https 가 아니면 누를 수 없는 글자로만 둔다
const ONLINE_URI_PREFIX = 'https://';

const toPlaceRow = ({ meetingMethod, place, onlineUri }: MeetingResponse, isOnlineJoinable: boolean): MeetingInfoRow => {
  if (meetingMethod === 'OFFLINE') return { label: MEETING_TEXT.PLACE_LABEL, value: place };
  return {
    label: MEETING_TEXT.ONLINE_URI_LABEL,
    value:
      isOnlineJoinable && onlineUri !== null && onlineUri.startsWith(ONLINE_URI_PREFIX) ? (
        <Button asChild size="sm" className={styles.join}>
          <a href={onlineUri} target="_blank" rel="noopener noreferrer">
            {MEETING_TEXT.ONLINE_JOIN}
          </a>
        </Button>
      ) : (
        <span className={styles.onlineUri}>{onlineUri}</span>
      ),
  };
};

export function MeetingView({ clubId, clubName, meeting, isClubManager, isOnlineJoinable, onKakaoShare }: MeetingViewProps) {
  const { meetingStat, meetingNo, bookTitle, bookCoverUri, bookAuthor, publisherName, notice } = meeting;
  const isCancelled = meetingStat === 'CANCELLED';
  const isBeforeStart = meetingStat === 'RSVP_OPEN' || meetingStat === 'RSVP_CLOSED';
  const meetingUpdateHref = isClubManager && isBeforeStart ? ROUTES.MEETING_UPDATE(clubId, meeting.meetingId) : null;
  const kakaoShareHandler = isClubManager && !isCancelled ? onKakaoShare : undefined;
  const bookAuthorText = bookAuthor === null ? null : MEETING_TEXT.BOOK_AUTHOR(bookAuthor, publisherName);
  const badge = <Badge variant={MEETING_STAT_BADGE_VARIANT[meetingStat]}>{MEETING_STAT_TEXT[meetingStat]}</Badge>;

  const dtmRow: MeetingInfoRow = {
    label: MEETING_TEXT.DTM_LABEL,
    value: toMeetingDtmRangeText(meeting.startDtm, meeting.endDtm),
  };
  const placeRow = toPlaceRow(meeting, isOnlineJoinable);
  const rsvpDeadlineRow: MeetingInfoRow = {
    label: MEETING_TEXT.RSVP_DEADLINE_LABEL,
    value: toMeetingDtmText(meeting.rsvpDeadlineDtm),
  };
  const presenterRowList: MeetingInfoRow[] =
    meeting.presenterNickname === null ? [] : [{ label: MEETING_TEXT.PRESENTER_LABEL, value: meeting.presenterNickname }];
  const webInfoRowList = [dtmRow, placeRow, rsvpDeadlineRow, ...presenterRowList];
  const isStarted = !isBeforeStart && !isCancelled;
  const mobileInfoRowList = isStarted ? [dtmRow, placeRow, ...presenterRowList] : [dtmRow, placeRow, rsvpDeadlineRow];

  return (
    <>
      <div className={styles.web}>
        <div className={styles.webMain}>
          {isCancelled && (
            <div className={styles.webBanner}>
              <MeetingCancelledBanner cancelDtm={meeting.cancelDtm} variant="web" />
            </div>
          )}
          <MeetingHeader
            meetingStat={meetingStat}
            meetingNo={meetingNo}
            bookTitle={bookTitle}
            bookCoverUri={bookCoverUri}
            bookAuthorText={bookAuthorText}
            infoRowList={webInfoRowList}
          />
          {notice !== null && (
            <MeetingSection title={MEETING_TEXT.NOTICE_TITLE} className={styles.webNotice}>
              <MeetingNotice notice={notice} variant="web" />
            </MeetingSection>
          )}
        </div>
        {!isCancelled && (
          <MeetingSidePanel
            attendeeCountText={MEETING_TEXT.ATTENDEE_COUNT(meeting.attendeeCount, meeting.maxAttendeeCount)}
            meetingUpdateHref={meetingUpdateHref}
            onKakaoShare={kakaoShareHandler}
          />
        )}
      </div>
      <div className={styles.mobile}>
        <MeetingMobileHeader
          clubName={clubName}
          backHref={ROUTES.CLUB_HOME(clubId)}
          meetingUpdateHref={meetingUpdateHref}
          onKakaoShare={kakaoShareHandler}
        />
        {isCancelled && <MeetingCancelledBanner cancelDtm={meeting.cancelDtm} variant="mobile" />}
        <div className={cn(styles.mobileBody, isCancelled && styles.mobileBodyCancelled)}>
          <div className={styles.mobileStatusRow}>
            {badge}
            <span className={styles.mobileMeetingNo}>{MEETING_TEXT.MEETING_NO(meetingNo)}</span>
          </div>
          <div className={styles.mobileBookRow}>
            <BookCover src={bookCoverUri} alt="" className={styles.mobileCover} />
            <div className={styles.mobileBookBody}>
              <h2 className={styles.mobileBookTitle}>{bookTitle}</h2>
              {bookAuthorText !== null && <p className={styles.mobileBookAuthor}>{bookAuthorText}</p>}
            </div>
          </div>
          <dl className={styles.mobileInfoList}>
            {mobileInfoRowList.map(({ label, value }) => (
              <div key={label} className={styles.mobileInfoRow}>
                <dt className={styles.mobileInfoLabel}>{label}</dt>
                <dd className={styles.mobileInfoValue}>{value}</dd>
              </div>
            ))}
          </dl>
          {notice !== null && <MeetingNotice notice={notice} variant="mobile" />}
        </div>
      </div>
    </>
  );
}
