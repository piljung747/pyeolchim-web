import Link from 'next/link';
import { useId } from 'react';

import { ClubSearchCard } from '@/components/common/club-search-card/club-search-card';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { HOME_TEXT } from '../constants';
import type { RecommendedClubSectionProps } from '../types';

const styles = {
  root: '@container flex flex-col gap-4',
  head: 'flex h-10 items-center justify-between gap-2',
  title: 'text-heading-24-bold text-text-primary',
  cardGrid: 'grid grid-cols-1 gap-4 @min-[768px]:grid-cols-2 @min-[1200px]:grid-cols-3',
} as const;

export function RecommendedClubSection({ clubList }: RecommendedClubSectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {HOME_TEXT.RECOMMENDED_CLUB_TITLE}
        </h2>
        <Button asChild variant="link">
          <Link href={ROUTES.CLUB_SEARCH}>
            {HOME_TEXT.RECOMMENDED_CLUB_MORE}
            <ChevronRightIcon />
          </Link>
        </Button>
      </div>
      <ul className={styles.cardGrid}>
        {clubList.map((club) => (
          <li key={club.clubId}>
            <ClubSearchCard club={club} media="book" />
          </li>
        ))}
      </ul>
    </section>
  );
}
