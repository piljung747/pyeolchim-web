import Link from 'next/link';

import { ROUTES } from '@/constants/routes';

import { MY_RECORD_TAB_TEXT, MY_RECORDS_TEXT } from '../constants';
import type { MyRecordTab, MyRecordTabsProps } from '../types';

const MY_RECORD_TAB_LIST: readonly { tab: MyRecordTab; href: string }[] = [
  { tab: 'records', href: ROUTES.MY_RECORDS },
  { tab: 'reading-statistics', href: ROUTES.READING_STATISTICS() },
];

// 모양은 components/ui/tabs.tsx 의 TabsTrigger 와 같다. 탭마다 주소가 있어서 radix Tabs 가 아니라 링크로 그린다
const styles = {
  list: 'flex items-end gap-6 border-b border-border-default max-md:-mx-5 max-md:px-5',
  tab: 'relative flex h-10 items-start pt-1 pb-3 text-label-16-medium whitespace-nowrap text-text-secondary outline-none before:absolute before:-inset-x-2 before:-inset-y-0.5 focus-visible:ring-2 focus-visible:ring-border-focus aria-[current=page]:text-label-16-bold aria-[current=page]:text-text-primary aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-border-brand',
} as const;

export function MyRecordTabs({ selectedTab }: MyRecordTabsProps) {
  return (
    <nav aria-label={MY_RECORDS_TEXT.TABS_LABEL} className={styles.list}>
      {MY_RECORD_TAB_LIST.map(({ tab, href }) => (
        <Link key={tab} href={href} aria-current={tab === selectedTab ? 'page' : undefined} className={styles.tab}>
          {MY_RECORD_TAB_TEXT[tab]}
        </Link>
      ))}
    </nav>
  );
}
