import type { SVGProps } from 'react';

export function BookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 4.5H8.5C8.7855 4.50285 9.06709 4.56679 9.32582 4.68753C9.58455 4.80828 9.81443 4.98301 10 5.2C10.1856 4.98301 10.4155 4.80828 10.6742 4.68753C10.9329 4.56679 11.2145 4.50285 11.5 4.5H16V15.5H11.5C11.1754 15.4816 10.8536 15.5692 10.583 15.7495C10.3125 15.9299 10.1079 16.1933 10 16.5C9.89214 16.1933 9.68753 15.9299 9.41699 15.7495C9.14645 15.5692 8.82463 15.4816 8.5 15.5H4V4.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
