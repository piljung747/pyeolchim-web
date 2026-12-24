'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ClubImageUpdateDialog } from '@/features/club';
import { isClubManager, toClubImageProps } from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubCoverImageProps } from '../types';

const styles = {
  root: 'relative aspect-[24/7] w-full overflow-hidden rounded-xl bg-bg-subtle md:rounded-2xl',
  update:
    'absolute right-2 bottom-2 before:absolute before:inset-x-0 before:-inset-y-1.75 md:right-4 md:bottom-4',
} as const;

export function ClubCoverImage({ club, photoSelectable }: ClubCoverImageProps) {
  const updateButtonRef = useRef<HTMLButtonElement>(null);
  const [isClubImageUpdateDialogOpen, setIsClubImageUpdateDialogOpen] = useState(false);
  const cover = toClubImageProps(club.coverImage, 'coverImage');
  const isUpdatable = isClubManager(club.myMemberRole) && !club.clubClosed;

  return (
    <>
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
        {isUpdatable && (
          <Button
            ref={updateButtonRef}
            type="button"
            variant="secondary"
            size="sm"
            className={styles.update}
            onClick={() => setIsClubImageUpdateDialogOpen(true)}
          >
            {CLUB_HOME_TEXT.COVER_IMAGE_UPDATE}
          </Button>
        )}
      </div>
      {isUpdatable && isClubImageUpdateDialogOpen && (
        <ClubImageUpdateDialog
          clubId={club.clubId}
          fieldKey="coverImage"
          clubImage={club.coverImage}
          clubName={club.clubName}
          photoSelectable={photoSelectable}
          onClose={() => setIsClubImageUpdateDialogOpen(false)}
          onFocusReturn={() => updateButtonRef.current?.focus({ preventScroll: true })}
        />
      )}
    </>
  );
}
