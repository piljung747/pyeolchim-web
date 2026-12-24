import { useState } from 'react';

import { usePhotoThumbnail } from '@/hooks/queries/photo/use-photo-queries';

import { useBlobUri } from './use-blob-uri';
import { useLoadMoreOnVisible } from './use-load-more-on-visible';

// 사진첩은 한 번에 1,000장까지 오므로 setTarget 을 건 칸이 화면에 가까워졌을 때만 받는다
export const usePhotoThumbnailUri = (previewFileId: string) => {
  const [isNear, setIsNear] = useState(false);
  const setTarget = useLoadMoreOnVisible(() => setIsNear(true), !isNear);
  const { data: blob } = usePhotoThumbnail(previewFileId, { enabled: isNear });
  return { setTarget, blobUri: useBlobUri(blob) };
};
