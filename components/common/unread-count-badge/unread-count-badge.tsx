import { cn } from '@/lib/utils';
import { toChatUnreadCountText, toVisibleChatUnreadCountText } from '@/services/chat';

interface UnreadCountBadgeProps {
  // 100 에서 멈춘 수가 섞였는지 가려야 하므로 더하지 않은 채팅방마다의 수를 받는다
  unreadCountList: readonly number[];
  className?: string;
}

const styles = {
  root: 'inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-[9px] bg-accent-point px-1.25 text-caption-10-bold text-text-on-brand',
} as const;

export function UnreadCountBadge({ unreadCountList, className }: UnreadCountBadgeProps) {
  if (unreadCountList.every((unreadCount) => unreadCount === 0)) return null;

  return (
    <span className={cn(styles.root, className)}>
      <span aria-hidden="true">{toVisibleChatUnreadCountText(unreadCountList)}</span>
      <span className="sr-only">{toChatUnreadCountText(unreadCountList)}</span>
    </span>
  );
}
