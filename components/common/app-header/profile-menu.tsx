'use client';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const PROFILE_MENU_TEXT = {
  NICKNAME_SUFFIX: ' 님',
  MY_INFO: '내 정보',
  LOGOUT: '로그아웃',
} as const;

interface ProfileMenuProps {
  accountId: number;
  nickname: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

const styles = {
  trigger: 'flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  nickname: 'text-label-15-medium text-text-primary',
  chevron: 'text-text-secondary',
  content: 'min-w-40 rounded-md border-border-default bg-bg-page p-1',
  item: 'px-3 py-2 text-label-15-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary',
};

export function ProfileMenu({ accountId, nickname, isLoggingOut, onLogout }: ProfileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={styles.trigger}>
        <InitialAvatar accountId={accountId} nickname={nickname} />
        <span className={styles.nickname}>
          {nickname}
          {PROFILE_MENU_TEXT.NICKNAME_SUFFIX}
        </span>
        <ChevronDownIcon className={styles.chevron} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={styles.content}>
        <DropdownMenuItem disabled className={styles.item}>
          {PROFILE_MENU_TEXT.MY_INFO}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isLoggingOut} className={styles.item} onSelect={onLogout}>
          {PROFILE_MENU_TEXT.LOGOUT}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
