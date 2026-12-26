import { InfoCircleIcon } from '@/components/common/icons/info-circle-icon';

import { ACCOUNT_ID, ACCOUNT_TEXT } from '../constants';

const styles = {
  root: 'flex items-center gap-1.5 rounded-md bg-bg-subtle px-3 py-2.5 text-label-13-regular text-text-secondary max-md:mt-4 max-md:text-caption-12-medium',
  icon: 'shrink-0 text-text-tertiary',
} as const;

export function LastLoginMethodMessageBox() {
  return (
    <p id={ACCOUNT_ID.LAST_LOGIN_METHOD} className={styles.root}>
      <InfoCircleIcon className={styles.icon} />
      {ACCOUNT_TEXT.LAST_LOGIN_METHOD}
    </p>
  );
}
