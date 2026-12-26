import Link from 'next/link';

import { ExclamationTriangleIcon } from '@/components/common/icons/exclamation-triangle-icon';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { ACCOUNT_WITHDRAWAL_ID, ACCOUNT_WITHDRAWAL_TEXT } from '../constants';
import type { LeaderClubBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-3 rounded-lg border border-status-danger bg-status-danger-subtle p-4 outline-none md:p-6',
  header: 'flex items-start gap-2 md:items-center',
  icon: 'shrink-0 text-text-danger md:text-status-danger',
  message: 'min-w-0 flex-1 text-body-14-semibold text-text-danger md:text-body-15-semibold',
  clubList: 'flex flex-col gap-3',
  club: 'flex items-center gap-2 rounded-[10px] bg-status-danger py-2.5 pr-2 pl-3 md:gap-3 md:rounded-md md:px-4 md:py-3',
  clubName: 'min-w-0 flex-1 wrap-anywhere text-label-14-semibold text-text-on-brand md:text-label-15-medium',
  clubMembersLink: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
} as const;

export function LeaderClubBox({ leaderClubList }: LeaderClubBoxProps) {
  return (
    <section
      id={ACCOUNT_WITHDRAWAL_ID.LEADER_CLUB_BOX}
      tabIndex={-1}
      aria-labelledby={ACCOUNT_WITHDRAWAL_ID.LEADER_CLUB_MESSAGE}
      className={styles.root}
    >
      <div className={styles.header}>
        <ExclamationTriangleIcon className={styles.icon} />
        <p id={ACCOUNT_WITHDRAWAL_ID.LEADER_CLUB_MESSAGE} className={styles.message}>
          {ACCOUNT_WITHDRAWAL_TEXT.LEADER_CLUB_MESSAGE}
        </p>
      </div>
      <ul className={styles.clubList}>
        {leaderClubList.map(({ clubId, clubName }) => (
          <li key={clubId} className={styles.club}>
            <span className={styles.clubName}>{clubName}</span>
            <Button asChild variant="secondary" size="sm" className={styles.clubMembersLink}>
              <Link
                href={ROUTES.CLUB_MEMBERS(clubId)}
                aria-label={ACCOUNT_WITHDRAWAL_TEXT.CLUB_MEMBERS_LINK_LABEL(clubName)}
              >
                {ACCOUNT_WITHDRAWAL_TEXT.CLUB_MEMBERS_LINK}
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
