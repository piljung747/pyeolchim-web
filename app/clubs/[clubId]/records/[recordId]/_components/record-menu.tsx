import Link from 'next/link';
import { useImperativeHandle, useRef } from 'react';

import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { RECORD_TEXT } from '../constants';
import type { RecordMenuProps } from '../types';

// 누르는 영역은 44x44 다. 아래의 글과 왼쪽의 날짜를 덮지 않게 위와 오른쪽으로 더 넓힌다
const MENU_BUTTON_CLASS_NAME = {
  default: 'size-5 text-icon-secondary before:-top-3.5 before:-right-4 before:-bottom-2.5 before:-left-2',
  mobileHeader: 'size-9 text-icon-primary before:-right-2 before:left-0 before:-inset-y-1',
} as const;

const styles = {
  menuButton:
    'relative flex shrink-0 items-center justify-center rounded-md outline-none before:absolute focus-visible:ring-2 focus-visible:ring-border-focus',
  content: 'min-w-35 rounded-md border-0 bg-bg-page px-0 py-1.5 shadow-menu',
  item: 'h-10 rounded-none px-4 py-2.5 text-label-14-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary max-md:h-11',
  dangerItem: 'text-text-danger focus:text-text-danger',
} as const;

export function RecordMenu({
  label,
  variant = 'default',
  className,
  menuButtonRef,
  updateHref,
  onUpdate,
  onDelete,
}: RecordMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isAlertOpeningRef = useRef(false);
  useImperativeHandle<HTMLButtonElement | null, HTMLButtonElement | null>(menuButtonRef, () => buttonRef.current);

  const handleDeleteSelect = () => {
    isAlertOpeningRef.current = true;
    onDelete(buttonRef.current);
  };

  // 메뉴는 닫힘 애니메이션이 끝난 뒤 초점을 ··· 버튼으로 되돌리므로, 그때 이미 열린 알럿의 초점을 빼앗지 않게 막는다
  const handleCloseAutoFocus = (event: Event) => {
    if (isAlertOpeningRef.current) event.preventDefault();
    isAlertOpeningRef.current = false;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={buttonRef}
        aria-label={label}
        className={cn(styles.menuButton, MENU_BUTTON_CLASS_NAME[variant], className)}
      >
        <EllipsisHorizontalIcon variant={variant === 'mobileHeader' ? 'default' : 'clubMemberMenu'} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={styles.content} onCloseAutoFocus={handleCloseAutoFocus}>
        {updateHref !== undefined && (
          <DropdownMenuItem asChild className={styles.item}>
            <Link href={updateHref}>{RECORD_TEXT.UPDATE}</Link>
          </DropdownMenuItem>
        )}
        {onUpdate && (
          <DropdownMenuItem className={styles.item} onSelect={onUpdate}>
            {RECORD_TEXT.UPDATE}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={cn(styles.item, styles.dangerItem)} onSelect={handleDeleteSelect}>
          {RECORD_TEXT.DELETE}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
