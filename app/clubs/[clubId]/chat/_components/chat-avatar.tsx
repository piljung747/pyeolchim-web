import type { ComponentType, SVGProps } from 'react';

import { CrownIcon } from '@/components/common/icons/crown-icon';
import { StarIcon } from '@/components/common/icons/star-icon';
import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { cn } from '@/lib/utils';
import { CLUB_MEMBER_ROLE_TEXT, WITHDRAWN_MEMBER_NICKNAME, type ClubMemberRole } from '@/services/club';

import type { ChatAvatarProps } from '../types';

const ROLE_ICON: Readonly<
  Record<ClubMemberRole, { Icon: ComponentType<SVGProps<SVGSVGElement>>; className: string } | null>
> = {
  LEADER: { Icon: CrownIcon, className: 'bg-bg-brand' },
  SUB_LEADER: { Icon: StarIcon, className: 'bg-text-accent' },
  MEMBER: null,
};

const CHAT_AVATAR_VARIANT = {
  message: {
    avatar: 'size-9 text-label-14-semibold max-md:size-8 max-md:text-label-13-semibold',
    role: 'top-5.5 left-5.5 size-4 max-md:top-5 max-md:left-5 max-md:size-3.5',
    icon: 'size-[11px] max-md:size-[9px]',
  },
  member: {
    avatar: 'size-7 text-caption-11-semibold',
    role: 'top-[17.5px] left-[17.5px] size-[12.25px]',
    icon: 'size-[7.9px]',
  },
} as const;

const styles = {
  root: 'relative shrink-0 self-start',
  role: 'absolute flex items-center justify-center rounded-full text-text-on-brand ring-[1.5px] ring-bg-page',
} as const;

export function ChatAvatar({ accountId, nickname, memberRole, variant }: ChatAvatarProps) {
  const variantStyles = CHAT_AVATAR_VARIANT[variant];
  const roleIcon = memberRole && nickname !== WITHDRAWN_MEMBER_NICKNAME && ROLE_ICON[memberRole];

  return (
    <span className={styles.root}>
      <InitialAvatar accountId={accountId} nickname={nickname} className={variantStyles.avatar} />
      {memberRole && roleIcon && (
        <span className={cn(styles.role, roleIcon.className, variantStyles.role)}>
          <roleIcon.Icon className={variantStyles.icon} />
          <span className="sr-only">{CLUB_MEMBER_ROLE_TEXT[memberRole]}</span>
        </span>
      )}
    </span>
  );
}
