import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toDtTextWithYear, toMemberNickname } from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { PinnedAnnouncementCardProps } from '../types';

const styles = {
  root: 'flex flex-col gap-2 rounded-lg bg-bg-accent-subtle p-5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  head: 'flex items-center gap-2',
  title: 'text-label-16-bold text-text-primary',
  announcementTitle: 'text-label-15-medium break-keep wrap-anywhere text-text-primary',
  meta: 'text-label-13-regular break-keep wrap-anywhere text-text-tertiary',
} as const;

export function PinnedAnnouncementCard({ clubId, pinnedAnnouncement, className }: PinnedAnnouncementCardProps) {
  const { announcementTitle, nickname, announcementDtm } = pinnedAnnouncement;

  return (
    <Link href={ROUTES.CLUB_ANNOUNCEMENTS(clubId)} className={cn(styles.root, className)}>
      <span className={styles.head}>
        <Badge variant="accentPoint">{CLUB_HOME_TEXT.PINNED}</Badge>
        <span className={styles.title}>{CLUB_HOME_TEXT.ANNOUNCEMENT}</span>
      </span>
      <span className={styles.announcementTitle}>{announcementTitle}</span>
      <span className={styles.meta}>
        {CLUB_HOME_TEXT.PINNED_ANNOUNCEMENT_META(toDtTextWithYear(announcementDtm), toMemberNickname(nickname))}
      </span>
    </Link>
  );
}
