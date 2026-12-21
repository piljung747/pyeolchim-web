import { cn } from '@/lib/utils';
import { toDtText } from '@/services/club';

import { MEETING_TEXT } from '../constants';
import type { MeetingCancelledBannerProps, MeetingLayoutVariant } from '../types';

const styles = {
  root: 'flex flex-col gap-1 bg-status-danger-subtle',
  title: 'text-body-17-bold text-text-danger',
  description: 'text-body-14-regular text-text-secondary',
} as const;

const VARIANT_CLASS_NAME: Readonly<Record<MeetingLayoutVariant, string>> = {
  web: 'rounded-lg px-6 py-5',
  mobile: 'px-5 py-4',
};

export function MeetingCancelledBanner({ cancelDtm, variant }: MeetingCancelledBannerProps) {
  return (
    <div className={cn(styles.root, VARIANT_CLASS_NAME[variant])}>
      <p className={styles.title}>{MEETING_TEXT.CANCELLED_TITLE}</p>
      {cancelDtm !== null && (
        <p className={styles.description}>{MEETING_TEXT.CANCELLED_DESCRIPTION(toDtText(cancelDtm))}</p>
      )}
    </div>
  );
}
