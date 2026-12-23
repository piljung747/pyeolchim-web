import { BookCover } from '@/components/common/book-cover/book-cover';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import {
  getRsvpOptionList,
  isMeetingFull,
  MEETING_STAT_TEXT,
  toMeetingDtmRangeText,
  toMeetingDtmText,
  toRsvpStatText,
  type MeetingResponse,
} from '@/services/club';

import { MEETING_STAT_BADGE_VARIANT } from '../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingInfoRow, MeetingViewProps, MyRsvpProps, ReminderProps } from '../types';
import { AttendeeMobileAvatarList } from './attendee-mobile-avatar-list';
import { MeetingCancelledBanner } from './meeting-cancelled-banner';
import { MeetingHeader } from './meeting-header';
import { MeetingMobileHeader } from './meeting-mobile-header';
import { MeetingNotice } from './meeting-notice';
import { MeetingSidePanel } from './meeting-side-panel';
import { MemberRsvpSection } from './member-rsvp-section';
import { RsvpBottomBar } from './rsvp-bottom-bar';

// 웹과 모바일은 줄의 순서와 종류가 달라 한 트리의 클래스로 바꿀 수 없어서 두 트리를 형제로 두고 768 에서 하나만 보인다
const styles = {
  web: 'flex items-start gap-12 pt-10 max-md:hidden',
  webMain: 'flex min-w-0 flex-1 flex-col',
  webBanner: 'mb-6',
  webSection: 'mt-12.25',
  mobile: 'flex min-h-dvh flex-col md:hidden',
  mobileBody: 'flex flex-1 flex-col gap-6 px-5 pt-2 pb-6',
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

export function MeetingView({
  clubId,
  clubName,
  clubType,
  meeting,
  isClubManager,
  isClubClosed,
  isOnlineJoinable,
  isMyRsvpPending,
  isMemberRsvpPending,
  isReminderPending,
  onKakaoShare,
  onMyRsvpUpdate,
  onMemberRsvpUpdate,
  onReminderSend,
}: MeetingViewProps) {
  const { meetingStat, meetingNo, bookTitle, bookCoverUri, bookAuthor, publisherName, notice } = meeting;
  const { attendeeCount, maxAttendeeCount, waitingCount, myRsvp, memberRsvpList } = meeting;
  // 끝난 모임에는 시작 전 회차가 없다. 회차 조회가 모임 조회보다 낡아 시작 전으로 남았어도 쓰기 버튼을 그리지 않는다
  const isRsvpOpen = !isClubClosed && meetingStat === 'RSVP_OPEN';
  const isRsvpClosed = !isClubClosed && meetingStat === 'RSVP_CLOSED';
  const isCancelled = meetingStat === 'CANCELLED';
  const isBeforeStart = isRsvpOpen || isRsvpClosed;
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

  const isFull = isMeetingFull(meeting);
  const rsvpOptionList = getRsvpOptionList({ clubType, rsvpStat: myRsvp.rsvpStat, isMeetingFull: isFull });
  // 응답 마감 상태에서는 고른 버튼이 있는 정기 모임의 참석·불참만 버튼 모양으로 남기고 나머지는 응답 글자로 보인다
  const isRsvpOptionVisible = isRsvpOpen || (isRsvpClosed && rsvpOptionList.some(({ isSelected }) => isSelected));
  const isRsvpTextVisible = isRsvpOpen
    ? clubType === 'ONE_TIME' || myRsvp.rsvpStat === 'WAITING'
    : !isRsvpOptionVisible;
  const myRsvpProps: MyRsvpProps = {
    rsvpText: isRsvpTextVisible ? toRsvpStatText(myRsvp) : null,
    optionList: isRsvpOptionVisible ? rsvpOptionList : [],
    disabled: isRsvpClosed,
    isPending: isMyRsvpPending,
    onSelect: onMyRsvpUpdate,
  };
  const rsvpClosedMessage = isRsvpClosed ? MEETING_TEXT.RSVP_CLOSED_GUIDE : null;
  const rsvpMessage = isRsvpOpen
    ? MEETING_TEXT.RSVP_OPEN_GUIDE(toMeetingDtmText(meeting.rsvpDeadlineDtm))
    : rsvpClosedMessage;
  const waitingCountText = isBeforeStart && maxAttendeeCount !== null ? MEETING_TEXT.WAITING_COUNT(waitingCount) : '';
  const reminderProps: ReminderProps = {
    reminderAvailability: isClubClosed ? null : meeting.reminderAvailability,
    isReminderPending,
    onReminderSend,
  };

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
            <SectionFrame title={MEETING_TEXT.NOTICE_TITLE} className={styles.webSection}>
              <MeetingNotice notice={notice} variant="web" />
            </SectionFrame>
          )}
          <MemberRsvpSection
            attendeeCount={attendeeCount}
            memberRsvpList={memberRsvpList}
            isMeetingFull={isFull}
            isMemberRsvpUpdatable={isClubManager && isRsvpClosed}
            isMemberRsvpPending={isMemberRsvpPending}
            onMemberRsvpUpdate={onMemberRsvpUpdate}
            className={styles.webSection}
            {...reminderProps}
          />
        </div>
        {!isCancelled && (
          <MeetingSidePanel
            myRsvpProps={myRsvpProps}
            rsvpMessage={rsvpMessage}
            attendeeCountText={`${MEETING_TEXT.ATTENDEE_COUNT(attendeeCount, maxAttendeeCount)}${waitingCountText}`}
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
          {...reminderProps}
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
          <AttendeeMobileAvatarList
            attendeeCount={attendeeCount}
            waitingCount={waitingCount}
            memberRsvpList={memberRsvpList}
            isStarted={isStarted}
          />
        </div>
        {isBeforeStart && <RsvpBottomBar rsvpMessage={rsvpClosedMessage} {...myRsvpProps} />}
      </div>
    </>
  );
}
