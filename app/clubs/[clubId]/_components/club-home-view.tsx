import Image from 'next/image';

import { toClubImageProps } from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubHomeViewProps } from '../types';
import { ClubHeader } from './club-header';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-0 md:pt-10 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  cover: 'relative aspect-[24/7] w-full overflow-hidden rounded-xl bg-bg-subtle md:rounded-2xl',
} as const;

export function ClubHomeView({ club, onInviteClick }: ClubHomeViewProps) {
  const cover = toClubImageProps(club.coverImage, 'coverImage');

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.cover}>
          {cover && (
            <Image
              src={cover.src}
              alt={CLUB_HOME_TEXT.COVER_IMAGE}
              fill
              priority
              sizes="(min-width: 768px) 1440px, 100vw"
              unoptimized={cover.unoptimized}
              className="object-cover"
            />
          )}
        </div>
        <ClubHeader club={club} selectedTab="home" onInviteClick={onInviteClick} />
      </div>
    </main>
  );
}
