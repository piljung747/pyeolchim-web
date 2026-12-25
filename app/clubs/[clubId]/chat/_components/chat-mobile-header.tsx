import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { EllipsisHorizontalIcon } from '@/components/common/icons/ellipsis-horizontal-icon';
import { ROUTES } from '@/constants/routes';

import { CLUB_FRAME_TEXT } from '../../constants';
import { CHAT_ID, CHAT_ROOM_TEXT } from '../constants';
import type { ChatMobileHeaderProps } from '../types';

// 뒤로의 누르는 영역은 제목 글자를 덮지 않게 왼쪽과 위아래로만 넓힌다
const styles = {
  root: 'flex h-14 shrink-0 items-center border-b border-border-default bg-bg-page px-2 md:hidden',
  back: 'relative flex size-6 shrink-0 items-center justify-center rounded-sm text-icon-primary outline-none before:absolute before:right-0 before:-left-2 before:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  title: 'min-w-0 flex-1 truncate text-label-17-semibold text-text-primary',
  info: 'relative flex size-9 shrink-0 items-center justify-center rounded-md text-icon-primary outline-none before:absolute before:-inset-1 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function ChatMobileHeader({ chatRoomType, clubId, clubName, onInfoClick }: ChatMobileHeaderProps) {
  return (
    <div className={styles.root}>
      <Link href={ROUTES.CLUB_HOME(clubId)} aria-label={CLUB_FRAME_TEXT.BACK} className={styles.back}>
        <ChevronLeftIcon />
      </Link>
      <h1 className={styles.title}>{clubName}</h1>
      <button
        id={CHAT_ID.INFO}
        type="button"
        aria-label={CHAT_ROOM_TEXT[chatRoomType].INFO}
        aria-haspopup="dialog"
        className={styles.info}
        onClick={onInfoClick}
      >
        <EllipsisHorizontalIcon />
      </button>
    </div>
  );
}
