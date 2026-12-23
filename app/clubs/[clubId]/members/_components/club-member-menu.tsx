'use client';

import { useRef } from 'react';

import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { ClubMemberMenuAction } from '@/services/club';

import { CLUB_MEMBERS_TEXT } from '../constants';
import type { ClubMemberMenuProps } from '../types';

const ALERT_ACTION_LIST: readonly ClubMemberMenuAction[] = ['transferLeader', 'removeClubMember'];

const styles = {
  menuButton:
    'relative flex size-8 items-center justify-center rounded-md text-icon-secondary outline-none before:absolute before:-inset-1.5 focus-visible:ring-2 focus-visible:ring-border-focus max-md:size-5 max-md:before:-inset-3',
  spinner: 'size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
  content: 'min-w-35 rounded-md border-0 bg-bg-page px-0 py-1.5 shadow-menu',
  item: 'h-10 rounded-none px-4 py-2.5 text-label-14-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary max-md:h-11',
  dangerItem: 'text-text-danger focus:text-text-danger',
} as const;

export function ClubMemberMenu({ nickname, menuActionList, isProcessing, isDisabled, onSelect }: ClubMemberMenuProps) {
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isAlertOpeningRef = useRef(false);

  const handleSelect = (action: ClubMemberMenuAction) => {
    isAlertOpeningRef.current = ALERT_ACTION_LIST.includes(action);
    onSelect(action, menuButtonRef.current);
  };

  // 메뉴는 닫힘 애니메이션이 끝난 뒤 초점을 ··· 버튼으로 되돌리므로, 그때 이미 열린 알럿의 초점을 빼앗지 않게 막는다
  const handleCloseAutoFocus = (event: Event) => {
    if (isAlertOpeningRef.current) event.preventDefault();
    isAlertOpeningRef.current = false;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={menuButtonRef}
        aria-label={CLUB_MEMBERS_TEXT.MENU_LABEL(nickname)}
        aria-busy={isProcessing || undefined}
        disabled={isDisabled}
        className={styles.menuButton}
      >
        {isProcessing ? (
          <span aria-hidden="true" className={styles.spinner} />
        ) : (
          <EllipsisHorizontalIcon variant="clubMemberMenu" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={styles.content} onCloseAutoFocus={handleCloseAutoFocus}>
        {menuActionList.map((action) => (
          <DropdownMenuItem
            key={action}
            className={cn(styles.item, action === 'removeClubMember' && styles.dangerItem)}
            onSelect={() => handleSelect(action)}
          >
            {CLUB_MEMBERS_TEXT.MENU_ACTION[action]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
