'use client';

import { usePathname } from 'next/navigation';

import { ROUTES } from '@/constants/routes';

import { SIDE_MENU_TEXT } from './constants';
import { SideMenuItem } from './side-menu-item';

const styles = {
  root: 'hidden w-45 shrink-0 flex-col gap-1 md:flex lg:w-60',
} as const;

export function SideMenu() {
  const pathname = usePathname();

  return (
    <nav aria-label={SIDE_MENU_TEXT.LABEL} className={styles.root}>
      <SideMenuItem label={SIDE_MENU_TEXT.ACCOUNT} href={ROUTES.ACCOUNT} isSelected={pathname === ROUTES.ACCOUNT} />
      <SideMenuItem
        label={SIDE_MENU_TEXT.INQUIRIES}
        href={ROUTES.INQUIRIES}
        isSelected={pathname === ROUTES.INQUIRIES}
      />
      <SideMenuItem
        label={SIDE_MENU_TEXT.SERVICE_NOTICES}
        href={ROUTES.SERVICE_NOTICES()}
        isSelected={pathname === ROUTES.SERVICE_NOTICES()}
      />
      <SideMenuItem label={SIDE_MENU_TEXT.TERMS} href={ROUTES.TERMS()} isSelected={pathname === ROUTES.TERMS()} />
      <SideMenuItem label={SIDE_MENU_TEXT.TEAM} href={ROUTES.TEAM} />
    </nav>
  );
}
