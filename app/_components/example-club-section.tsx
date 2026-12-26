import Link from 'next/link';
import { useId } from 'react';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { EXAMPLE_CLUB_LIST, SERVICE_INTRODUCTION_TEXT } from '../constants';
import { ExampleClubCard } from './example-club-card';

const styles = {
  root: '@container flex flex-col gap-4',
  head: 'flex h-10 items-center justify-between gap-2',
  title: 'text-heading-24-bold text-text-primary',
  cardGrid: 'grid grid-cols-1 gap-4 md:grid-cols-2 @min-[1200px]:grid-cols-4',
} as const;

export function ExampleClubSection() {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {SERVICE_INTRODUCTION_TEXT.EXAMPLE_CLUB_TITLE}
        </h2>
        <Button asChild variant="link">
          <Link href={ROUTES.CLUB_SEARCH}>
            {SERVICE_INTRODUCTION_TEXT.EXAMPLE_CLUB_MORE}
            <ChevronRightIcon />
          </Link>
        </Button>
      </div>
      <ul className={styles.cardGrid}>
        {EXAMPLE_CLUB_LIST.map((exampleClub) => (
          <li key={exampleClub.clubName} className="min-w-0">
            <ExampleClubCard exampleClub={exampleClub} />
          </li>
        ))}
      </ul>
    </section>
  );
}
