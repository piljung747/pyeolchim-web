import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { SettingSectionRow } from '@/components/common/setting-section-card/setting-section-row';
import { Switch } from '@/components/ui/switch';

import { ACCOUNT_ID, ACCOUNT_TEXT, EMAIL_NOTIFICATION_TYPE_TEXT } from '../constants';
import type { EmailNotificationSectionProps } from '../types';

const styles = {
  root: 'max-md:gap-3 max-md:rounded-none max-md:border-0 max-md:px-5 max-md:py-5.5 max-md:[&>h2]:text-label-13-semibold max-md:[&>h2]:text-text-tertiary',
  help: 'text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  emailTitleGroup: 'flex flex-col gap-0.5',
  emailTitle: 'text-label-15-semibold text-text-primary',
  list: 'flex flex-col gap-4 max-md:gap-0',
  row: 'max-md:border-b max-md:border-border-default max-md:last:border-b-0 max-md:[&_p]:text-label-15-medium',
} as const;

export function EmailNotificationSection({ isAgreed, switchList }: EmailNotificationSectionProps) {
  return (
    <SettingSectionCard title={ACCOUNT_TEXT.NOTIFICATION_TITLE} className={styles.root}>
      <p className={styles.help}>{ACCOUNT_TEXT.SERVICE_NOTIFICATION}</p>
      <div className={styles.emailTitleGroup}>
        <h3 id={ACCOUNT_ID.EMAIL_NOTIFICATION_TITLE} className={styles.emailTitle}>
          {ACCOUNT_TEXT.EMAIL_NOTIFICATION_TITLE}
        </h3>
        {!isAgreed && (
          <p id={ACCOUNT_ID.EMAIL_NOTIFICATION_AGREEMENT} className={styles.help}>
            {ACCOUNT_TEXT.EMAIL_NOTIFICATION_AGREEMENT}
          </p>
        )}
      </div>
      <div className={styles.list}>
        {switchList.map(({ emailNotificationType, isChecked, isSaving, onClick }) => {
          const titleId = ACCOUNT_ID.EMAIL_NOTIFICATION_TYPE(emailNotificationType);
          return (
            <SettingSectionRow
              key={emailNotificationType}
              title={EMAIL_NOTIFICATION_TYPE_TEXT[emailNotificationType]}
              titleId={titleId}
              className={styles.row}
            >
              <Switch
                checked={isChecked}
                disabled={isSaving}
                aria-labelledby={`${ACCOUNT_ID.EMAIL_NOTIFICATION_TITLE} ${titleId}`}
                aria-describedby={isAgreed ? undefined : ACCOUNT_ID.EMAIL_NOTIFICATION_AGREEMENT}
                onClick={onClick}
              />
            </SettingSectionRow>
          );
        })}
      </div>
      <p className={styles.help}>{ACCOUNT_TEXT.REQUIRED_MAIL}</p>
    </SettingSectionCard>
  );
}
