import { useRef } from 'react';

import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { PHOTO_MENU_TEXT } from './constants';
import type { PhotoMenuAction, PhotoMenuProps } from './types';

const styles = {
  menuButton:
    'relative flex size-7 items-center justify-center rounded-md text-text-on-brand outline-none before:absolute before:-inset-2 focus-visible:ring-2 focus-visible:ring-border-focus max-md:size-6 max-md:before:-inset-2.5',
  icon: 'max-md:size-6',
  spinner: 'size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
  content: 'min-w-35 rounded-md border-0 bg-bg-page px-0 py-1.5 shadow-menu',
  item: 'h-10 rounded-none px-4 py-2.5 text-label-14-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary max-md:h-11',
  dangerItem: 'text-text-danger focus:text-text-danger',
} as const;

// 메뉴는 윗줄 아래 4 에 온다. 버튼의 아래 끝은 어느 폭에서나 윗줄의 끝보다 14 위다
const MENU_SIDE_OFFSET_PX = 18;

export function PhotoMenu({
  menuActionList,
  isOpen,
  isProcessing,
  isDisabled,
  menuButtonRef,
  onOpenChange,
  onSelect,
}: PhotoMenuProps) {
  const isAlertOpeningRef = useRef(false);

  const handleSelect = (action: PhotoMenuAction) => {
    isAlertOpeningRef.current = action === 'delete';
    onSelect(action);
  };

  // 메뉴는 닫힘 애니메이션이 끝난 뒤 초점을 ··· 버튼으로 되돌리므로, 그때 이미 열린 알럿의 초점을 빼앗지 않게 막는다
  const handleCloseAutoFocus = (event: Event) => {
    if (isAlertOpeningRef.current) event.preventDefault();
    isAlertOpeningRef.current = false;
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        ref={menuButtonRef}
        aria-label={PHOTO_MENU_TEXT.LABEL}
        aria-busy={isProcessing || undefined}
        disabled={isDisabled}
        className={styles.menuButton}
      >
        {isProcessing ? (
          <span aria-hidden="true" className={styles.spinner} />
        ) : (
          <EllipsisHorizontalIcon variant="photoMenu" className={styles.icon} />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={MENU_SIDE_OFFSET_PX}
        className={styles.content}
        onCloseAutoFocus={handleCloseAutoFocus}
      >
        {menuActionList.map((action) => (
          <DropdownMenuItem
            key={action}
            className={cn(styles.item, action === 'delete' && styles.dangerItem)}
            onSelect={() => handleSelect(action)}
          >
            {PHOTO_MENU_TEXT.ACTION[action]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
