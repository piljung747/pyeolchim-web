import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { Button } from '@/components/ui/button';
import { DialogClose } from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { cn } from '@/lib/utils';
import { toDtTextWithYear, toMemberNickname } from '@/services/club';
import { OUTSIDE_MEETING_PHOTO_TEXT } from '@/services/photo';

import { PHOTO_VIEW_DIALOG_TEXT } from './constants';
import { PhotoMenu } from './photo-menu';
import { PhotoViewImage } from './photo-view-image';
import type { PhotoViewProps } from './types';

const styles = {
  head: 'grid w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center px-3 max-md:h-13 md:h-14 md:px-10',
  close:
    'relative flex size-7 items-center justify-center rounded-md outline-none before:absolute before:-inset-2 focus-visible:ring-2 focus-visible:ring-border-focus max-md:size-6 max-md:before:-inset-2.5',
  closeIcon: 'max-md:size-6',
  photoNo: 'text-label-16-semibold max-md:text-label-15-semibold',
  menu: 'justify-self-end',
  guide: 'flex shrink-0 items-center justify-center px-5 md:h-8',
  guideText: 'text-center text-label-14-medium break-keep max-md:text-label-13-medium',
  stage: 'relative flex w-full justify-center max-md:min-h-0 max-md:flex-1 md:h-[min(720px,calc(100dvh-208px))] md:shrink-0',
  // 영역에서 72 떨어뜨리고, 자리가 모자라면 화면 끝에서 24 를 지킨다. 660 은 영역의 반 540 에 72 와 화살표 48 을 더한 값이다
  arrow:
    'absolute top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-overlay-white/14 outline-none before:absolute before:-inset-0.5 focus-visible:ring-2 focus-visible:ring-border-focus aria-disabled:opacity-40 max-md:size-10 max-md:bg-overlay-black/55',
  prevArrow: 'left-3 md:left-[max(24px,calc(50%-660px))]',
  nextArrow: 'right-3 md:right-[max(24px,calc(50%-660px))]',
  foot: 'flex w-full shrink-0 items-center justify-between gap-4 max-md:min-h-[calc(64px+env(safe-area-inset-bottom))] max-md:px-5 max-md:pb-[env(safe-area-inset-bottom)] md:mt-6 md:h-12 md:w-[min(1080px,calc(100%-192px))]',
  caption: 'min-w-0 text-label-15-medium wrap-anywhere max-md:text-label-13-medium',
} as const;

export function PhotoView({
  photo,
  meetingNo,
  photoNo,
  photoCount,
  isPrevDisabled,
  isNextDisabled,
  isSaving,
  closeButtonRef,
  menuProps,
  onPrevClick,
  onNextClick,
  onSave,
  ...imageProps
}: PhotoViewProps) {
  const isMobile = useIsMobile();
  const rememberSaveButton = useReturnFocus(isSaving, () => {});
  const captionText = [
    toMemberNickname(photo.nickname),
    toDtTextWithYear(photo.uploadDtm),
    meetingNo === null ? OUTSIDE_MEETING_PHOTO_TEXT : PHOTO_VIEW_DIALOG_TEXT.MEETING_NO(meetingNo),
  ].join(' · ');

  return (
    <>
      <div className={styles.head}>
        <DialogClose ref={closeButtonRef} aria-label={PHOTO_VIEW_DIALOG_TEXT.CLOSE} className={styles.close}>
          <XMarkIcon variant="photoViewDialog" className={styles.closeIcon} />
        </DialogClose>
        <p aria-live="polite" className={styles.photoNo}>
          {PHOTO_VIEW_DIALOG_TEXT.PHOTO_NO(photoNo, photoCount)}
        </p>
        {menuProps.menuActionList.length > 0 && (
          <div className={styles.menu}>
            <PhotoMenu {...menuProps} />
          </div>
        )}
      </div>
      <div className={styles.guide}>
        {photo.hidden && <p className={styles.guideText}>{PHOTO_VIEW_DIALOG_TEXT.HIDDEN_GUIDE}</p>}
      </div>
      <div className={styles.stage}>
        {photoCount > 1 && (
          <>
            <button
              type="button"
              aria-label={PHOTO_VIEW_DIALOG_TEXT.PREV_PHOTO}
              aria-disabled={isPrevDisabled}
              className={cn(styles.arrow, styles.prevArrow)}
              onClick={onPrevClick}
            >
              <ChevronLeftIcon variant="photoViewDialog" />
            </button>
            <button
              type="button"
              aria-label={PHOTO_VIEW_DIALOG_TEXT.NEXT_PHOTO}
              aria-disabled={isNextDisabled}
              className={cn(styles.arrow, styles.nextArrow)}
              onClick={onNextClick}
            >
              <ChevronRightIcon variant="photoViewDialog" />
            </button>
          </>
        )}
        <PhotoViewImage photo={photo} {...imageProps} />
      </div>
      <div className={styles.foot}>
        <p className={styles.caption}>{captionText}</p>
        <Button
          type="button"
          variant="secondary"
          size={isMobile ? 'md' : 'lg'}
          isPending={isSaving}
          onClick={(event) => {
            rememberSaveButton(event);
            onSave();
          }}
        >
          {PHOTO_VIEW_DIALOG_TEXT.SAVE}
        </Button>
      </div>
    </>
  );
}
