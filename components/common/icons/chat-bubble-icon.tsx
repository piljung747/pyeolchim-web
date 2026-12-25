import type { SVGProps } from 'react';

export function ChatBubbleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M14 10H34A4 4 0 0 1 38 14V28A4 4 0 0 1 34 32H22L14 38V32A4 4 0 0 1 10 28V14A4 4 0 0 1 14 10Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
