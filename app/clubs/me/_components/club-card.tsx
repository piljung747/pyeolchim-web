import Image from 'next/image';
import Link from 'next/link';

import { ClubMemberRoleBadge } from '@/components/common/club-member-role-badge/club-member-role-badge';
import { UnreadCountBadge } from '@/components/common/unread-count-badge/unread-count-badge';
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
  type MyClubResponse,
} from '@/services/club';

import { MY_CLUBS_TEXT } from '../constants';
import type { ClubCardProps } from '../types';

const styles = {
  container: 'relative',
  root: 'flex items-start gap-5 rounded-lg border border-border-default bg-bg-page p-5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  thumbnail: 'relative size-24 shrink-0 overflow-hidden rounded-md bg-bg-subtle',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5',
  // 숫자와 가장 넓은 배지가 한 줄에 들어가지 않으면 숫자만 윗줄로 올린다
  head: 'flex flex-wrap-reverse items-end gap-1.5',
  badgeRow: 'flex min-w-0 flex-1 flex-wrap items-center gap-1.5',
  // [신청 취소] 는 링크 밖에 겹쳐 두므로 배지가 그 밑으로 들어가지 않게 자리를 비운다
  badgeRowWithCancel: 'pr-17',
  badgeRowWithUnreadCount: 'min-w-min',
  // 배지 줄이 바뀌어도 높이 24 인 첫 줄의 가운데에 둔다
  unreadCount: 'mt-0.75 ml-auto',
  clubName: 'truncate text-label-18-bold text-text-primary',
  regularSchedule: 'text-label-14-regular text-text-secondary',
  nextMeeting: 'truncate text-label-14-medium text-text-brand',
  joinRequestCancel: 'absolute top-4.25 right-5',
};

const toNextMeetingLine = ({ nextMeeting, preparingMeetingStartDtm }: MyClubResponse): string | null => {
  const startDtm = nextMeeting?.startDtm ?? preparingMeetingStartDtm;
  return startDtm === null
    ? null
    : MY_CLUBS_TEXT.NEXT_MEETING(
        toDtText(startDtm, { hasDayOfWeek: true }),
        nextMeeting?.bookTitle ?? MY_CLUBS_TEXT.BOOK_PREPARING
      );
};

export function ClubCard(props: ClubCardProps) {
  const isJoinRequest = 'myJoinRequest' in props;
  const club = isJoinRequest ? props.myJoinRequest : props.myClub;
  const representative = toClubImageProps(club.representativeImage, 'representativeImage');
  const nextMeetingLine = isJoinRequest
    ? MY_CLUBS_TEXT.JOIN_REQUEST_DT(toDtText(props.myJoinRequest.requestDtm))
    : toNextMeetingLine(props.myClub);
  const hasUnreadChat = !isJoinRequest && props.unreadCountList.some((unreadCount) => unreadCount > 0);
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
          <div className={styles.head}>
            <div
              className={cn(
                styles.badgeRow,
                isJoinRequest ? styles.badgeRowWithCancel : hasUnreadChat && styles.badgeRowWithUnreadCount
              )}
            >
              {!isJoinRequest && <ClubMemberRoleBadge memberRole={props.myClub.myMemberRole} />}
              <Badge>{CLUB_VISIBILITY_TEXT[club.visibility]}</Badge>
              <Badge>{CLUB_TYPE_TEXT[club.clubType]}</Badge>
              {isJoinRequest && <Badge variant="accentPoint">{MY_CLUBS_TEXT.JOIN_REQUEST_WAITING_APPROVAL}</Badge>}
              {pendingJoinRequestCount !== null && pendingJoinRequestCount > 0 && (
                <Badge variant="accentPoint">{MY_CLUBS_TEXT.PENDING_JOIN_REQUEST_COUNT(pendingJoinRequestCount)}</Badge>
              )}
            </div>
            {!isJoinRequest && (
              <UnreadCountBadge unreadCountList={props.unreadCountList} className={styles.unreadCount} />
            )}
          </div>
          <p className={styles.clubName}>{club.clubName}</p>
          {club.regularSchedule && (
            <p className={styles.regularSchedule}>{toRegularScheduleText(club.regularSchedule)}</p>
          )}
          {nextMeetingLine !== null && <p className={styles.nextMeeting}>{nextMeetingLine}</p>}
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
