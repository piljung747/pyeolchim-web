import type { SVGProps } from 'react';

export function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M17.5 17.5L13.625 13.625M9 15.5C10.7239 15.5 12.3772 14.8152 13.5962 13.5962C14.8152 12.3772 15.5 10.7239 15.5 9C15.5 7.27609 14.8152 5.62279 13.5962 4.40381C12.3772 3.18482 10.7239 2.5 9 2.5C7.27609 2.5 5.62279 3.18482 4.40381 4.40381C3.18482 5.62279 2.5 7.27609 2.5 9C2.5 10.7239 3.18482 12.3772 4.40381 13.5962C5.62279 14.8152 7.27609 15.5 9 15.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
