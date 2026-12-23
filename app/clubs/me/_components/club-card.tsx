import Image from 'next/image';
import Link from 'next/link';

import { ClubMemberRoleBadge } from '@/components/common/club-member-role-badge/club-member-role-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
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
  container: 'relative',
  root: 'flex items-start gap-5 rounded-lg border border-border-default bg-bg-page p-5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  thumbnail: 'relative size-24 shrink-0 overflow-hidden rounded-md bg-bg-subtle',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5',
  badgeRow: 'flex flex-wrap items-center gap-1.5',
  // [신청 취소] 는 링크 밖에 겹쳐 두므로 배지가 그 밑으로 들어가지 않게 자리를 비운다
  badgeRowWithCancel: 'pr-17',
  clubName: 'truncate text-label-18-bold text-text-primary',
  regularSchedule: 'text-label-14-regular text-text-secondary',
  nextMeeting: 'truncate text-label-14-medium text-text-brand',
  joinRequestCancel: 'absolute top-4.25 right-5',
};

export function ClubCard(props: ClubCardProps) {
  const isJoinRequest = 'myJoinRequest' in props;
  const club = isJoinRequest ? props.myJoinRequest : props.myClub;
  const representative = toClubImageProps(club.representativeImage, 'representativeImage');
  const pendingJoinRequestCount = isJoinRequest || props.myClub.clubClosed ? null : props.myClub.pendingJoinRequestCount;

  return (
    <div className={styles.container}>
      <Link
        href={isJoinRequest ? ROUTES.CLUB_INTRODUCTION(club.clubId) : ROUTES.CLUB_HOME(club.clubId)}
        className={styles.root}
      >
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
          <div className={cn(styles.badgeRow, isJoinRequest && styles.badgeRowWithCancel)}>
            {!isJoinRequest && <ClubMemberRoleBadge memberRole={props.myClub.myMemberRole} />}
            <Badge>{CLUB_VISIBILITY_TEXT[club.visibility]}</Badge>
            <Badge>{CLUB_TYPE_TEXT[club.clubType]}</Badge>
            {isJoinRequest && <Badge variant="accentPoint">{MY_CLUBS_TEXT.JOIN_REQUEST_WAITING_APPROVAL}</Badge>}
            {pendingJoinRequestCount !== null && pendingJoinRequestCount > 0 && (
              <Badge variant="accentPoint">{MY_CLUBS_TEXT.PENDING_JOIN_REQUEST_COUNT(pendingJoinRequestCount)}</Badge>
            )}
          </div>
          <p className={styles.clubName}>{club.clubName}</p>
          {club.regularSchedule && (
            <p className={styles.regularSchedule}>{toRegularScheduleText(club.regularSchedule)}</p>
          )}
          {isJoinRequest ? (
            <p className={styles.nextMeeting}>{MY_CLUBS_TEXT.JOIN_REQUEST_DT(toDtText(props.myJoinRequest.requestDtm))}</p>
          ) : (
            club.nextMeeting && (
              <p className={styles.nextMeeting}>
                {MY_CLUBS_TEXT.NEXT_MEETING(
                  toDtText(club.nextMeeting.startDtm, { hasDayOfWeek: true }),
                  club.nextMeeting.bookTitle
                )}
              </p>
            )
          )}
        </div>
      </Link>
      {isJoinRequest && (
        <Button
          type="button"
          variant="link"
          className={styles.joinRequestCancel}
          onClick={props.onJoinRequestCancelClick}
        >
          {MY_CLUBS_TEXT.JOIN_REQUEST_CANCEL}
        </Button>
      )}
    </div>
  );
}
