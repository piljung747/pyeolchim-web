import type { SVGProps } from 'react';

// 브랜드 가이드가 정한 심볼 색이라 currentColor 로 바꾸지 않는다
export function KakaoSymbolIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" {...props}>
      <path
        d="M9 1.2C4.36 1.2 0.6 4.17 0.6 7.82C0.6 10.18 2.17 12.25 4.54 13.42L3.74 16.36C3.67 16.62 3.96 16.83 4.19 16.68L7.69 14.36C8.12 14.41 8.55 14.44 9 14.44C13.64 14.44 17.4 11.47 17.4 7.82C17.4 4.17 13.64 1.2 9 1.2Z"
        fill="var(--social-kakao-symbol)"
      />
    </svg>
  );
}
