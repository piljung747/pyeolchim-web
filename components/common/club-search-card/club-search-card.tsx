import Image from 'next/image';
import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import {
  CLUB_TYPE_TEXT,
  RECRUIT_STAT_TEXT,
  toClubImageProps,
  toClubScheduleRegionText,
  type ClubSearchItemResponse,
} from '@/services/club';

type ClubSearchCardMedia = 'photo' | 'book';

interface ClubSearchCardProps {
  club: ClubSearchItemResponse;
  media: ClubSearchCardMedia;
}

const CLUB_SEARCH_CARD_TEXT = {
  NEXT_MEETING_BOOK: (bookTitle: string) => `다음 모임 책 · ${bookTitle}`,
  MEMBER_COUNT: (count: number, maxMemberCount: number) => `${count}/${maxMemberCount}명`,
  JOIN_BLOCKED: '다시 신청할 수 없는 모임이에요',
} as const;

const styles = {
  root: 'flex h-40 items-center gap-4 overflow-hidden rounded-lg border border-border-default bg-bg-page px-5 py-4 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  photo: 'relative size-28 shrink-0 overflow-hidden rounded-md bg-bg-muted',
  book: 'h-27.75 w-19.5 rounded-sm',
  body: 'flex min-w-0 flex-1 flex-col gap-1.5',
  head: 'flex items-start justify-between gap-2',
  clubName: 'min-w-0 text-label-18-bold text-text-primary',
  clubNameTwoLine: 'line-clamp-2 break-keep wrap-break-word',
  clubNameOneLine: 'truncate',
  badgeGroup: 'flex shrink-0 items-start gap-1',
  nextMeetingBook: 'truncate text-label-14-medium text-text-secondary',
  meta: 'flex flex-col gap-0.5',
  scheduleRegion: 'truncate text-special-14-regular-17 text-text-secondary',
  memberCount: 'text-special-15-bold-18 text-text-primary',
  joinBlocked: 'truncate text-label-13-regular text-text-tertiary',
} as const;

function ClubSearchCardPhoto({ club }: { club: ClubSearchItemResponse }) {
  const representativeImage = toClubImageProps(club.representativeImage, 'representativeImage');
  return (
    <div className={styles.photo}>
      {representativeImage && (
        <Image
          src={representativeImage.src}
          alt=""
          fill
          sizes="112px"
          unoptimized={representativeImage.unoptimized}
          className="object-cover"
        />
      )}
    </div>
  );
}

export function ClubSearchCard({ club, media }: ClubSearchCardProps) {
  const bookTitle = club.nextMeeting?.bookTitle;
  const bookLine =
    bookTitle === undefined ? null : media === 'photo' ? CLUB_SEARCH_CARD_TEXT.NEXT_MEETING_BOOK(bookTitle) : bookTitle;
  // 막힘 줄이 더해져도 카드 높이를 지키려고 이 카드만 모임 이름을 한 줄에서 자른다
  const isJoinBlockedVisible = media === 'photo' && club.joinBlocked;

  return (
    <Link href={ROUTES.CLUB_INTRODUCTION(club.clubId)} className={styles.root}>
      {media === 'photo' ? (
        <ClubSearchCardPhoto club={club} />
      ) : (
        <BookCover src={club.nextMeeting?.bookCoverUri ?? null} alt="" className={styles.book} />
      )}
      <div className={styles.body}>
        <div className={styles.head}>
          <p className={cn(styles.clubName, isJoinBlockedVisible ? styles.clubNameOneLine : styles.clubNameTwoLine)}>
            {club.clubName}
          </p>
          <div className={styles.badgeGroup}>
            <Badge variant="outline">{CLUB_TYPE_TEXT[club.clubType]}</Badge>
            <Badge variant={club.recruitStat === 'OPEN' ? 'accentPoint' : 'muted'}>
              {RECRUIT_STAT_TEXT[club.recruitStat]}
            </Badge>
          </div>
        </div>
        {bookLine !== null && <p className={styles.nextMeetingBook}>{bookLine}</p>}
        <div className={styles.meta}>
          <p className={styles.scheduleRegion}>{toClubScheduleRegionText(club)}</p>
          <p className={styles.memberCount}>
            {CLUB_SEARCH_CARD_TEXT.MEMBER_COUNT(club.attendeeCount ?? club.memberCount, club.maxMemberCount)}
          </p>
        </div>
        {isJoinBlockedVisible && <p className={styles.joinBlocked}>{CLUB_SEARCH_CARD_TEXT.JOIN_BLOCKED}</p>}
      </div>
    </Link>
  );
}
