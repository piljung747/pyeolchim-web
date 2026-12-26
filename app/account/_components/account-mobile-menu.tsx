import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { SIDE_MENU_TEXT } from '@/components/common/side-menu/constants';
import { ROUTES } from '@/constants/routes';

const MENU_ITEM_LIST = [
  { label: SIDE_MENU_TEXT.INQUIRIES, href: ROUTES.INQUIRIES },
  { label: SIDE_MENU_TEXT.SERVICE_NOTICES, href: ROUTES.SERVICE_NOTICES() },
  { label: SIDE_MENU_TEXT.TERMS, href: ROUTES.TERMS() },
  { label: SIDE_MENU_TEXT.TEAM, href: ROUTES.TEAM },
] as const;

const styles = {
  root: 'flex flex-col border-t-3 border-bg-table-header px-5 py-1.5 md:hidden',
  item: 'flex h-13.75 items-center justify-between border-b border-border-default text-label-15-medium text-text-primary outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function AccountMobileMenu() {
  return (
    <nav aria-label={SIDE_MENU_TEXT.LABEL} className={styles.root}>
      {MENU_ITEM_LIST.map(({ label, href }) => (
        <Link key={href} href={href} prefetch={false} className={styles.item}>
          {label}
          <ChevronRightIcon variant="meetingRow" />
        </Link>
      ))}
    </nav>
  );
}
