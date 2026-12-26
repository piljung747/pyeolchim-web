import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { SettingSectionRow } from '@/components/common/setting-section-card/setting-section-row';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { LoginMethodResponse } from '@/services/account';
import { SIGNUP_METHOD_TEXT } from '@/services/auth';

import { ACCOUNT_ID, ACCOUNT_TEXT } from '../constants';
import type { LoginMethodSectionProps } from '../types';
import { LastLoginMethodMessageBox } from './last-login-method-message-box';

const styles = {
  root: 'max-md:gap-0 max-md:rounded-none max-md:border-0 max-md:px-5 max-md:py-5.5 max-md:[&>h2]:text-label-13-semibold max-md:[&>h2]:text-text-tertiary',
  list: 'flex flex-col gap-4 max-md:gap-0',
  row: 'max-md:gap-3 max-md:border-b max-md:border-border-default max-md:py-3 max-md:last:border-b-0',
  status: 'block max-md:text-caption-12-regular',
  linkedStatus: 'max-md:text-text-brand',
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  action: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

const toStatusText = ({ linked, email }: LoginMethodResponse): string => {
  if (!linked) return ACCOUNT_TEXT.NOT_LINKED;
  return email === null ? ACCOUNT_TEXT.LINKED : ACCOUNT_TEXT.LINKED_WITH_EMAIL(email);
};

export function LoginMethodSection({
  loginMethodList,
  pendingProvider,
  onSocialLink,
  onSocialUnlink,
}: LoginMethodSectionProps) {
  const linkedMethodList = loginMethodList.filter(({ linked }) => linked);
  const isLastLoginMethodSocial = linkedMethodList.length === 1 && linkedMethodList[0].loginMethod !== 'EMAIL';

  return (
    <SettingSectionCard title={ACCOUNT_TEXT.LOGIN_METHOD_TITLE} className={styles.root}>
      <div className={styles.list}>
        {loginMethodList.map((method) => {
          const { loginMethod, linked } = method;
          const loginMethodText = SIGNUP_METHOD_TEXT[loginMethod];
          const actionText = linked ? ACCOUNT_TEXT.UNLINK : ACCOUNT_TEXT.LINK;
          const isUnlinkNotAllowed = linked && isLastLoginMethodSocial;
          return (
            <SettingSectionRow
              key={loginMethod}
              title={loginMethodText}
              description={
                <span className={cn(styles.status, linked && styles.linkedStatus)}>{toStatusText(method)}</span>
              }
              className={styles.row}
            >
              {loginMethod !== 'EMAIL' && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label={`${loginMethodText} ${actionText}`}
                  aria-describedby={isUnlinkNotAllowed ? ACCOUNT_ID.LAST_LOGIN_METHOD : undefined}
                  disabled={pendingProvider !== null || isUnlinkNotAllowed}
                  isPending={pendingProvider === loginMethod}
                  className={styles.action}
                  onClick={(event) => (linked ? onSocialUnlink : onSocialLink)(loginMethod, event)}
                >
                  {actionText}
                </Button>
              )}
            </SettingSectionRow>
          );
        })}
      </div>
      {isLastLoginMethodSocial && <LastLoginMethodMessageBox />}
    </SettingSectionCard>
  );
}
