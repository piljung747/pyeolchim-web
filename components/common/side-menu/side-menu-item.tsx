import Link from 'next/link';

import { cn } from '@/lib/utils';

interface SideMenuItemProps {
  label: string;
  href: string;
  isSelected?: boolean;
}

const styles = {
  root: 'rounded-md px-4 py-2.75 text-label-15-regular text-text-secondary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  selected: 'bg-bg-subtle text-label-15-semibold text-text-primary',
} as const;

export function SideMenuItem({ label, href, isSelected = false }: SideMenuItemProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      aria-current={isSelected ? 'page' : undefined}
      className={cn(styles.root, isSelected && styles.selected)}
    >
      {label}
    </Link>
  );
}
