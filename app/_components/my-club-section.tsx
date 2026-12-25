import Link from 'next/link';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { findChatUnreadCount } from '@/services/chat';

import { HOME_TEXT } from '../constants';
import type { MyClubSectionProps } from '../types';
import { HomeClubCard } from './home-club-card';

const VISIBLE_CLUB_COUNT = 3;

const styles = {
  root: 'flex flex-col gap-4',
  title: 'flex h-9 items-center gap-1.5 text-heading-20-bold text-text-primary',
  count: 'text-text-accent',
  all: 'border-border-default',
  list: 'flex flex-col gap-3',
};

export function MyClubSection({ myClubList, chatUnreadCountList }: MyClubSectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <h2 id={titleId} className={styles.title}>
        {HOME_TEXT.MY_CLUB_TITLE} <span className={styles.count}>{myClubList.length}</span>
      </h2>
      <ul className={styles.list}>
        {myClubList.slice(0, VISIBLE_CLUB_COUNT).map((myClub) => (
          <li key={myClub.clubId}>
            <HomeClubCard myClub={myClub} chatUnreadCount={findChatUnreadCount(chatUnreadCountList, myClub.clubId)} />
          </li>
        ))}
      </ul>
      <Button asChild variant="secondary" className={styles.all}>
        <Link href={ROUTES.MY_CLUBS}>{HOME_TEXT.MY_CLUB_ALL}</Link>
      </Button>
    </section>
  );
}
