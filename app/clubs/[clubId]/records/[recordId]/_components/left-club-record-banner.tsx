import { LEFT_CLUB_RECORD_TEXT } from '../constants';
import type { LeftClubRecordBannerProps } from '../types';

const styles = {
  root: 'flex flex-col gap-1 rounded-lg bg-bg-subtle px-5 py-4 wrap-anywhere max-md:rounded-none max-md:py-3.5',
  title: 'text-label-16-bold text-text-primary max-md:text-label-14-bold',
  description: 'text-body-14-regular text-text-secondary max-md:text-caption-12-regular',
} as const;

export function LeftClubRecordBanner({ clubName }: LeftClubRecordBannerProps) {
  return (
    <div className={styles.root}>
      <p className={styles.title}>{LEFT_CLUB_RECORD_TEXT.TITLE}</p>
      <p className={styles.description}>{LEFT_CLUB_RECORD_TEXT.DESCRIPTION(clubName)}</p>
    </div>
  );
}
