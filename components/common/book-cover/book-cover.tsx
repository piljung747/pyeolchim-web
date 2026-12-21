'use client';

import Image from 'next/image';
import { useState } from 'react';

import { cn } from '@/lib/utils';

interface BookCoverProps {
  src: string | null;
  alt: string;
  // 크기·반경·테두리는 쓰는 자리마다 달라서 호출부가 준다
  className?: string;
}

const styles = {
  root: 'relative shrink-0 overflow-hidden bg-bg-muted',
} as const;

const COVER_URI_PREFIX = 'https://';

// 카카오 표지 주소를 그대로 그린다. 최적화를 켜면 Next 서버가 표지를 내려받아 캐시에 남기는데, 서버는 운영정책 때문에 표지를 저장하지 않기로 했다
export function BookCover({ src, alt, className }: BookCoverProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  // 표지 주소는 외부 검색 결과를 서버가 그대로 옮긴 값이라 https 가 아니면 빈 표지로 둔다
  const isImageVisible = src !== null && src.startsWith(COVER_URI_PREFIX) && src !== failedSrc;

  return (
    <div className={cn(styles.root, className)}>
      {isImageVisible && (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
