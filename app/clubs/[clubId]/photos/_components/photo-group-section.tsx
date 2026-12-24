import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toPhotoAltText, toPhotoGroupMeetingText, toPhotoGroupText } from '@/services/photo';

import { PhotoThumbnail } from '../../_components/photo-thumbnail';
import { PHOTOS_ID, PHOTOS_TEXT, VISIBLE_PHOTO_COUNT } from '../constants';
import type { PhotoGroupSectionProps } from '../types';

const styles = {
  root: 'max-md:pt-5',
  head: 'flex scroll-mt-6 items-center gap-2',
  title: 'flex min-w-0 items-center gap-2 max-md:flex-col max-md:items-start max-md:gap-1',
  // 누름 영역 44 를 채우되, 책 제목이 길어 줄이 늘면 글을 모두 덮는다
  link: 'relative rounded-sm outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:min-h-full before:-translate-y-1/2 focus-visible:ring-2 focus-visible:ring-border-focus',
  groupText: 'min-w-0 text-label-16-semibold wrap-anywhere text-text-primary max-md:hidden',
  photoCount: 'shrink-0 text-label-14-regular text-text-tertiary max-md:hidden',
  chevron: 'shrink-0 max-md:hidden',
  mobileMeetingText: 'text-label-14-bold text-text-primary md:hidden',
  mobileBookText: 'text-caption-12-regular wrap-anywhere text-text-tertiary md:hidden',
  upload:
    'ml-auto before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 max-md:h-auto max-md:border-0 max-md:px-0 max-md:text-label-13-semibold max-md:text-text-brand max-md:disabled:bg-transparent',
  photoList:
    'mt-2.5 grid grid-cols-3 gap-0.5 max-md:-mx-5 md:mt-4 md:grid-cols-4 md:gap-4 lg:grid-cols-5 xl:grid-cols-6',
  photo:
    'relative block w-full outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-border-focus md:rounded-md md:focus-visible:ring-offset-2',
  thumbnail: 'md:rounded-md',
  // 위로는 격자와의 간격의 반까지만 넓혀 사진을 덮지 않게 한다
  more: 'relative mt-3 rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-top-1.5 before:-bottom-4.25 focus-visible:ring-2 focus-visible:ring-border-focus md:mt-4 md:before:-top-2 md:before:-bottom-3.75',
} as const;

export function PhotoGroupSection({
  clubId,
  photoGroup,
  isUploadDisabled,
  onUpload,
  onPhotoClick,
}: PhotoGroupSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const firstExpandedPhotoRef = useRef<HTMLButtonElement>(null);

  const { meetingId, bookTitle, photoCount, photoList } = photoGroup;
  const visiblePhotoList = isExpanded ? photoList : photoList.slice(0, VISIBLE_PHOTO_COUNT);
  const morePhotoCount = photoList.length - visiblePhotoList.length;
  const groupText = toPhotoGroupText(photoGroup);
  const photoCountText = PHOTOS_TEXT.GROUP_PHOTO_COUNT(photoCount);

  // 누른 더 보기 버튼이 사라져 초점을 잃으므로 새로 보인 첫 사진으로 옮긴다
  useEffect(() => {
    if (isExpanded) firstExpandedPhotoRef.current?.focus();
  }, [isExpanded]);

  const title = (
    <>
      <span className={styles.groupText}>{groupText}</span>
      <span className={styles.photoCount}>{photoCountText}</span>
      <span className={styles.mobileMeetingText}>{toPhotoGroupMeetingText(photoGroup)}</span>
      <span className={styles.mobileBookText}>
        {bookTitle === null ? photoCountText : `${bookTitle} · ${photoCountText}`}
      </span>
    </>
  );

  return (
    <section aria-label={groupText} className={styles.root}>
      <div id={PHOTOS_ID.GROUP(meetingId)} className={styles.head}>
        {meetingId === null ? (
          <div className={styles.title}>{title}</div>
        ) : (
          <>
            <Link
              id={PHOTOS_ID.GROUP_LINK(meetingId)}
              href={ROUTES.MEETING(clubId, meetingId)}
              className={cn(styles.title, styles.link)}
            >
              {title}
              <ChevronRightIcon variant="voteRow" className={styles.chevron} />
            </Link>
            <Button
              id={PHOTOS_ID.GROUP_UPLOAD(meetingId)}
              type="button"
              variant="secondary"
              size="sm"
              disabled={isUploadDisabled}
              aria-describedby={isUploadDisabled ? PHOTOS_ID.UPLOAD_UNAVAILABLE : undefined}
              className={styles.upload}
              onClick={() => onUpload(meetingId)}
            >
              {PHOTOS_TEXT.GROUP_UPLOAD}
            </Button>
          </>
        )}
      </div>
      <ul className={styles.photoList}>
        {visiblePhotoList.map((photo, index) => (
          <li key={photo.photoId}>
            <button
              ref={index === VISIBLE_PHOTO_COUNT ? firstExpandedPhotoRef : undefined}
              id={PHOTOS_ID.PHOTO(photo.photoId)}
              type="button"
              aria-label={toPhotoAltText(photo)}
              className={styles.photo}
              onClick={() => onPhotoClick(photo.photoId)}
            >
              <PhotoThumbnail
                previewFileId={photo.previewFileId}
                isHidden={photo.hidden}
                className={styles.thumbnail}
              />
            </button>
          </li>
        ))}
      </ul>
      {morePhotoCount > 0 && (
        <button
          id={PHOTOS_ID.GROUP_MORE(meetingId)}
          type="button"
          className={styles.more}
          onClick={() => setIsExpanded(true)}
        >
          {PHOTOS_TEXT.MORE(morePhotoCount)}
        </button>
      )}
    </section>
  );
}
