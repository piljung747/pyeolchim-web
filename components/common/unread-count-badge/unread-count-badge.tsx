import { cn } from '@/lib/utils';
import { toChatUnreadCountText } from '@/services/chat';

interface UnreadCountBadgeProps {
  unreadCount: number;
  className?: string;
}

const MAX_VISIBLE_UNREAD_COUNT = 99;

const styles = {
  root: 'inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-[9px] bg-accent-point px-1.25 text-caption-10-bold text-text-on-brand',
} as const;

export function UnreadCountBadge({ unreadCount, className }: UnreadCountBadgeProps) {
  if (unreadCount === 0) return null;

  return (
    <span className={cn(styles.root, className)}>
      <span aria-hidden="true">
        {unreadCount > MAX_VISIBLE_UNREAD_COUNT ? `${MAX_VISIBLE_UNREAD_COUNT}+` : unreadCount}
      </span>
      <span className="sr-only">{toChatUnreadCountText([unreadCount])}</span>
    </span>
  );
}
