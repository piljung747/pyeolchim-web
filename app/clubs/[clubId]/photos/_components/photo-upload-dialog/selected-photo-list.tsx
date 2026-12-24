import { useEffect, useRef } from 'react';

import { SelectedPhoto } from './selected-photo';
import type { SelectedPhotoListProps } from './types';

const FOCUS_RING_PX = 2;

// 스크롤 막대가 칸을 줄이지 않게 격자의 폭을 팝업의 안쪽 폭에 맞추고 막대는 오른쪽 여백에 둔다. 높이에 더한 4 는 초점 테두리가 보일 자리다
const styles = {
  root: 'relative -my-0.5 -mr-6 -ml-0.5 max-h-[calc(var(--cell)*2.5+20px)] min-h-[calc(var(--cell)+4px)] overflow-y-auto py-0.5 pl-0.5 [--cell:calc((100cqw-24px)/4)] max-md:-mr-5',
  list: 'grid w-[100cqw] grid-cols-4 gap-2',
} as const;

export function SelectedPhotoList({ photoList, isDialogDisabled, onDelete }: SelectedPhotoListProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const followedScrollTopRef = useRef<number | null>(null);
  const isFollowStoppedRef = useRef(false);
  const uploadingIndex = photoList.findIndex((photo) => photo.selectedPhotoStat === 'UPLOADING');

  useEffect(() => {
    isFollowStoppedRef.current = false;
  }, [isDialogDisabled]);

  useEffect(() => {
    const root = rootRef.current;
    const cell = root?.querySelectorAll('li')[uploadingIndex];
    if (!root) return;
    if (cell && !isFollowStoppedRef.current) {
      const maxTop = cell.offsetTop - FOCUS_RING_PX;
      const minTop = cell.offsetTop + cell.offsetHeight + FOCUS_RING_PX - root.clientHeight;
      root.scrollTop = Math.min(maxTop, Math.max(minTop, root.scrollTop));
    }
    followedScrollTopRef.current = root.scrollTop;
  }, [uploadingIndex, photoList.length]);

  // 따라가며 옮긴 자리와 다르면 사람이 스크롤한 것이다
  const handleScroll = () => {
    if (rootRef.current?.scrollTop !== followedScrollTopRef.current) isFollowStoppedRef.current = true;
  };

  return (
    <div ref={rootRef} className={styles.root} onScroll={handleScroll}>
      <ul className={styles.list}>
        {photoList.map((photo, index) => (
          <SelectedPhoto
            key={photo.selectedPhotoId}
            photo={photo}
            photoNo={index + 1}
            isDialogDisabled={isDialogDisabled}
            onDelete={() => onDelete(photo.selectedPhotoId)}
          />
        ))}
      </ul>
    </div>
  );
}
