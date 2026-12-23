import Link from 'next/link';

import { ArrowUpOnSquareIcon } from '@/components/common/icons/arrow-up-on-square-icon';
import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { MEETING_TEXT } from '../constants';
import type { MeetingMobileHeaderProps } from '../types';

const REMINDER_REASON_ID = 'meeting-mobile-reminder-reason';

// 뒤로 아이콘은 Figma 대로 왼쪽 8 에 두고 제목을 바로 붙인다. 누르는 영역은 화면 왼쪽 끝까지와 위아래로만 넓혀 32x44 다.
// 오른쪽으로 넓히면 제목 글자 위로 올라타서 넓히지 않았다. 아이콘 칸 36 은 누르는 영역만 세로 44 로 넓힌다
const styles = {
  root: 'flex h-14 items-center border-b border-border-default bg-bg-page px-2',
  back: 'relative flex size-6 shrink-0 items-center justify-center rounded-sm text-icon-primary outline-none before:absolute before:right-0 before:-left-2 before:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  title: 'min-w-0 flex-1 truncate text-label-17-semibold text-text-primary',
  actions: 'flex shrink-0 items-center gap-1',
  iconButton:
    'relative flex size-9 items-center justify-center rounded-md text-icon-primary outline-none before:absolute before:inset-x-0 before:-inset-y-1 focus-visible:ring-2 focus-visible:ring-border-focus',
  menuContent: 'min-w-40 rounded-md border-border-default bg-bg-page p-1',
  menuItem: 'px-3 py-3 text-label-15-medium text-text-primary focus:bg-bg-sunken focus:text-text-primary',
  menuItemDisabled: 'text-text-disabled focus:text-text-disabled',
  reminderReason: 'px-3 pb-2 text-label-13-regular text-text-tertiary',
} as const;

export function MeetingMobileHeader({
  clubName,
  backHref,
  meetingUpdateHref = null,
  onKakaoShare,
  reminderAvailability = null,
  isReminderPending = false,
  onReminderSend,
}: MeetingMobileHeaderProps) {
  const reminderReason =
    reminderAvailability === null || reminderAvailability === 'AVAILABLE' ? null : MEETING_TEXT[reminderAvailability];
  const isReminderDisabled = reminderReason !== null || isReminderPending;

  // disabled 를 주면 키보드로 닿지 않아 이유를 들을 수 없으므로, 닿게 두고 선택만 막는다
  const handleReminderSelect = (event: Event) => {
    if (isReminderDisabled) return event.preventDefault();
    onReminderSend?.();
  };

  return (
    <div className={styles.root}>
      <Link href={backHref} aria-label={MEETING_TEXT.BACK} className={styles.back}>
        <ChevronLeftIcon />
      </Link>
      <h1 className={styles.title}>{clubName}</h1>
      {onKakaoShare && (
        <div className={styles.actions}>
          <button type="button" aria-label={MEETING_TEXT.KAKAO_SHARE} className={styles.iconButton} onClick={onKakaoShare}>
            <ArrowUpOnSquareIcon />
          </button>
          {meetingUpdateHref !== null && (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label={MEETING_TEXT.MORE_MENU} className={styles.iconButton}>
                <EllipsisHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={styles.menuContent}>
                {reminderAvailability !== null && (
                  <DropdownMenuItem
                    aria-disabled={isReminderDisabled || undefined}
                    aria-describedby={reminderReason === null ? undefined : REMINDER_REASON_ID}
                    className={cn(styles.menuItem, isReminderDisabled && styles.menuItemDisabled)}
                    onSelect={handleReminderSelect}
                  >
                    {MEETING_TEXT.REMINDER_SEND}
                  </DropdownMenuItem>
                )}
                {reminderReason !== null && (
                  <p id={REMINDER_REASON_ID} className={styles.reminderReason}>
                    {reminderReason}
                  </p>
                )}
                <DropdownMenuItem asChild className={styles.menuItem}>
                  <Link href={meetingUpdateHref}>{MEETING_TEXT.MEETING_UPDATE}</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
    </div>
  );
}
