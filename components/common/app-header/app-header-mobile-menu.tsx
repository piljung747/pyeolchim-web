import Link from 'next/link';

import { MenuBookIcon } from '@/components/common/icons/menu-book-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { APP_HEADER_MENU_CLASS_NAME, APP_HEADER_TEXT } from './constants';

interface AppHeaderMobileMenuProps {
  menuItemList: readonly { label: string; href: string; isActive: boolean }[];
  isLoggingOut: boolean;
  onLogout: () => void;
}

const styles = {
  trigger:
    'relative flex items-center before:absolute before:-inset-x-1.5 before:-inset-y-2.5 text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus md:hidden',
  item: cn(APP_HEADER_MENU_CLASS_NAME.item, 'h-11'),
};

export function AppHeaderMobileMenu({ menuItemList, isLoggingOut, onLogout }: AppHeaderMobileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={APP_HEADER_TEXT.MENU} className={styles.trigger}>
        <MenuBookIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={APP_HEADER_MENU_CLASS_NAME.content}>
        {menuItemList.map(({ label, href, isActive }) => (
          <DropdownMenuItem key={href} asChild className={styles.item}>
            <Link href={href} prefetch={false} aria-current={isActive ? 'page' : undefined}>
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem disabled={isLoggingOut} className={styles.item} onSelect={onLogout}>
          {APP_HEADER_TEXT.LOGOUT}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
