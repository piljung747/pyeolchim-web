import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { CLUB_TYPE_TEXT, DEFAULT_IMAGE_SRC, RECRUIT_STAT_TEXT } from '@/services/club';

import { SERVICE_INTRODUCTION_TEXT } from '../constants';
import type { ExampleClubCardProps } from '../types';

const styles = {
  root: 'flex h-full flex-col gap-2.5 rounded-lg border border-border-default bg-bg-page p-4 outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  head: 'flex items-center gap-3',
  image: 'relative size-14 shrink-0 overflow-hidden rounded-md bg-bg-muted',
  headBody: 'flex min-w-0 flex-1 flex-col gap-1.5',
  badgeGroup: 'flex gap-1',
  clubName: 'line-clamp-2 text-label-16-semibold break-keep wrap-break-word text-text-primary',
  book: 'flex items-center gap-2',
  bookCover: 'h-7 w-5 rounded-xs',
  bookTitle: 'min-w-0 truncate text-label-14-medium text-text-secondary',
  scheduleRegion: 'text-special-14-regular-17 break-keep text-text-secondary',
  memberCount: 'text-special-15-bold-18 text-text-primary',
} as const;

export function ExampleClubCard({ exampleClub }: ExampleClubCardProps) {
  const { clubName, clubType, defaultImageId, bookTitle, scheduleRegionText, memberCount, maxMemberCount } = exampleClub;
  const [isImageFailed, setIsImageFailed] = useState(false);

  return (
    <Link href={ROUTES.CLUB_SEARCH} className={styles.root}>
      <div className={styles.head}>
        <div className={styles.image}>
          {!isImageFailed && (
            <Image
              src={DEFAULT_IMAGE_SRC[defaultImageId].representativeImage}
              alt=""
              fill
              sizes="56px"
              className="object-cover"
              onError={() => setIsImageFailed(true)}
            />
          )}
        </div>
        <div className={styles.headBody}>
          <div className={styles.badgeGroup}>
            <Badge variant="outline">{CLUB_TYPE_TEXT[clubType]}</Badge>
            <Badge variant="accentPoint">{RECRUIT_STAT_TEXT.OPEN}</Badge>
          </div>
          <p className={styles.clubName}>{clubName}</p>
        </div>
      </div>
      <div className={styles.book}>
        <BookCover src={null} alt="" className={styles.bookCover} />
        <p className={styles.bookTitle}>{bookTitle}</p>
      </div>
      <p className={styles.scheduleRegion}>{scheduleRegionText}</p>
      <p className={styles.memberCount}>{SERVICE_INTRODUCTION_TEXT.MEMBER_COUNT(memberCount, maxMemberCount)}</p>
    </Link>
  );
}
