import type { SVGProps } from 'react';

// 같은 X 모양을 쓰는 자리마다 Figma 에셋의 선 굵기와 크기가 달라 갈래로 고른다
const X_MARK_PATH = 'M6 6L18 18M18 6L6 18';

const X_MARK_ICON_VARIANT = {
  default: { size: 24, strokeWidth: '1.6', path: X_MARK_PATH },
  inviteShareDialog: { size: 24, strokeWidth: '1.5', path: X_MARK_PATH },
  memberRsvpRow: { size: 24, strokeWidth: '2.4', path: 'M7.2 7.2L16.8 16.8M16.8 7.2L7.2 16.8' },
  recordQuestionField: { size: 20, strokeWidth: '1.6', path: 'M5 5L15 15M15 5L5 15' },
  recordFormMobileHeader: { size: 24, strokeWidth: '2', path: 'M7 7L17 17M17 7L7 17' },
  voteCandidateField: { size: 20, strokeWidth: '1.6', path: 'M6 6L14 14M14 6L6 14' },
  selectedPhoto: { size: 14, strokeWidth: '1.6', path: 'M4 4L10 10M10 4L4 10' },
  serviceNoticeBanner: { size: 18, strokeWidth: '1.5', path: 'M5.25 5.25L12.75 12.75M12.75 5.25L5.25 12.75' },
  photoViewDialog: { size: 28, strokeWidth: '2', path: 'M8 8L20 20M20 8L8 20' },
} as const;

type XMarkIconVariant = keyof typeof X_MARK_ICON_VARIANT;

export function XMarkIcon({ variant = 'default', ...props }: SVGProps<SVGSVGElement> & { variant?: XMarkIconVariant }) {
  const { size, strokeWidth, path } = X_MARK_ICON_VARIANT[variant];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" {...props}>
      <path d={path} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}
