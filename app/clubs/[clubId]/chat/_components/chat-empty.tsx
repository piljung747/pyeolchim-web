import { ChatBubbleIcon } from '@/components/common/icons/chat-bubble-icon';

import type { ChatEmptyProps } from '../types';

const styles = {
  root: 'flex flex-1 flex-col items-center justify-center px-5 text-center break-keep',
  icon: 'shrink-0 text-text-tertiary',
  title: 'mt-6 text-label-18-bold text-text-primary max-md:text-label-16-bold',
  description: 'mt-2.5 text-body-14-regular text-text-secondary max-md:text-label-13-regular',
  action: 'mt-7',
} as const;

export function ChatEmpty({ title, description, children }: ChatEmptyProps) {
  return (
    <div className={styles.root}>
      <ChatBubbleIcon className={styles.icon} />
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>{description}</p>
      {children !== undefined && <div className={styles.action}>{children}</div>}
    </div>
  );
}
