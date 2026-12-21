import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { RSVP_STAT_TEXT, toMemberNickname, type RsvpStat } from '@/services/club';

import { MEETING_TEXT } from '../constants';
import type { AttendeeMobileAvatarListProps } from '../types';

const MAX_AVATAR_COUNT = 11;

const styles = {
  root: 'flex flex-col gap-2.5',
  head: 'flex items-center justify-between gap-3',
  title: 'text-label-16-bold text-text-primary',
  summary: 'text-label-13-regular text-text-tertiary',
  avatarRow: 'flex *:not-first:-ml-2',
  avatar: 'size-9 border-2 border-bg-page text-body-14-semibold',
  remaining:
    'flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-bg-page bg-bg-muted text-body-14-semibold text-text-secondary',
} as const;

export function AttendeeMobileAvatarList({
  attendeeCount,
  waitingCount,
  memberRsvpList,
  isStarted,
}: AttendeeMobileAvatarListProps) {
  const attendeeList = memberRsvpList.filter(({ rsvpStat }) => rsvpStat === 'ATTENDING');
  const visibleAttendeeList =
    attendeeList.length > MAX_AVATAR_COUNT ? attendeeList.slice(0, MAX_AVATAR_COUNT - 1) : attendeeList;
  const remainingCount = attendeeList.length - visibleAttendeeList.length;

  const toCountText = (rsvpStat: RsvpStat) =>
    MEETING_TEXT.RSVP_STAT_COUNT(
      RSVP_STAT_TEXT[rsvpStat],
      memberRsvpList.filter((memberRsvp) => memberRsvp.rsvpStat === rsvpStat).length
    );
  const summaryStatList: RsvpStat[] = waitingCount > 0 ? ['WAITING', 'ABSENT', 'NO_RSVP'] : ['ABSENT', 'NO_RSVP'];
  const summary = isStarted
    ? MEETING_TEXT.ATTENDEE_CONFIRMED
    : summaryStatList.map(toCountText).join(MEETING_TEXT.RSVP_STAT_COUNT_SEPARATOR);

  return (
    <section className={styles.root}>
      <div className={styles.head}>
        <h2 className={styles.title}>{MEETING_TEXT.ATTENDEE_COUNT(attendeeCount, null)}</h2>
        <p className={styles.summary}>{summary}</p>
      </div>
      {attendeeList.length > 0 && (
        <div
          role="img"
          aria-label={attendeeList.map(({ nickname }) => toMemberNickname(nickname)).join(', ')}
          className={styles.avatarRow}
        >
          {visibleAttendeeList.map(({ accountId, nickname }) => (
            <InitialAvatar
              key={accountId}
              accountId={accountId}
              nickname={toMemberNickname(nickname)}
              className={styles.avatar}
            />
          ))}
          {remainingCount > 0 && (
            <span className={styles.remaining}>{MEETING_TEXT.REMAINING_ATTENDEE_COUNT(remainingCount)}</span>
          )}
        </div>
      )}
    </section>
  );
}
