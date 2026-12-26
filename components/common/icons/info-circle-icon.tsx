import type { SVGProps } from 'react';

export function InfoCircleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" {...props}>
      <path
        d="M14 8C14 11.3137 11.3137 14 8 14C4.68629 14 2 11.3137 2 8C2 4.68629 4.68629 2 8 2C11.3137 2 14 4.68629 14 8Z"
        stroke="currentColor"
        strokeWidth="1.33333"
      />
      <path d="M8 7.33333V10.6667M8 5.33333H8.00667" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" />
    </svg>
  );
}
