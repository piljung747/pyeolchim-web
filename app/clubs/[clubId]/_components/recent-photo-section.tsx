import Link from 'next/link';

import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { toPhotoAltText } from '@/services/photo';

import { CLUB_HOME_TEXT } from '../constants';
import type { RecentPhotoSectionProps } from '../types';
import { PhotoThumbnail } from './photo-thumbnail';

const styles = {
  photosLink: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  list: 'grid grid-cols-4 gap-1.5 md:gap-3',
  photo: 'rounded-md md:aspect-[239/180] md:rounded-[10px]',
} as const;

export function RecentPhotoSection({ clubId, recentPhotoList }: RecentPhotoSectionProps) {
  if (recentPhotoList.length === 0) return null;

  return (
    <SectionFrame
      title={CLUB_HOME_TEXT.RECENT_PHOTO_TITLE}
      action={
        <Button asChild variant="secondary" size="sm" className={styles.photosLink}>
          <Link href={ROUTES.PHOTOS(clubId)}>{CLUB_HOME_TEXT.PHOTOS_LINK}</Link>
        </Button>
      }
    >
      <ul className={styles.list}>
        {recentPhotoList.map((recentPhoto) => (
          <li key={recentPhoto.photoId}>
            <PhotoThumbnail
              previewFileId={recentPhoto.previewFileId}
              alt={toPhotoAltText(recentPhoto)}
              className={styles.photo}
            />
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
