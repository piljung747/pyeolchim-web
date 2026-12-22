'use client';

import { useId, useRef, useState } from 'react';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { isFocusLost } from '@/hooks/use-return-focus';
import { RSVP_STAT_TEXT, type MemberRsvpResponse, type RsvpStat } from '@/services/club';

import { MEETING_TEXT, MEMBER_RSVP_EMPTY_TEXT } from '../constants';
import type { MemberRsvpSectionProps } from '../types';
import { MemberAvatarList } from './member-avatar-list';
import { MemberRsvpRow } from './member-rsvp-row';
import { ReminderButton } from './reminder-button';

const styles = {
  body: 'flex flex-col gap-6',
  guide: 'text-body-14-regular text-text-secondary',
  empty: 'text-body-14-regular text-text-tertiary',
  waiting: 'flex flex-col gap-3',
  waitingTitle: 'text-label-15-semibold text-text-primary',
} as const;

export function MemberRsvpSection({
  attendeeCount,
  memberRsvpList,
  isMeetingFull,
  isMemberRsvpUpdatable,
  isMemberRsvpPending,
  onMemberRsvpUpdate,
  reminderAvailability,
  isReminderPending,
  onReminderSend,
  className,
}: MemberRsvpSectionProps) {
  const titleId = useId();
  const chipRowRef = useRef<HTMLDivElement>(null);
  const [selectedRsvpStat, setSelectedRsvpStat] = useState<Exclude<RsvpStat, 'WAITING'>>('ATTENDING');
  const [openAccountId, setOpenAccountId] = useState<number | null>(null);

  const getListByRsvpStat = (rsvpStat: RsvpStat) =>
    memberRsvpList.filter((memberRsvp) => memberRsvp.rsvpStat === rsvpStat);
  const selectedList = getListByRsvpStat(selectedRsvpStat);
  const waitingList = selectedRsvpStat === 'ATTENDING' ? getListByRsvpStat('WAITING') : [];

  const chipOptionList = [
    { value: 'ATTENDING', count: attendeeCount },
    { value: 'ABSENT', count: getListByRsvpStat('ABSENT').length },
    { value: 'NO_RSVP', count: getListByRsvpStat('NO_RSVP').length },
  ] as const;

  const handleRsvpStatChange = (rsvpStat: Exclude<RsvpStat, 'WAITING'>) => {
    setSelectedRsvpStat(rsvpStat);
    setOpenAccountId(null);
  };

  const focusSelectedChip = () =>
    chipRowRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });

  const closeUpdatedRow = () => {
    setOpenAccountId(null);
    if (isFocusLost()) focusSelectedChip();
  };

  const renderList = (rsvpStat: RsvpStat, list: MemberRsvpResponse[]) => {
    if (!isMemberRsvpUpdatable) return <MemberAvatarList label={RSVP_STAT_TEXT[rsvpStat]} memberRsvpList={list} />;
    return (
      <ul aria-label={RSVP_STAT_TEXT[rsvpStat]}>
        {list.map((memberRsvp) => (
          <MemberRsvpRow
            key={memberRsvp.accountId}
            memberRsvp={memberRsvp}
            isMeetingFull={isMeetingFull}
            isOpen={memberRsvp.accountId === openAccountId}
            isPending={isMemberRsvpPending}
            onOpen={() => setOpenAccountId(memberRsvp.accountId)}
            onClose={() => setOpenAccountId(null)}
            onSelect={(nextRsvpStat) => onMemberRsvpUpdate(memberRsvp, nextRsvpStat, closeUpdatedRow)}
          />
        ))}
      </ul>
    );
  };

  return (
    <SectionFrame
      title={MEETING_TEXT.MEMBER_RSVP_TITLE}
      titleId={titleId}
      className={className}
      action={
        reminderAvailability !== null && (
          <ReminderButton
            reminderAvailability={reminderAvailability}
            isPending={isReminderPending}
            onSend={onReminderSend}
            onFocusFallback={focusSelectedChip}
          />
        )
      }
    >
      <div className={styles.body}>
        <div ref={chipRowRef}>
          <ChipGroup
            value={selectedRsvpStat}
            onValueChange={handleRsvpStatChange}
            options={chipOptionList.map(({ value, count }) => ({
              value,
              label: MEETING_TEXT.RSVP_STAT_COUNT(RSVP_STAT_TEXT[value], count),
            }))}
            aria-labelledby={titleId}
          />
        </div>
        {isMemberRsvpUpdatable && <p className={styles.guide}>{MEETING_TEXT.MEMBER_RSVP_UPDATE_GUIDE}</p>}
        {selectedList.length > 0 ? (
          renderList(selectedRsvpStat, selectedList)
        ) : (
          <p className={styles.empty}>{MEMBER_RSVP_EMPTY_TEXT[selectedRsvpStat]}</p>
        )}
        {waitingList.length > 0 && (
          <div className={styles.waiting}>
            <h3 className={styles.waitingTitle}>
              {MEETING_TEXT.RSVP_STAT_COUNT(RSVP_STAT_TEXT.WAITING, waitingList.length)}
            </h3>
            {renderList('WAITING', waitingList)}
          </div>
        )}
      </div>
    </SectionFrame>
  );
}
