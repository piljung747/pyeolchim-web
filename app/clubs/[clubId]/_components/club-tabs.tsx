import Link from 'next/link';

import { ROUTES } from '@/constants/routes';
import { isClubManager } from '@/services/club';

import { CLUB_HOME_TEXT, CLUB_TAB_TEXT } from '../constants';
import type { ClubTab, ClubTabsProps } from '../types';

const CLUB_MEMBER_TAB_LIST: readonly ClubTab[] = ['home', 'meetings', 'members'];
const CLUB_MANAGER_TAB_LIST: readonly ClubTab[] = [...CLUB_MEMBER_TAB_LIST, 'settings'];

const CLUB_TAB_HREF: Readonly<Record<ClubTab, (clubId: number) => string>> = {
  home: ROUTES.CLUB_HOME,
  meetings: ROUTES.MEETINGS,
  members: ROUTES.CLUB_MEMBERS,
  settings: ROUTES.CLUB_SETTING,
};

// 모양은 components/ui/tabs.tsx 의 TabsTrigger 와 같다. 탭마다 주소가 있어서 radix Tabs 가 아니라 링크로 그린다
const styles = {
  list: 'flex items-end gap-7',
  tab: 'relative flex h-10 items-start pt-1 pb-3 text-label-16-medium whitespace-nowrap text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-0.5 focus-visible:ring-2 focus-visible:ring-border-focus aria-[current=page]:text-label-16-bold aria-[current=page]:text-text-primary aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-border-brand',
} as const;

export function ClubTabs({ clubId, selectedTab, myMemberRole }: ClubTabsProps) {
  const clubTabList = isClubManager(myMemberRole) ? CLUB_MANAGER_TAB_LIST : CLUB_MEMBER_TAB_LIST;

  return (
    <nav aria-label={CLUB_HOME_TEXT.CLUB_TABS_LABEL} className={styles.list}>
      {clubTabList.map((tab) => (
        <Link
          key={tab}
          href={CLUB_TAB_HREF[tab](clubId)}
          aria-current={tab === selectedTab ? 'page' : undefined}
          className={styles.tab}
        >
          {CLUB_TAB_TEXT[tab]}
        </Link>
      ))}
    </nav>
  );
}
