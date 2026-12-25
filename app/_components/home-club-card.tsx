import Image from 'next/image';
import Link from 'next/link';

import { ClubMemberRoleBadge } from '@/components/common/club-member-role-badge/club-member-role-badge';
import { UnreadCountBadge } from '@/components/common/unread-count-badge/unread-count-badge';
import { ROUTES } from '@/constants/routes';
import {
  CLUB_TYPE_TEXT,
  toClubImageProps,
  toDtText,
  toRegularScheduleText,
  type MyClubResponse,
} from '@/services/club';

import { HOME_TEXT } from '../constants';
import type { HomeClubCardProps } from '../types';

const styles = {
  root: 'flex items-start gap-3 rounded-lg border border-border-default p-4 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  image: 'relative size-12 shrink-0 overflow-hidden rounded-md bg-bg-subtle',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5 text-label-14-regular break-keep wrap-break-word text-text-secondary',
  // 두 열로 나뉜 좁은 폭에서는 숫자가 이름의 자리를 빼앗지 않게 아래 줄로 내린다
  head: 'flex items-center justify-between gap-2 md:max-lg:flex-wrap md:max-lg:gap-y-1.5',
  headBadges: 'flex shrink-0 items-center gap-1.5 md:max-lg:contents',
  unreadCount: 'flex shrink-0 md:max-lg:order-last md:max-lg:basis-full',
  clubName: 'min-w-0 truncate text-label-16-semibold text-text-primary md:max-lg:flex-1',
};

const toRegularScheduleLine = ({ clubType, regularSchedule }: MyClubResponse): string =>
  regularSchedule === null
    ? CLUB_TYPE_TEXT[clubType]
    : HOME_TEXT.REGULAR_SCHEDULE(CLUB_TYPE_TEXT[clubType], toRegularScheduleText(regularSchedule));

const toNextMeetingLine = ({ nextMeeting, preparingMeetingStartDtm, memberCount }: MyClubResponse): string => {
  const startDtm = nextMeeting?.startDtm ?? preparingMeetingStartDtm;
  return startDtm === null
    ? HOME_TEXT.MEMBER_COUNT(memberCount)
    : HOME_TEXT.NEXT_MEETING(toDtText(startDtm), memberCount);
};

export function HomeClubCard({ myClub, unreadCountList }: HomeClubCardProps) {
  const representativeImage = toClubImageProps(myClub.representativeImage, 'representativeImage');

  return (
    <Link href={ROUTES.CLUB_HOME(myClub.clubId)} className={styles.root}>
      <div className={styles.image}>
        {representativeImage && (
          <Image
            src={representativeImage.src}
            alt=""
            fill
            sizes="48px"
            unoptimized={representativeImage.unoptimized}
            className="object-cover"
          />
        )}
      </div>
      <div className={styles.body}>
        <div className={styles.head}>
          <p className={styles.clubName}>{myClub.clubName}</p>
          <div className={styles.headBadges}>
            {unreadCountList.some((unreadCount) => unreadCount > 0) && (
              <span className={styles.unreadCount}>
                <UnreadCountBadge unreadCountList={unreadCountList} />
              </span>
            )}
            <ClubMemberRoleBadge memberRole={myClub.myMemberRole} />
          </div>
        </div>
        <p>{toRegularScheduleLine(myClub)}</p>
        <p>{toNextMeetingLine(myClub)}</p>
      </div>
    </Link>
  );
}
