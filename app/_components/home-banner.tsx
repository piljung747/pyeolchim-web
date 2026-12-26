import Image from 'next/image';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { HOME_TEXT } from '../constants';
import type { HomeBannerProps } from '../types';

const styles = {
  root: 'relative overflow-hidden rounded-2xl bg-status-warning-subtle px-6 py-10 md:flex md:h-87.5 md:items-center md:px-34.25 md:py-0',
  body: 'relative flex flex-col items-start',
  title:
    'rounded-sm text-heading-28-bold break-keep text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus md:text-display-40-bold',
  description: 'mt-2.25 text-label-16-regular break-keep text-text-primary md:text-label-18-regular',
  buttonGroup: 'mt-7.5 flex flex-wrap gap-3',
  book: 'absolute top-6.75 left-198.5 h-95.5 w-140.5 max-w-none max-md:hidden',
  ribbon: 'absolute -top-7.75 left-309.25 max-w-none max-md:hidden',
};

export function HomeBanner({ titleRef }: HomeBannerProps) {
  return (
    <section className={styles.root}>
      <Image
        src="/design/home-banner-book.png"
        alt=""
        width={562}
        height={382}
        sizes="(min-width: 768px) 562px, 1px"
        priority
        className={styles.book}
      />
      <Image src="/design/home-banner-ribbon.svg" alt="" width={75} height={171} unoptimized className={styles.ribbon} />
      <div className={styles.body}>
        <h1 ref={titleRef} tabIndex={titleRef && -1} className={styles.title}>
          {HOME_TEXT.BANNER_TITLE}
        </h1>
        <p className={styles.description}>{HOME_TEXT.BANNER_DESCRIPTION}</p>
        <div className={styles.buttonGroup}>
          <Button asChild variant="primary" size="lg">
            <Link href={ROUTES.CLUB_SEARCH}>{HOME_TEXT.CLUB_SEARCH}</Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href={ROUTES.CLUB_REGISTER} prefetch={false}>{HOME_TEXT.CLUB_REGISTER}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
