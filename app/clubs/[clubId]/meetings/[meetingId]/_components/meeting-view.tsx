import Link from 'next/link';

import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import {
  getRsvpOptionList,
  isMeetingFull,
  toMeetingDtmRangeText,
  toMeetingDtmText,
  toMemberNickname,
  toRsvpStatText,
  type MeetingResponse,
} from '@/services/club';

import { MEETING_TEXT } from '../constants';
import type {
  MeetingHeaderProps,
  MeetingInfoRow,
  MeetingPhotoBoxProps,
  RecordSectionProps,
  MeetingViewProps,
  MyRsvpProps,
  ReminderProps,
} from '../types';
import { AttendeeMobileAvatarList } from './attendee-mobile-avatar-list';
import { MeetingBottomBar } from './meeting-bottom-bar';
import { MeetingCancelledBanner } from './meeting-cancelled-banner';
import { MeetingHeader } from './meeting-header';
import { MeetingMobileHeader } from './meeting-mobile-header';
import { MeetingNotice } from './meeting-notice';
import { MeetingPhotoBox } from './meeting-photo-box';
import { RecordSection } from './record-section';
import { MeetingSidePanel } from './meeting-side-panel';
import { MemberRsvpSection } from './member-rsvp-section';
import { RsvpBottomBar } from './rsvp-bottom-bar';

// 웹과 모바일은 줄의 순서와 종류가 달라 한 트리의 클래스로 바꿀 수 없어서 두 트리를 형제로 두고 768 에서 하나만 보인다
const styles = {
  web: 'grid grid-cols-1 items-start pt-10 max-md:hidden',
  // 패널이 본문보다 길어도 회차 정보와 안내 사이가 벌어지지 않게 남는 높이는 둘째 행이 가진다
  webColumns: 'lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-x-12',
  webPanel: 'max-lg:mt-12.25 lg:row-span-2',
  webBanner: 'mb-6',
  webSection: 'mt-12.25',
  webPhotoBox: 'mt-6',
  mobile: 'flex min-h-dvh flex-col md:hidden',
  mobileBody: 'flex flex-1 flex-col gap-6 px-5 pt-2 pb-6',
  mobileBodyCancelled: 'pt-6',
  onlineUri: 'block truncate',
  recordActions: 'grid auto-cols-fr grid-flow-col gap-2',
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
  bookTitle,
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
  records,
  isRecordsPending,
  onRecordsRetry,
}: MeetingViewProps) {
  const { meetingStat, meetingNo, bookCoverUri, bookAuthor, publisherName, notice } = meeting;
  const { attendeeCount, maxAttendeeCount, waitingCount, myRsvp, memberRsvpList } = meeting;
  const reflectionRegisterHref = records?.availableRecordTypeList.includes('REFLECTION')
    ? ROUTES.RECORD_REGISTER(clubId, meeting.meetingId, 'REFLECTION')
    : null;
  // isStarted 는 끝난 모임의 시작하지 않은 회차에도 참이라 쓰지 않는다
  const meetingNoteHref =
    meetingStat === 'RECORD_OPEN' || meetingStat === 'PAST' ? ROUTES.MEETING_NOTE(clubId, meeting.meetingId) : null;
  // 끝난 모임과 후기를 받는 회차는 시작 전이 아니다. 회차 조회가 더 낡아 시작 전으로 남았어도 응답 버튼을 그리지 않는다
  const isRsvpAvailable = !isClubClosed && reflectionRegisterHref === null;
  const isRsvpOpen = isRsvpAvailable && meetingStat === 'RSVP_OPEN';
  const isRsvpClosed = isRsvpAvailable && meetingStat === 'RSVP_CLOSED';
  const isCancelled = meetingStat === 'CANCELLED';
  const isBeforeStart = isRsvpOpen || isRsvpClosed;
  const meetingUpdateHref = isClubManager && isBeforeStart ? ROUTES.MEETING_UPDATE(clubId, meeting.meetingId) : null;
  const kakaoShareHandler = isClubManager && !isCancelled ? onKakaoShare : undefined;
  const bookAuthorText = bookAuthor === null ? null : MEETING_TEXT.BOOK_AUTHOR(bookAuthor, publisherName);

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
    meeting.presenterAccountId === null
      ? []
      : [{ label: MEETING_TEXT.PRESENTER_LABEL, value: toMemberNickname(meeting.presenterNickname) }];
  const webInfoRowList = [dtmRow, placeRow, rsvpDeadlineRow, ...presenterRowList];
  const isStarted = !isBeforeStart && !isCancelled;
  const mobileInfoRowList = isStarted ? [dtmRow, placeRow, ...presenterRowList] : [dtmRow, placeRow, rsvpDeadlineRow];

  const headerProps: Omit<MeetingHeaderProps, 'infoRowList' | 'variant'> = {
    meetingStat,
    meetingNo,
    bookTitle,
    bookCoverUri,
    bookAuthorText,
  };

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
  const recordSectionProps: Omit<RecordSectionProps, 'variant' | 'className'> = {
    clubId,
    meetingId: meeting.meetingId,
    records,
    isRecordsPending,
    onRecordsRetry,
    isCancelled,
  };
  const isPhotoBoxVisible = isStarted && meeting.photoCount > 0;
  const photoBoxProps: Omit<MeetingPhotoBoxProps, 'className'> = {
    clubId,
    meetingId: meeting.meetingId,
    photoCount: meeting.photoCount,
  };

  return (
    <>
      <div className={cn(styles.web, !isCancelled && styles.webColumns)}>
        <div>
          {isCancelled && (
            <div className={styles.webBanner}>
              <MeetingCancelledBanner cancelDtm={meeting.cancelDtm} variant="web" />
            </div>
          )}
          <MeetingHeader {...headerProps} infoRowList={webInfoRowList} variant="web" />
        </div>
        {!isCancelled && (
          <MeetingSidePanel
            myRsvpProps={myRsvpProps}
            rsvpMessage={rsvpMessage}
            attendeeCountText={`${MEETING_TEXT.ATTENDEE_COUNT(attendeeCount, maxAttendeeCount)}${waitingCountText}`}
            reflectionRegisterHref={reflectionRegisterHref}
            meetingNoteHref={meetingNoteHref}
            meetingUpdateHref={meetingUpdateHref}
            onKakaoShare={kakaoShareHandler}
            className={styles.webPanel}
          />
        )}
        <div>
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
          <RecordSection {...recordSectionProps} variant="web" className={styles.webSection} />
          {isPhotoBoxVisible && <MeetingPhotoBox {...photoBoxProps} className={styles.webPhotoBox} />}
        </div>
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
          <MeetingHeader {...headerProps} infoRowList={mobileInfoRowList} variant="mobile" />
          {notice !== null && <MeetingNotice notice={notice} variant="mobile" />}
          <AttendeeMobileAvatarList
            attendeeCount={attendeeCount}
            waitingCount={waitingCount}
            memberRsvpList={memberRsvpList}
            isStarted={isStarted}
          />
          <RecordSection {...recordSectionProps} variant="mobile" />
          {isPhotoBoxVisible && <MeetingPhotoBox {...photoBoxProps} />}
        </div>
        {isBeforeStart && <RsvpBottomBar rsvpMessage={rsvpClosedMessage} {...myRsvpProps} />}
        {(meetingNoteHref !== null || reflectionRegisterHref !== null) && (
          <MeetingBottomBar>
            <div className={styles.recordActions}>
              {meetingNoteHref !== null && (
                <Button asChild variant="secondary" size="lg">
                  <Link href={meetingNoteHref}>{MEETING_TEXT.MEETING_NOTE_LINK}</Link>
                </Button>
              )}
              {reflectionRegisterHref !== null && (
                <Button asChild size="lg">
                  <Link href={reflectionRegisterHref}>{MEETING_TEXT.REFLECTION_REGISTER}</Link>
                </Button>
              )}
            </div>
          </MeetingBottomBar>
        )}
      </div>
    </>
  );
}
