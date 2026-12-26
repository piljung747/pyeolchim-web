import Link from 'next/link';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { SideMenuFrame } from '@/components/common/side-menu/side-menu-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { ACCOUNT_TEXT } from '../constants';
import type { AccountViewProps } from '../types';
import { AccountMobileMenu } from './account-mobile-menu';

const styles = {
  state: 'max-md:px-5 max-md:pt-4 max-md:pb-7',
  actions: 'flex items-center justify-between max-md:flex-col max-md:gap-4 max-md:px-5 max-md:pt-3 max-md:pb-8',
  logout: 'max-md:h-12 max-md:w-full max-md:px-5 max-md:text-label-16-semibold',
  withdrawal:
    'relative rounded-sm text-label-13-medium text-text-tertiary outline-none before:absolute before:inset-x-0 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function AccountView({
  contentRef,
  isAccountPending,
  isAccountFailed,
  isLoggingOut,
  children,
  onAccountRetry,
  onLogoutClick,
}: AccountViewProps) {
  return (
    <SideMenuFrame title={ACCOUNT_TEXT.TITLE} hasSession contentRef={contentRef}>
      {isAccountPending ? (
        <div className={styles.state}>
          <SectionSkeleton variant="card" />
        </div>
      ) : (
        <>
          {isAccountFailed ? (
            <div className={styles.state}>
              <SectionFailed onRetry={onAccountRetry} />
            </div>
          ) : (
            children
          )}
          <AccountMobileMenu />
          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              isPending={isLoggingOut}
              className={styles.logout}
              onClick={onLogoutClick}
            >
              {ACCOUNT_TEXT.LOGOUT}
            </Button>
            <Link href={ROUTES.ACCOUNT_WITHDRAWAL} prefetch={false} className={styles.withdrawal}>
              {ACCOUNT_TEXT.WITHDRAWAL}
            </Link>
          </div>
        </>
      )}
    </SideMenuFrame>
  );
}
