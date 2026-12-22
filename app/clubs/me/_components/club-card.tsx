import Image from 'next/image';
import Link from 'next/link';

import { ClubMemberRoleBadge } from '@/components/common/club-member-role-badge/club-member-role-badge';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import {
  CLUB_TYPE_TEXT,
  CLUB_VISIBILITY_TEXT,
  toClubImageProps,
  toDtText,
  toRegularScheduleText,
} from '@/services/club';

import { MY_CLUBS_TEXT } from '../constants';
import type { ClubCardProps } from '../types';

const styles = {
  root: 'flex items-start gap-5 rounded-lg border border-border-default bg-bg-page p-5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  thumbnail: 'relative size-24 shrink-0 overflow-hidden rounded-md bg-bg-subtle',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5',
  badgeRow: 'flex flex-wrap items-center gap-1.5',
  clubName: 'truncate text-label-18-bold text-text-primary',
  regularSchedule: 'text-label-14-regular text-text-secondary',
  nextMeeting: 'truncate text-label-14-medium text-text-brand',
};

export function ClubCard({ myClub }: ClubCardProps) {
  const representative = toClubImageProps(myClub.representativeImage, 'representativeImage');

  return (
    <Link href={ROUTES.CLUB_HOME(myClub.clubId)} className={styles.root}>
      <div className={styles.thumbnail}>
        {representative && (
          <Image
            src={representative.src}
            alt=""
            fill
            sizes="96px"
            unoptimized={representative.unoptimized}
            className="object-cover"
          />
        )}
      </div>
      <div className={styles.body}>
        <div className={styles.badgeRow}>
          <ClubMemberRoleBadge memberRole={myClub.myMemberRole} />
          <Badge>{CLUB_VISIBILITY_TEXT[myClub.visibility]}</Badge>
          <Badge>{CLUB_TYPE_TEXT[myClub.clubType]}</Badge>
        </div>
        <p className={styles.clubName}>{myClub.clubName}</p>
        {myClub.regularSchedule && (
          <p className={styles.regularSchedule}>{toRegularScheduleText(myClub.regularSchedule)}</p>
        )}
        {myClub.nextMeeting && (
          <p className={styles.nextMeeting}>
            {MY_CLUBS_TEXT.NEXT_MEETING(
              toDtText(myClub.nextMeeting.startDtm, { hasDayOfWeek: true }),
              myClub.nextMeeting.bookTitle
            )}
          </p>
        )}
      </div>
    </Link>
  );
}
