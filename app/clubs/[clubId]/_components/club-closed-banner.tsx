import { ClockIcon } from '@/components/common/icons/clock-icon';
import { cn } from '@/lib/utils';

import { CLUB_CLOSED_BANNER_TEXT } from '../constants';
import type { ClubClosedBannerProps } from '../types';

const styles = {
  root: 'flex items-center gap-3 rounded-lg bg-bg-disabled px-6 py-5',
  icon: 'shrink-0 text-icon-secondary',
  textGroup: 'flex min-w-0 flex-col gap-0.5 break-keep wrap-break-word',
  title: 'text-label-16-bold text-text-primary',
  description: 'text-body-14-regular text-text-secondary',
} as const;

const toClubCloseDtText = (clubCloseDt: string): string => {
  const [year, month, day] = clubCloseDt.split('-').map(Number);
  return CLUB_CLOSED_BANNER_TEXT.DESCRIPTION(year, month, day);
};

export function ClubClosedBanner({ clubCloseDt, className }: ClubClosedBannerProps) {
  return (
    <div className={cn(styles.root, className)}>
      <ClockIcon className={styles.icon} />
      <div className={styles.textGroup}>
        <p className={styles.title}>{CLUB_CLOSED_BANNER_TEXT.TITLE}</p>
        {clubCloseDt !== null && <p className={styles.description}>{toClubCloseDtText(clubCloseDt)}</p>}
      </div>
    </div>
  );
}
