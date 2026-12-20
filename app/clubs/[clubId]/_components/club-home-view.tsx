import Image from 'next/image';

import { Badge } from '@/components/ui/badge';
import { CLUB_VISIBILITY_TEXT, DEFAULT_IMAGE_SRC, type ClubImage } from '@/services/club';
import { toPublicFileUri } from '@/services/file';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubHomeViewProps } from '../types';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-0 md:pt-10 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  cover: 'relative aspect-[24/7] w-full overflow-hidden rounded-xl bg-bg-subtle md:rounded-2xl',
  head: 'flex items-center gap-5 border-b border-border-default py-7',
  representativeImage: 'relative size-14 shrink-0 overflow-hidden rounded-full bg-bg-subtle md:size-18',
  group: 'flex min-w-0 flex-col gap-1.5',
  clubName: 'text-heading-24-bold break-words text-text-primary md:text-heading-32-bold',
  info: 'text-label-15-regular text-text-secondary',
} as const;

type ClubImageFieldKey = 'representativeImage' | 'coverImage';

// 올린 이미지는 공개 파일 주소라 Next 이미지 최적화를 거치지 않는다
const toImageSource = (image: ClubImage, fieldKey: ClubImageFieldKey) => {
  if (image.fileId !== null) return { src: toPublicFileUri(image.fileId), unoptimized: true };
  const defaultImageSrc = image.defaultImageId === null ? undefined : DEFAULT_IMAGE_SRC[image.defaultImageId]?.[fieldKey];
  return defaultImageSrc === undefined ? null : { src: defaultImageSrc, unoptimized: false };
};

export function ClubHomeView({ club }: ClubHomeViewProps) {
  const cover = toImageSource(club.coverImage, 'coverImage');
  const representative = toImageSource(club.representativeImage, 'representativeImage');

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
        <div className={styles.head}>
          <div className={styles.representativeImage}>
            {representative && (
              <Image
                src={representative.src}
                alt={CLUB_HOME_TEXT.REPRESENTATIVE_IMAGE}
                fill
                sizes="72px"
                unoptimized={representative.unoptimized}
                className="object-cover"
              />
            )}
          </div>
          <div className={styles.group}>
            <Badge>{CLUB_VISIBILITY_TEXT[club.visibility]}</Badge>
            <h1 className={styles.clubName}>{club.clubName}</h1>
            <p className={styles.info}>{CLUB_HOME_TEXT.MEMBER_COUNT(club.memberCount)}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
