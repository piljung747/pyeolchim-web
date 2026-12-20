import type { SVGProps } from 'react';

// 책갈피는 Figma 에서 accent/point 로 고정된 색이라 currentColor 가 아니라 그 토큰을 쓴다
export function MenuBookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M4 6H20M4 12H13.5M4 18H20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M16 6V13.6L17.75 12.1L19.5 13.6V6"
        fill="var(--accent-point)"
        stroke="var(--accent-point)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
