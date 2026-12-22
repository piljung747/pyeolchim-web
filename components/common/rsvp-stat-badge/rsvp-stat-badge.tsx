import type { ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';
import { RSVP_STAT_TEXT, type RsvpStat } from '@/services/club';

interface RsvpStatBadgeProps {
  rsvpStat: RsvpStat;
}

const RSVP_STAT_BADGE_VARIANT: Readonly<Record<RsvpStat, ComponentProps<typeof Badge>['variant']>> = {
  ATTENDING: 'brandSubtle',
  WAITING: 'subtle',
  ABSENT: 'muted',
  NO_RSVP: 'accentSubtle',
};

export function RsvpStatBadge({ rsvpStat }: RsvpStatBadgeProps) {
  return <Badge variant={RSVP_STAT_BADGE_VARIANT[rsvpStat]}>{RSVP_STAT_TEXT[rsvpStat]}</Badge>;
}
