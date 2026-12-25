import type { SVGProps } from 'react';

export function PersonPlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M24 18C24 21.3137 21.3137 24 18 24C14.6863 24 12 21.3137 12 18C12 14.6863 14.6863 12 18 12C21.3137 12 24 14.6863 24 18Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M8 38C8 32 12.5 28 18 28C23.5 28 28 32 28 38M34 16V28M28 22H40"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
