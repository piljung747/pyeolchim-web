import type { ReactNode } from 'react';

import type { ClubImageFieldKey } from '@/services/club';

import { CLUB_IMAGE_DIALOG_TEXT } from '../../constants';

export interface ClubImagePreviewProps {
  fieldKey: ClubImageFieldKey;
  clubName: string;
  children: ReactNode;
}

const styles = {
  root: 'flex flex-col gap-2',
  label: 'text-label-13-semibold text-text-secondary',
  caption: 'text-caption-12-regular text-text-tertiary',
  coverImage: 'relative aspect-[592/173] w-full overflow-hidden rounded-md bg-bg-muted',
  representativeRow: 'flex items-center gap-5',
  representativeImage: 'relative size-24 shrink-0 overflow-hidden rounded-md bg-bg-muted',
  representativeName: 'min-w-0 truncate text-label-18-bold text-text-primary',
};

export function ClubImagePreview({ fieldKey, clubName, children }: ClubImagePreviewProps) {
  if (fieldKey === 'coverImage') {
    return (
      <div className={styles.root}>
        <p className={styles.label}>{CLUB_IMAGE_DIALOG_TEXT.COVER_PREVIEW_LABEL}</p>
        <div className={styles.coverImage}>{children}</div>
        <p className={styles.caption}>{CLUB_IMAGE_DIALOG_TEXT.COVER_PREVIEW_CAPTION}</p>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <p className={styles.label}>{CLUB_IMAGE_DIALOG_TEXT.REPRESENTATIVE_PREVIEW_LABEL}</p>
      <div className={styles.representativeRow}>
        <div className={styles.representativeImage}>{children}</div>
        <p className={styles.representativeName}>{clubName.trim() || CLUB_IMAGE_DIALOG_TEXT.CLUB_NAME_FALLBACK}</p>
      </div>
      <p className={styles.caption}>{CLUB_IMAGE_DIALOG_TEXT.REPRESENTATIVE_PREVIEW_CAPTION}</p>
    </div>
  );
}
