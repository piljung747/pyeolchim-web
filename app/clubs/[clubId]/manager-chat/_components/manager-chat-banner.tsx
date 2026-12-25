import { LockIcon } from '@/components/common/icons/lock-icon';

import { MANAGER_CHAT_TEXT } from '../constants';

const styles = {
  root: 'flex shrink-0 items-start gap-2 border-b border-border-default bg-bg-subtle px-5 py-3 text-label-14-medium break-keep text-text-secondary max-md:border-b-0 max-md:bg-bg-accent-subtle max-md:px-4 max-md:py-2.5 max-md:text-caption-12-medium max-md:text-text-primary',
  icon: 'mt-px shrink-0 text-icon-secondary max-md:hidden',
} as const;

export function ManagerChatBanner() {
  return (
    <p className={styles.root}>
      <LockIcon variant="managerChatBanner" className={styles.icon} />
      {MANAGER_CHAT_TEXT.BANNER}
    </p>
  );
}
