import type { SVGProps } from 'react';

const LOCK_ICON_VARIANT = {
  default: {
    size: 14,
    strokeWidth: '1.16667',
    pathList: [
      {
        d: 'M3.5 6.41667H10.5C11.1443 6.41667 11.6667 6.939 11.6667 7.58333V11.0833C11.6667 11.7277 11.1443 12.25 10.5 12.25H3.5C2.85567 12.25 2.33333 11.7277 2.33333 11.0833V7.58333C2.33333 6.939 2.85567 6.41667 3.5 6.41667Z',
      },
      {
        d: 'M4.66667 6.41667V4.08333C4.66667 3.4645 4.9125 2.871 5.35008 2.43342C5.78767 1.99583 6.38116 1.75 7 1.75C7.61884 1.75 8.21233 1.99583 8.64992 2.43342C9.0875 2.871 9.33333 3.4645 9.33333 4.08333V6.41667',
        strokeLinecap: 'round',
      },
    ],
  },
  clubTab: {
    size: 16,
    strokeWidth: '1.4',
    pathList: [
      {
        d: 'M4.5 7V5.2C4.5 4.27174 4.86875 3.3815 5.52513 2.72513C6.1815 2.06875 7.07174 1.7 8 1.7C8.92826 1.7 9.8185 2.06875 10.4749 2.72513C11.1313 3.3815 11.5 4.27174 11.5 5.2V7M3.5 7H12.5V13H3.5V7Z',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
    ],
  },
  managerChatBanner: {
    size: 16,
    strokeWidth: '1.4',
    pathList: [
      {
        d: 'M5 7H11C11.8284 7 12.5 7.67157 12.5 8.5V12C12.5 12.8284 11.8284 13.5 11 13.5H5C4.17157 13.5 3.5 12.8284 3.5 12V8.5C3.5 7.67157 4.17157 7 5 7Z',
      },
      {
        d: 'M5.5 7V5C5.5 4.33696 5.76339 3.70107 6.23223 3.23223C6.70107 2.76339 7.33696 2.5 8 2.5C8.66304 2.5 9.29893 2.76339 9.76777 3.23223C10.2366 3.70107 10.5 4.33696 10.5 5V7',
      },
    ],
  },
} as const;

type LockIconVariant = keyof typeof LOCK_ICON_VARIANT;

export function LockIcon({ variant = 'default', ...props }: SVGProps<SVGSVGElement> & { variant?: LockIconVariant }) {
  const { size, strokeWidth, pathList } = LOCK_ICON_VARIANT[variant];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" {...props}>
      {pathList.map((path) => (
        <path key={path.d} {...path} stroke="currentColor" strokeWidth={strokeWidth} />
      ))}
    </svg>
  );
}
