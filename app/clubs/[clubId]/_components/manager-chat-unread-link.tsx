import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { LockIcon } from '@/components/common/icons/lock-icon';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toVisibleChatUnreadCountText } from '@/services/chat';

import { MANAGER_CHAT_UNREAD_LINK_TEXT } from '../constants';
import type { ManagerChatUnreadLinkProps } from '../types';

const styles = {
  root: 'flex items-start gap-2 rounded-[10px] bg-bg-subtle px-4.5 py-3.5 text-label-14-medium break-keep text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  icon: 'mt-px shrink-0 text-icon-secondary',
  text: 'min-w-0 flex-1',
} as const;

export function ManagerChatUnreadLink({ clubId, unreadCount, className }: ManagerChatUnreadLinkProps) {
  return (
    <Link href={ROUTES.MANAGER_CHAT(clubId)} className={cn(styles.root, className)}>
      <LockIcon variant="clubTab" className={styles.icon} />
      <span className={styles.text}>
        {MANAGER_CHAT_UNREAD_LINK_TEXT.UNREAD_COUNT(toVisibleChatUnreadCountText([unreadCount]))}
      </span>
      <ChevronRightIcon className={styles.icon} />
    </Link>
  );
}
