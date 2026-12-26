'use client';

import Link from 'next/link';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { ProfileAvatar } from '@/components/common/profile-avatar/profile-avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ROUTES } from '@/constants/routes';

import { APP_HEADER_MENU_CLASS_NAME, APP_HEADER_TEXT } from './constants';

interface ProfileMenuProps {
  accountId: number;
  nickname: string;
  profileFileId: string | null | undefined;
  isLoggingOut: boolean;
  onLogout: () => void;
}

const styles = {
  trigger: 'flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  nickname: 'text-label-15-medium text-text-primary',
  chevron: 'text-text-secondary',
};

export function ProfileMenu({ accountId, nickname, profileFileId, isLoggingOut, onLogout }: ProfileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={styles.trigger}>
        <ProfileAvatar accountId={accountId} nickname={nickname} profileFileId={profileFileId} />
        <span className={styles.nickname}>
          {nickname}
          {APP_HEADER_TEXT.NICKNAME_SUFFIX}
        </span>
        <ChevronDownIcon className={styles.chevron} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={APP_HEADER_MENU_CLASS_NAME.content}>
        <DropdownMenuItem asChild className={APP_HEADER_MENU_CLASS_NAME.item}>
          <Link href={ROUTES.ACCOUNT} prefetch={false}>
            {APP_HEADER_TEXT.MY_INFO}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isLoggingOut} className={APP_HEADER_MENU_CLASS_NAME.item} onSelect={onLogout}>
          {APP_HEADER_TEXT.LOGOUT}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
