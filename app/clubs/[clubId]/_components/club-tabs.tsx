import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';

import { UnreadCountBadge } from '@/components/common/unread-count-badge/unread-count-badge';
import { ROUTES } from '@/constants/routes';
import { isClubManager } from '@/services/club';

import { CLUB_HOME_TEXT, CLUB_TAB_TEXT } from '../constants';
import type { ClubTab, ClubTabsProps } from '../types';

const CLUB_MEMBER_TAB_LIST: readonly ClubTab[] = [
  'home',
  'meetings',
  'votes',
  'photos',
  'bookshelf',
  'chat',
  'members',
  'announcements',
];
const CLUB_MANAGER_TAB_LIST: readonly ClubTab[] = [...CLUB_MEMBER_TAB_LIST, 'settings'];

const CLUB_TAB_HREF: Readonly<Record<ClubTab, (clubId: number) => string>> = {
  home: ROUTES.CLUB_HOME,
  meetings: ROUTES.MEETINGS,
  votes: ROUTES.VOTES,
  photos: ROUTES.PHOTOS,
  bookshelf: ROUTES.BOOKSHELF,
  chat: ROUTES.CHAT,
  members: ROUTES.CLUB_MEMBERS,
  announcements: ROUTES.CLUB_ANNOUNCEMENTS,
  settings: ROUTES.CLUB_SETTING,
};

// 스크롤 칸은 넘친 그림을 자르므로, 768 미만은 탭 밖으로 나가는 누름 영역과 초점 테두리 2 만큼 안쪽을 넓힌다
const LIST_PADDING = 2;

// 모양은 components/ui/tabs.tsx 의 TabsTrigger 와 같다. 탭마다 주소가 있어서 radix Tabs 가 아니라 링크로 그린다
const styles = {
  list: 'relative flex items-end gap-5 max-md:-m-0.5 max-md:scroll-px-0.5 max-md:overflow-x-auto max-md:p-0.5 max-md:[scrollbar-width:none] md:gap-7 max-md:[&::-webkit-scrollbar]:hidden',
  unreadCount: 'mt-[1.5px]',
  tab: 'relative flex h-10 items-start gap-1 pt-1 pb-3 text-label-16-medium whitespace-nowrap text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-0.5 focus-visible:ring-2 focus-visible:ring-border-focus aria-[current=page]:text-label-16-bold aria-[current=page]:text-text-primary aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-border-brand',
} as const;

export function ClubTabs({ club: { clubId, myMemberRole, chatEnabled }, selectedTab, chatUnreadCount }: ClubTabsProps) {
  const clubTabList = (isClubManager(myMemberRole) ? CLUB_MANAGER_TAB_LIST : CLUB_MEMBER_TAB_LIST).filter(
    (tab) => tab !== 'chat' || chatEnabled
  );
  const listRef = useRef<HTMLElement>(null);
  const selectedTabRef = useRef<HTMLAnchorElement>(null);

  // scrollIntoView 는 화면 세로 위치까지 옮겨 뒤로 가기의 스크롤 복원을 깨므로 탭 줄만 민다
  useLayoutEffect(() => {
    const list = listRef.current;
    const tab = selectedTabRef.current;
    if (list === null || tab === null) return;
    list.scrollLeft = tab.offsetLeft + tab.offsetWidth - list.clientWidth + LIST_PADDING;
  }, [selectedTab]);

  return (
    <nav ref={listRef} aria-label={CLUB_HOME_TEXT.CLUB_TABS_LABEL} className={styles.list}>
      {clubTabList.map((tab) => (
        <Link
          key={tab}
          ref={tab === selectedTab ? selectedTabRef : undefined}
          href={CLUB_TAB_HREF[tab](clubId)}
          aria-current={tab === selectedTab ? 'page' : undefined}
          className={styles.tab}
        >
          {CLUB_TAB_TEXT[tab]}
          {tab === 'chat' && selectedTab !== 'chat' && (
            <UnreadCountBadge unreadCount={chatUnreadCount} className={styles.unreadCount} />
          )}
        </Link>
      ))}
    </nav>
  );
}
