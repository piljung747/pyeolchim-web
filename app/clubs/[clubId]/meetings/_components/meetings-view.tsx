import Image from 'next/image';
import Link from 'next/link';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { EMPTY_BOOK_IMAGE_SRC, type MeetingPeriod } from '@/services/club';

import { ClubFrameSpinner } from '../../_components/club-frame';
import { MEETINGS_TEXT } from '../constants';
import type { MeetingsViewProps } from '../types';
import { MeetingRow } from './meeting-row';
import { PreparingMeetingRow } from './preparing-meeting-row';

const ID = {
  MEETING_PERIOD_LABEL: 'meetings-meeting-period-label',
} as const;

const styles = {
  root: 'flex flex-col gap-5 pt-8',
  toolbar: 'flex items-center gap-2',
  meetingPeriodLabel: 'sr-only',
  meetingRegister: 'ml-auto',
  list: 'overflow-hidden rounded-lg border border-border-default bg-bg-page',
  // 768 이상에서 행 사이 선은 행 높이 112 안에 든다(마지막 행은 선 없이 112)
  listItem:
    'h-28 border-b border-border-default last:border-b-0 max-md:grid max-md:h-auto max-md:min-h-28 max-md:grid-cols-1',
  empty: 'flex h-60 flex-col items-center justify-center gap-1 rounded-2xl border border-border-default',
  emptyText: 'text-label-16-regular text-text-secondary',
  more: 'w-full',
  guide: 'text-label-13-regular text-text-tertiary',
} as const;

const MEETING_EMPTY_TEXT: Readonly<Record<MeetingPeriod, string>> = {
  UPCOMING: MEETINGS_TEXT.UPCOMING_EMPTY,
  PAST: MEETINGS_TEXT.PAST_EMPTY,
};

export function MeetingsView({
  clubId,
  meetingPeriod,
  meetingCount,
  meetingList,
  isMeetingListPending,
  isMeetingRegisterVisible,
  isBookChooseVisible,
  hasNextPage,
  isFetchingNextPage,
  onMeetingPeriodChange,
  onMoreClick,
}: MeetingsViewProps) {
  const meetingPeriodOptionList: readonly { value: MeetingPeriod; label: string }[] = [
    { value: 'UPCOMING', label: MEETINGS_TEXT.UPCOMING_CHIP(meetingCount.upcomingCount) },
    { value: 'PAST', label: MEETINGS_TEXT.PAST_CHIP(meetingCount.pastCount) },
  ];
  const isUpcomingGuideVisible = meetingPeriod === 'UPCOMING' && meetingList !== null && meetingList.length > 0;

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <span id={ID.MEETING_PERIOD_LABEL} className={styles.meetingPeriodLabel}>
          {MEETINGS_TEXT.MEETING_PERIOD_LABEL}
        </span>
        <ChipGroup
          value={meetingPeriod}
          onValueChange={onMeetingPeriodChange}
          options={meetingPeriodOptionList}
          aria-labelledby={ID.MEETING_PERIOD_LABEL}
        />
        {isMeetingRegisterVisible && (
          <Button asChild className={styles.meetingRegister}>
            <Link href={ROUTES.MEETING_REGISTER(clubId)}>{MEETINGS_TEXT.MEETING_REGISTER}</Link>
          </Button>
        )}
      </div>
      {meetingList === null && isMeetingListPending && <ClubFrameSpinner />}
      {meetingList?.length === 0 && (
        <div className={styles.empty}>
          <Image src={EMPTY_BOOK_IMAGE_SRC} alt="" width={56} height={56} unoptimized />
          <p className={styles.emptyText}>{MEETING_EMPTY_TEXT[meetingPeriod]}</p>
        </div>
      )}
      {meetingList !== null && meetingList.length > 0 && (
        <ul className={styles.list}>
          {meetingList.map((meetingItem) => (
            <li key={meetingItem.meetingId} className={styles.listItem}>
              {meetingItem.meetingStat === 'PREPARING' ? (
                <PreparingMeetingRow
                  meetingItem={meetingItem}
                  href={ROUTES.MEETING(clubId, meetingItem.meetingId)}
                  meetingUpdateHref={isBookChooseVisible ? ROUTES.MEETING_UPDATE(clubId, meetingItem.meetingId) : null}
                />
              ) : (
                <MeetingRow meetingItem={meetingItem} href={ROUTES.MEETING(clubId, meetingItem.meetingId)} />
              )}
            </li>
          ))}
        </ul>
      )}
      {hasNextPage && (
        <Button type="button" variant="secondary" className={styles.more} isPending={isFetchingNextPage} onClick={onMoreClick}>
          {MEETINGS_TEXT.MORE}
        </Button>
      )}
      {isUpcomingGuideVisible && <p className={styles.guide}>{MEETINGS_TEXT.UPCOMING_GUIDE}</p>}
    </div>
  );
}
