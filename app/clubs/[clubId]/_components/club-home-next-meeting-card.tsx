'use client';

import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { RsvpButtonGroup } from '@/components/common/rsvp-button-group/rsvp-button-group';
import { RsvpStatBadge } from '@/components/common/rsvp-stat-badge/rsvp-stat-badge';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { useUpdateMyRsvp } from '@/hooks/queries/club/use-meeting-queries';
import {
  getRsvpOptionList,
  isMeetingFull,
  MEETING_METHOD_TEXT,
  MEETING_STAT_TEXT,
  toMeetingDtmText,
} from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubHomeNextMeetingCardProps } from '../types';

const styles = {
  // 카드 폭은 화면 폭이 아니라 옆 칸이 있는지로 갈리므로 배치를 카드 폭으로 바꾼다
  container: '@container',
  root: 'relative grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border border-border-default p-5 @2xl:grid-cols-[auto_minmax(0,1fr)_auto] @2xl:gap-x-6 @2xl:p-6',
  cover: 'row-span-2 h-35 w-24 rounded-sm border border-border-default',
  head: 'flex min-w-0 flex-col gap-1.5 @2xl:col-span-2',
  badgeRow: 'flex flex-wrap gap-1.5',
  title: 'text-label-18-bold break-keep wrap-break-word text-text-primary',
  // 카드 전체가 눌리게 링크의 의사요소를 카드에 펼치고, 응답 버튼은 링크 밖에 두어 그 위에 올린다
  link: 'outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-border-focus',
  bookAuthor: 'text-label-14-regular break-keep wrap-break-word text-text-secondary',
  info: 'mt-0.75 flex min-w-0 flex-col gap-1.5',
  dtmAndPlace: 'text-label-15-medium break-keep wrap-break-word text-text-primary',
  attendeeCount: 'text-label-14-regular break-keep wrap-break-word text-text-tertiary',
  rsvp: 'relative col-span-2 mt-2.5 @2xl:col-span-1',
  rsvpButton: '@2xl:w-30 @2xl:flex-none',
  oneTimeRsvpButton: '@2xl:flex-none',
} as const;

export function ClubHomeNextMeetingCard({ nextMeeting, myRsvpMutationOptions }: ClubHomeNextMeetingCardProps) {
  const { clubId, meetingId, clubType, meetingStat, myRsvp } = nextMeeting;
  const { mutate, isPending } = useUpdateMyRsvp(clubId, meetingId, myRsvpMutationOptions);
  const rsvpOptionList = getRsvpOptionList({
    clubType,
    rsvpStat: myRsvp.rsvpStat,
    isMeetingFull: isMeetingFull(nextMeeting),
  });

  return (
    <div className={styles.container}>
      <div className={styles.root}>
        <BookCover src={nextMeeting.bookCoverUri} alt="" className={styles.cover} />
        <div className={styles.head}>
          <div className={styles.badgeRow}>
            <Badge variant="subtle">{MEETING_STAT_TEXT[meetingStat]}</Badge>
            <RsvpStatBadge rsvpStat={myRsvp.rsvpStat} />
          </div>
          <h3 className={styles.title}>
            <Link href={ROUTES.MEETING(clubId, meetingId)} className={styles.link}>
              {CLUB_HOME_TEXT.MEETING_TITLE(nextMeeting.meetingNo, nextMeeting.bookTitle)}
            </Link>
          </h3>
          {nextMeeting.bookAuthor !== null && <p className={styles.bookAuthor}>{nextMeeting.bookAuthor}</p>}
        </div>
        <div className={styles.info}>
          <p className={styles.dtmAndPlace}>
            {CLUB_HOME_TEXT.DTM_AND_PLACE(
              toMeetingDtmText(nextMeeting.startDtm),
              nextMeeting.place ?? MEETING_METHOD_TEXT.ONLINE
            )}
          </p>
          <p className={styles.attendeeCount}>
            {CLUB_HOME_TEXT.ATTENDEE_COUNT_AND_RSVP_DEADLINE(
              nextMeeting.attendeeCount,
              nextMeeting.maxAttendeeCount,
              toMeetingDtmText(nextMeeting.rsvpDeadlineDtm)
            )}
          </p>
        </div>
        <div role="group" aria-label={CLUB_HOME_TEXT.MY_RSVP} className={styles.rsvp}>
          <RsvpButtonGroup
            optionList={rsvpOptionList}
            variant="web"
            disabled={meetingStat === 'RSVP_CLOSED'}
            isPending={isPending}
            buttonClassName={clubType === 'ONE_TIME' ? styles.oneTimeRsvpButton : styles.rsvpButton}
            onSelect={(rsvpStat) => mutate({ rsvpStat, rsvpReqSeq: myRsvp.nextRsvpReqSeq })}
          />
        </div>
      </div>
    </div>
  );
}
