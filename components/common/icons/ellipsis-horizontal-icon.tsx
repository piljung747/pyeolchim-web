import type { SVGProps } from 'react';

const ELLIPSIS_HORIZONTAL_ICON_VARIANT = {
  default: {
    size: 24,
    pathList: [
      'M6 13.6C6.88366 13.6 7.6 12.8837 7.6 12C7.6 11.1163 6.88366 10.4 6 10.4C5.11634 10.4 4.4 11.1163 4.4 12C4.4 12.8837 5.11634 13.6 6 13.6Z',
      'M12 13.6C12.8837 13.6 13.6 12.8837 13.6 12C13.6 11.1163 12.8837 10.4 12 10.4C11.1163 10.4 10.4 11.1163 10.4 12C10.4 12.8837 11.1163 13.6 12 13.6Z',
      'M18 13.6C18.8837 13.6 19.6 12.8837 19.6 12C19.6 11.1163 18.8837 10.4 18 10.4C17.1163 10.4 16.4 11.1163 16.4 12C16.4 12.8837 17.1163 13.6 18 13.6Z',
    ],
  },
  clubMemberMenu: {
    size: 20,
    pathList: [
      'M4 11.5C4.82843 11.5 5.5 10.8284 5.5 10C5.5 9.17157 4.82843 8.5 4 8.5C3.17157 8.5 2.5 9.17157 2.5 10C2.5 10.8284 3.17157 11.5 4 11.5Z',
      'M10 11.5C10.8284 11.5 11.5 10.8284 11.5 10C11.5 9.17157 10.8284 8.5 10 8.5C9.17157 8.5 8.5 9.17157 8.5 10C8.5 10.8284 9.17157 11.5 10 11.5Z',
      'M16 11.5C16.8284 11.5 17.5 10.8284 17.5 10C17.5 9.17157 16.8284 8.5 16 8.5C15.1716 8.5 14.5 9.17157 14.5 10C14.5 10.8284 15.1716 11.5 16 11.5Z',
    ],
  },
  clubHeaderMenu: {
    size: 20,
    pathList: [
      'M4.16667 11.5C4.99509 11.5 5.66667 10.8284 5.66667 10C5.66667 9.17157 4.99509 8.5 4.16667 8.5C3.33824 8.5 2.66667 9.17157 2.66667 10C2.66667 10.8284 3.33824 11.5 4.16667 11.5Z',
      'M10 11.5C10.8284 11.5 11.5 10.8284 11.5 10C11.5 9.17157 10.8284 8.5 10 8.5C9.17157 8.5 8.5 9.17157 8.5 10C8.5 10.8284 9.17157 11.5 10 11.5Z',
      'M15.8333 11.5C16.6618 11.5 17.3333 10.8284 17.3333 10C17.3333 9.17157 16.6618 8.5 15.8333 8.5C15.0049 8.5 14.3333 9.17157 14.3333 10C14.3333 10.8284 15.0049 11.5 15.8333 11.5Z',
    ],
  },
} as const;

type EllipsisHorizontalIconVariant = keyof typeof ELLIPSIS_HORIZONTAL_ICON_VARIANT;

export function EllipsisHorizontalIcon({
  variant = 'default',
  ...props
}: SVGProps<SVGSVGElement> & { variant?: EllipsisHorizontalIconVariant }) {
  const { size, pathList } = ELLIPSIS_HORIZONTAL_ICON_VARIANT[variant];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" {...props}>
      {pathList.map((path) => (
        <path key={path} d={path} fill="currentColor" />
      ))}
    </svg>
  );
}
