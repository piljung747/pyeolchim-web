'use client';

import { useRef, useState } from 'react';

import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubHeaderMenuProps } from '../types';
import { ClubLeaveAlert } from './club-leave-alert';

const styles = {
  menuButton:
    'relative flex size-9 shrink-0 items-center justify-center rounded-md border border-border-default text-icon-secondary outline-none before:absolute before:-inset-1.25 focus-visible:ring-2 focus-visible:ring-border-focus',
  content: 'min-w-35 rounded-md border-0 bg-bg-page px-0 py-1.5 shadow-menu',
  item: 'h-10 rounded-none px-4 py-2.5 text-label-14-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary max-md:h-11',
} as const;

export function ClubHeaderMenu({ clubId }: ClubHeaderMenuProps) {
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isAlertOpeningRef = useRef(false);
  const [isClubLeaveAlertOpen, setIsClubLeaveAlertOpen] = useState(false);

  const handleClubLeaveSelect = () => {
    isAlertOpeningRef.current = true;
    setIsClubLeaveAlertOpen(true);
  };

  // 메뉴는 닫힘 애니메이션이 끝난 뒤 초점을 ··· 버튼으로 되돌리므로, 그때 이미 열린 알럿의 초점을 빼앗지 않게 막는다
  const handleCloseAutoFocus = (event: Event) => {
    if (isAlertOpeningRef.current) event.preventDefault();
    isAlertOpeningRef.current = false;
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger ref={menuButtonRef} aria-label={CLUB_HOME_TEXT.CLUB_MENU_LABEL} className={styles.menuButton}>
          <EllipsisHorizontalIcon variant="clubHeaderMenu" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className={styles.content} onCloseAutoFocus={handleCloseAutoFocus}>
          <DropdownMenuItem className={styles.item} onSelect={handleClubLeaveSelect}>
            {CLUB_HOME_TEXT.CLUB_LEAVE}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ClubLeaveAlert
        clubId={clubId}
        isOpen={isClubLeaveAlertOpen}
        onClose={() => setIsClubLeaveAlertOpen(false)}
        onFocusReturn={() => menuButtonRef.current?.focus({ preventScroll: true })}
      />
    </>
  );
}
