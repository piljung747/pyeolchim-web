import Link from 'next/link';

import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toPhotoAltText } from '@/services/photo';

import { PhotoThumbnail } from '../../../../_components/photo-thumbnail';
import { MEETING_NOTE_PHOTO_TEXT, MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNotePhotoSectionProps } from '../types';

const styles = {
  root: 'max-md:pb-8 max-md:[&_h2+p]:text-label-17-bold max-md:[&_h2+p]:text-text-brand',
  photosLink:
    'max-md:h-auto max-md:rounded-sm max-md:border-0 max-md:px-0 max-md:text-label-13-semibold max-md:text-text-secondary',
  arrow: 'md:hidden',
  list: 'grid grid-cols-4 gap-1.5 md:gap-4',
  photo:
    'block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2',
  thumbnail: 'rounded-md',
} as const;

export function MeetingNotePhotoSection({
  clubId,
  meetingId,
  photoCount,
  photoList,
  className,
}: MeetingNotePhotoSectionProps) {
  return (
    <SectionFrame
      title={MEETING_NOTE_PHOTO_TEXT.TITLE}
      titleSideText={MEETING_NOTE_PHOTO_TEXT.PHOTO_COUNT(photoCount)}
      className={cn(className, styles.root)}
      action={
        <Button asChild variant="secondary" className={styles.photosLink}>
          <Link href={ROUTES.PHOTOS(clubId, { meetingId })}>
            <span>
              {MEETING_NOTE_PHOTO_TEXT.PHOTOS_LINK}
              <span aria-hidden="true" className={styles.arrow}>
                {MEETING_NOTE_TEXT.LINK_ARROW}
              </span>
            </span>
          </Link>
        </Button>
      }
    >
      <ul className={styles.list}>
        {photoList.map((photo) => (
          <li key={photo.photoId}>
            <Link
              href={ROUTES.PHOTOS(clubId, { photoId: photo.photoId })}
              aria-label={toPhotoAltText(photo)}
              className={styles.photo}
            >
              <PhotoThumbnail
                previewFileId={photo.previewFileId}
                isHidden={photo.hidden}
                className={styles.thumbnail}
              />
            </Link>
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
