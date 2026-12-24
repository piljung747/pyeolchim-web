import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

import { MEETING_TEXT } from '../constants';
import type { MeetingPhotoBoxProps } from '../types';

const styles = {
  root: 'flex items-center gap-4 rounded-lg border border-border-default p-4 md:px-5',
  photoCount: 'min-w-0 flex-1 text-label-15-semibold text-text-primary',
  photosLink: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

export function MeetingPhotoBox({ clubId, meetingId, photoCount, className }: MeetingPhotoBoxProps) {
  return (
    <div className={cn(styles.root, className)}>
      <p className={styles.photoCount}>{MEETING_TEXT.PHOTO_COUNT(photoCount)}</p>
      <Button asChild variant="secondary" size="sm" className={styles.photosLink}>
        <Link href={ROUTES.PHOTOS(clubId, { meetingId })}>{MEETING_TEXT.PHOTOS_LINK}</Link>
      </Button>
    </div>
  );
}
