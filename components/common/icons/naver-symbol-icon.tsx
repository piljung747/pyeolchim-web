import type { SVGProps } from 'react';

// 브랜드 가이드가 정한 심볼 색이라 currentColor 로 바꾸지 않는다
export function NaverSymbolIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" {...props}>
      <path d="M9.49375 7.49L4.29625 0H0V14H4.50625V6.51L9.70375 14H14V0H9.49375V7.49Z" fill="var(--social-naver-symbol)" />
    </svg>
  );
}
