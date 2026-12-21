import Image from 'next/image';
import Link from 'next/link';

import { CrownIcon } from '@/components/common/icons/crown-icon';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import {
  CLUB_MEMBER_ROLE_TEXT,
  CLUB_TYPE_TEXT,
  CLUB_VISIBILITY_TEXT,
  toClubImageProps,
  toDtText,
  toRegularScheduleText,
  type ClubMemberRole,
} from '@/services/club';

import { MY_CLUBS_TEXT } from '../constants';
import type { ClubCardProps } from '../types';

// 부모임장의 별 배지는 부모임장을 정하는 스펙이 더한다
const ROLE_BADGE: Readonly<Record<ClubMemberRole, { variant: 'brand' | 'neutral'; hasCrownIcon: boolean }>> = {
  LEADER: { variant: 'brand', hasCrownIcon: true },
  SUB_LEADER: { variant: 'neutral', hasCrownIcon: false },
  MEMBER: { variant: 'neutral', hasCrownIcon: false },
};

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
  const roleBadge = ROLE_BADGE[myClub.myMemberRole];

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
          <Badge variant={roleBadge.variant}>
            {roleBadge.hasCrownIcon && <CrownIcon />}
            {CLUB_MEMBER_ROLE_TEXT[myClub.myMemberRole]}
          </Badge>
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
