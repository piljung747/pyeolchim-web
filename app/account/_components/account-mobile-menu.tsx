import { DisabledLink } from '@/components/common/disabled-link/disabled-link';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { SIDE_MENU_TEXT } from '@/components/common/side-menu/constants';

const MENU_LABEL_LIST = [
  SIDE_MENU_TEXT.CONTACT,
  SIDE_MENU_TEXT.NOTICE,
  SIDE_MENU_TEXT.TERMS,
  SIDE_MENU_TEXT.TEAM,
] as const;

const styles = {
  root: 'flex flex-col border-t-3 border-bg-table-header px-5 py-1.5 md:hidden',
  item: 'flex h-13.75 items-center justify-between border-b border-border-default text-label-15-medium text-text-primary outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function AccountMobileMenu() {
  return (
    <nav aria-label={SIDE_MENU_TEXT.LABEL} className={styles.root}>
      {MENU_LABEL_LIST.map((label) => (
        <DisabledLink key={label} className={styles.item}>
          {label}
          <ChevronRightIcon variant="meetingRow" />
        </DisabledLink>
      ))}
    </nav>
  );
}
