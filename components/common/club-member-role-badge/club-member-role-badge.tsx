import { CrownIcon } from '@/components/common/icons/crown-icon';
import { Badge } from '@/components/ui/badge';
import { CLUB_MEMBER_ROLE_TEXT, type ClubMemberRole } from '@/services/club';

interface ClubMemberRoleBadgeProps {
  memberRole: ClubMemberRole;
}

// 부모임장의 별 배지는 부모임장을 정하는 스펙이 더한다
const ROLE_BADGE: Readonly<Record<ClubMemberRole, { variant: 'brand' | 'neutral'; hasCrownIcon: boolean }>> = {
  LEADER: { variant: 'brand', hasCrownIcon: true },
  SUB_LEADER: { variant: 'neutral', hasCrownIcon: false },
  MEMBER: { variant: 'neutral', hasCrownIcon: false },
};

export function ClubMemberRoleBadge({ memberRole }: ClubMemberRoleBadgeProps) {
  const { variant, hasCrownIcon } = ROLE_BADGE[memberRole];

  return (
    <Badge variant={variant}>
      {hasCrownIcon && <CrownIcon />}
      {CLUB_MEMBER_ROLE_TEXT[memberRole]}
    </Badge>
  );
}
