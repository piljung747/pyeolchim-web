'use client';

import { useRef, useState, type MouseEvent } from 'react';

import { ROUTES } from '@/constants/routes';
import { toMeetingDtmRangeText, toMeetingDtmText } from '@/services/club';

import { PreparingMeetingDeleteAlert } from '../../_components/preparing-meeting-delete-alert';
import { MEETING_TEXT } from '../constants';
import type { MeetingHeaderProps, MeetingInfoRow, PreparingMeetingViewProps } from '../types';
import { MeetingHeader } from './meeting-header';
import { MeetingMobileHeader } from './meeting-mobile-header';
import { PreparingMeetingPanel } from './preparing-meeting-panel';

const styles = {
  web: 'flex flex-col gap-12.25 pt-10 max-md:hidden lg:flex-row lg:items-start lg:gap-12',
  webMain: 'min-w-0 lg:flex-1',
  webPanel: 'p-6 lg:w-100 lg:shrink-0',
  mobile: 'flex min-h-dvh flex-col md:hidden',
  mobileBody: 'flex flex-1 flex-col gap-6 px-5 pt-2 pb-6 break-keep wrap-break-word',
  mobilePanel: 'p-5',
} as const;

export function PreparingMeetingView({
  clubName,
  meeting,
  isClubManager,
  isClubClosed,
  isBookNeededSoon,
  deleteMutation,
  isLeavingToClubHome,
  onForbidden,
  onClubClosed,
}: PreparingMeetingViewProps) {
  const { clubId, meetingId, meetingStat, meetingNo, meetingMethod, place, onlineUri } = meeting;
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  // 버튼이 두 트리에 하나씩 있어 누른 쪽을 기억한다
  const pressedDeleteButtonRef = useRef<HTMLButtonElement | null>(null);

  const handleDeleteClick = (event: MouseEvent<HTMLButtonElement>) => {
    pressedDeleteButtonRef.current = event.currentTarget;
    setIsDeleteAlertOpen(true);
  };

  const infoRowList: MeetingInfoRow[] = [
    { label: MEETING_TEXT.DTM_LABEL, value: toMeetingDtmRangeText(meeting.startDtm, meeting.endDtm) },
    meetingMethod === 'OFFLINE'
      ? { label: MEETING_TEXT.PLACE_LABEL, value: place ?? MEETING_TEXT.UNDECIDED }
      : { label: MEETING_TEXT.ONLINE_URI_LABEL, value: onlineUri ?? MEETING_TEXT.UNDECIDED },
    { label: MEETING_TEXT.RSVP_DEADLINE_LABEL, value: toMeetingDtmText(meeting.rsvpDeadlineDtm) },
  ];
  const headerProps: Omit<MeetingHeaderProps, 'infoRowList' | 'variant'> = {
    meetingStat,
    meetingNo,
    bookTitle: MEETING_TEXT.PREPARING_BOOK_TITLE,
    bookCoverUri: null,
    bookAuthorText: MEETING_TEXT.PREPARING_GUIDE,
  };
  // 모임 조회가 회차 조회보다 먼저 바뀌면 권한을 잃었거나 끝난 모임에 준비 중 회차가 잠시 남는다. 그동안 쓰기 버튼을 그리지 않는다
  const isPanelVisible = isClubManager && !isClubClosed;
  const panelProps = {
    meetingUpdateHref: ROUTES.MEETING_UPDATE(clubId, meetingId),
    isBookNeededSoon,
    onDeleteClick: handleDeleteClick,
  };

  return (
    <>
      <div className={styles.web}>
        <div className={styles.webMain}>
          <MeetingHeader
            {...headerProps}
            infoRowList={[...infoRowList, { label: MEETING_TEXT.PRESENTER_LABEL, value: MEETING_TEXT.UNDECIDED }]}
            variant="web"
          />
        </div>
        {isPanelVisible && <PreparingMeetingPanel {...panelProps} className={styles.webPanel} />}
      </div>
      <div className={styles.mobile}>
        <MeetingMobileHeader clubName={clubName} backHref={ROUTES.CLUB_HOME(clubId)} />
        <div className={styles.mobileBody}>
          <MeetingHeader {...headerProps} infoRowList={infoRowList} variant="mobile" />
          {isPanelVisible && <PreparingMeetingPanel {...panelProps} className={styles.mobilePanel} />}
        </div>
      </div>
      <PreparingMeetingDeleteAlert
        meeting={meeting}
        deleteMutation={deleteMutation}
        isLeavingToClubHome={isLeavingToClubHome}
        isOpen={isDeleteAlertOpen}
        onClose={() => setIsDeleteAlertOpen(false)}
        onForbidden={onForbidden}
        onClubClosed={onClubClosed}
        onFocusReturn={() => pressedDeleteButtonRef.current?.focus()}
      />
    </>
  );
}
