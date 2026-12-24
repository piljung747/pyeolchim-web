import type { ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';
import { RECORD_TYPE_TEXT, type RecordType } from '@/services/record';

// 375 회차 상세의 기록 카드와 회차 노트의 후기 카드만 시안의 배지 모양이 다르다
const RECORD_TYPE_BADGE_VARIANT = {
  default: { PRESENTATION: 'accentPoint', REFLECTION: 'subtle' },
  recordCardMobile: { PRESENTATION: 'subtle', REFLECTION: 'outline' },
  meetingNote: { PRESENTATION: 'accentPoint', REFLECTION: 'accentPoint' },
} as const satisfies Record<string, Record<RecordType, ComponentProps<typeof Badge>['variant']>>;

interface RecordTypeBadgeProps {
  recordType: RecordType;
  variant?: keyof typeof RECORD_TYPE_BADGE_VARIANT;
  className?: string;
}

export function RecordTypeBadge({ recordType, variant = 'default', className }: RecordTypeBadgeProps) {
  return (
    <Badge variant={RECORD_TYPE_BADGE_VARIANT[variant][recordType]} className={className}>
      {RECORD_TYPE_TEXT[recordType]}
    </Badge>
  );
}
