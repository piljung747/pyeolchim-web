import { ChatBubbleIcon } from '@/components/common/icons/chat-bubble-icon';
import { PersonPlusIcon } from '@/components/common/icons/person-plus-icon';
import { cn } from '@/lib/utils';

import type { ChatEmptyProps } from '../types';

const CHAT_EMPTY_VARIANT = {
  default: { Icon: ChatBubbleIcon, title: 'mt-6', description: 'mt-2.5', action: 'mt-7' },
  managerChatAlone: {
    Icon: PersonPlusIcon,
    title: 'mt-2.5 max-md:mt-4.5',
    description: 'mt-2.5 max-md:mt-1.5',
    action: 'mt-2.5 max-md:mt-5',
  },
} as const;

const styles = {
  root: 'flex flex-1 flex-col items-center justify-center px-5 text-center break-keep',
  icon: 'shrink-0 text-text-tertiary',
  title: 'text-label-18-bold text-text-primary max-md:text-label-16-bold',
  description: 'text-body-14-regular text-text-secondary max-md:text-label-13-regular',
} as const;

export function ChatEmpty({ title, description, variant = 'default', children }: ChatEmptyProps) {
  const { Icon, ...variantStyles } = CHAT_EMPTY_VARIANT[variant];

  return (
    <div className={styles.root}>
      <Icon className={styles.icon} />
      <p className={cn(styles.title, variantStyles.title)}>{title}</p>
      {description !== undefined && (
        <p className={cn(styles.description, variantStyles.description)}>{description}</p>
      )}
      {children !== undefined && <div className={variantStyles.action}>{children}</div>}
    </div>
  );
}
