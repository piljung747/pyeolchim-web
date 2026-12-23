import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ClubImageFieldKey } from '@/services/club';

import { CLUB_IMAGE_FIELD_KEY_LIST, CLUB_REGISTER_TEXT } from '../constants';
import type { ClubImageFieldsProps } from '../types';

const LABEL_ID = 'club-register-image-label';

const FIELD_LABEL: Readonly<Record<ClubImageFieldKey, string>> = {
  representativeImage: CLUB_REGISTER_TEXT.REPRESENTATIVE_IMAGE,
  coverImage: CLUB_REGISTER_TEXT.COVER_IMAGE,
};

const styles = {
  root: 'flex flex-col gap-2',
  label: 'text-body-14-semibold text-text-primary',
  row: 'flex items-start gap-4',
  field: 'flex flex-col items-center gap-2',
  picture: 'relative overflow-hidden rounded-md bg-bg-muted',
  representativePicture: 'size-28',
  coverPicture: 'h-14.5 w-50',
  image: 'object-cover',
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  change: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  error: 'text-label-13-regular text-text-danger',
  help: 'text-label-13-regular text-text-tertiary',
  helpBreak: 'md:hidden',
};

export function ClubImageFields({ imageFields, errorMessage, disabled, onChangeClick }: ClubImageFieldsProps) {
  return (
    <div className={styles.root}>
      <span id={LABEL_ID} className={styles.label}>
        {CLUB_REGISTER_TEXT.IMAGE_LABEL}
      </span>
      <div role="group" aria-labelledby={LABEL_ID} className={styles.row}>
        {CLUB_IMAGE_FIELD_KEY_LIST.map((fieldKey) => {
          const { previewUri } = imageFields[fieldKey];
          const isCover = fieldKey === 'coverImage';
          return (
            <div key={fieldKey} className={styles.field}>
              <div className={cn(styles.picture, isCover ? styles.coverPicture : styles.representativePicture)}>
                <Image
                  src={previewUri}
                  alt={FIELD_LABEL[fieldKey]}
                  fill
                  sizes={isCover ? '200px' : '112px'}
                  unoptimized={previewUri.startsWith('blob:')}
                  className={styles.image}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={disabled}
                aria-label={`${FIELD_LABEL[fieldKey]} ${CLUB_REGISTER_TEXT.CHANGE_IMAGE}`}
                className={styles.change}
                onClick={() => onChangeClick(fieldKey)}
              >
                {CLUB_REGISTER_TEXT.CHANGE_IMAGE}
              </Button>
            </div>
          );
        })}
      </div>
      {errorMessage !== null && (
        <p role="alert" className={styles.error}>
          {errorMessage}
        </p>
      )}
      <p className={styles.help}>
        {CLUB_REGISTER_TEXT.IMAGE_HELP_FIRST}
        <br className={styles.helpBreak} /> {CLUB_REGISTER_TEXT.IMAGE_HELP_SECOND}
      </p>
    </div>
  );
}
