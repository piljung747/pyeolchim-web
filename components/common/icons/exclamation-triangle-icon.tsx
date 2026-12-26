import type { SVGProps } from 'react';

export function ExclamationTriangleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 2.5L1.66667 16.6667H18.3333L10 2.5Z"
        stroke="currentColor"
        strokeWidth="1.66667"
        strokeLinejoin="round"
      />
      <path d="M10 8.33333V11.6667" stroke="currentColor" strokeWidth="1.66667" strokeLinecap="round" />
      <path
        d="M10 15.1667C10.5523 15.1667 11 14.719 11 14.1667C11 13.6144 10.5523 13.1667 10 13.1667C9.44772 13.1667 9 13.6144 9 14.1667C9 14.719 9.44772 15.1667 10 15.1667Z"
        fill="currentColor"
      />
    </svg>
  );
}
