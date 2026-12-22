import type { ComponentType } from 'react';

import { CrownIcon } from '@/components/common/icons/crown-icon';
import { StarIcon } from '@/components/common/icons/star-icon';
import { Badge } from '@/components/ui/badge';
import { CLUB_MEMBER_ROLE_TEXT, type ClubMemberRole } from '@/services/club';

interface ClubMemberRoleBadgeProps {
  memberRole: ClubMemberRole;
}

const ROLE_BADGE: Readonly<
  Record<ClubMemberRole, { variant: 'brand' | 'accent' | 'neutral'; Icon: ComponentType | null }>
> = {
  LEADER: { variant: 'brand', Icon: CrownIcon },
  SUB_LEADER: { variant: 'accent', Icon: StarIcon },
  MEMBER: { variant: 'neutral', Icon: null },
};

export function ClubMemberRoleBadge({ memberRole }: ClubMemberRoleBadgeProps) {
  const { variant, Icon } = ROLE_BADGE[memberRole];

  return (
    <Badge variant={variant}>
      {Icon && <Icon />}
      {CLUB_MEMBER_ROLE_TEXT[memberRole]}
    </Badge>
  );
}
