import { useRef } from 'react';

import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { CHAT_ID, CHAT_MESSAGE_MENU_TEXT } from '../constants';
import type { ChatMessageMenuProps } from '../types';

const styles = {
  menuButton:
    'relative flex size-5 shrink-0 items-center justify-center self-center rounded-sm text-icon-secondary opacity-0 outline-none group-focus-within/message:opacity-100 group-hover/message:opacity-100 before:absolute before:-inset-x-2 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus aria-busy:opacity-100 data-[state=open]:opacity-100 max-md:opacity-100 [@media(hover:none)]:opacity-100',
  // 시각이 있는 쪽은 글자를 덮지 않는 만큼만 넓힌다
  myMenuButton: 'max-md:before:-right-1 max-md:before:-left-5',
  otherMenuButton: 'max-md:before:-right-5 max-md:before:-left-1',
  spinner: 'size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
  content: 'min-w-35 rounded-md border-0 bg-bg-page px-0 py-1.5 shadow-menu',
  item: 'h-10 rounded-none px-4 py-2.5 text-label-14-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary max-md:h-11',
  deleteItem: 'text-text-danger focus:text-text-danger',
} as const;

export function ChatMessageMenu({ messageId, isMyMessage, isDeleting, onDelete, onReport, className }: ChatMessageMenuProps) {
  const isDialogOpeningRef = useRef(false);

  const handleReport = () => {
    isDialogOpeningRef.current = true;
    onReport(messageId);
  };

  // 메뉴는 닫힘 애니메이션이 끝난 뒤 초점을 ··· 버튼으로 되돌리므로, 그때 이미 열린 팝업의 초점을 빼앗지 않게 막는다
  const handleCloseAutoFocus = (event: Event) => {
    if (isDialogOpeningRef.current) event.preventDefault();
    isDialogOpeningRef.current = false;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id={CHAT_ID.MESSAGE_MENU(messageId)}
        aria-label={CHAT_MESSAGE_MENU_TEXT.LABEL}
        aria-busy={isDeleting || undefined}
        disabled={isDeleting}
        className={cn(styles.menuButton, isMyMessage ? styles.myMenuButton : styles.otherMenuButton, className)}
      >
        {isDeleting ? (
          <span aria-hidden="true" className={styles.spinner} />
        ) : (
          <EllipsisHorizontalIcon variant="clubMemberMenu" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={styles.content} onCloseAutoFocus={handleCloseAutoFocus}>
        {isMyMessage ? (
          <DropdownMenuItem className={cn(styles.item, styles.deleteItem)} onSelect={() => onDelete(messageId)}>
            {CHAT_MESSAGE_MENU_TEXT.DELETE}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem className={styles.item} onSelect={handleReport}>
            {CHAT_MESSAGE_MENU_TEXT.REPORT}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
