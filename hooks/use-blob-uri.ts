import { useEffect, useState } from 'react';

// 만든 주소와 Blob 을 함께 두어, Blob 이 바뀐 직후의 렌더가 앞 그림의 주소를 돌려주지 않게 한다
export const useBlobUri = (blob: Blob | null | undefined): string | null => {
  const [created, setCreated] = useState<{ blob: Blob; blobUri: string } | null>(null);

  useEffect(() => {
    if (!blob) return;
    const blobUri = URL.createObjectURL(blob);
    setCreated({ blob, blobUri });
    return () => {
      URL.revokeObjectURL(blobUri);
      setCreated(null);
    };
  }, [blob]);

  return created !== null && created.blob === blob ? created.blobUri : null;
};
