import type { SVGProps } from 'react';

export function BellIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 3.5C8.96 3.5 6.5 5.96 6.5 9V13.2L5 16.5H19L17.5 13.2V9C17.5 5.96 15.04 3.5 12 3.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M10 19.5C10 20.0304 10.2107 20.5391 10.5858 20.9142C10.9609 21.2893 11.4696 21.5 12 21.5C12.5304 21.5 13.0391 21.2893 13.4142 20.9142C13.7893 20.5391 14 20.0304 14 19.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
