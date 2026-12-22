import Image from 'next/image';

import { toClubImageProps } from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubCoverImageProps } from '../types';

const styles = {
  root: 'relative aspect-[24/7] w-full overflow-hidden rounded-xl bg-bg-subtle md:rounded-2xl',
} as const;

export function ClubCoverImage({ coverImage }: ClubCoverImageProps) {
  const cover = toClubImageProps(coverImage, 'coverImage');

  return (
    <div className={styles.root}>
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
  );
}
