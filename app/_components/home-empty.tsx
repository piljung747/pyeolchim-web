import Image from 'next/image';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Button } from '@/components/ui/button';
import { EMPTY_BOOK_IMAGE_SRC } from '@/services/club';

import { HOME_TEXT } from '../constants';
import type { HomeEmptyProps } from '../types';

const styles = {
  root: 'flex min-h-117.75 flex-col items-center justify-center rounded-2xl border border-border-default px-5 pt-10 pb-19.5 text-center',
  title: 'mt-1 text-heading-28-semibold text-text-primary',
  description: 'mt-1 text-label-16-regular text-text-secondary',
  inviteCode: 'mt-6 flex items-center gap-2',
  inviteCodeGuide: 'text-label-16-regular text-text-secondary',
};

export function HomeEmpty({ onInviteCodeJoinClick }: HomeEmptyProps) {
  return (
    <section className={styles.root}>
      <Image src={EMPTY_BOOK_IMAGE_SRC} alt="" width={56} height={56} unoptimized />
      <h2 className={styles.title}>{HOME_TEXT.EMPTY_TITLE}</h2>
      <p className={styles.description}>{HOME_TEXT.EMPTY_DESCRIPTION}</p>
      <div className={styles.inviteCode}>
        <p className={styles.inviteCodeGuide}>{HOME_TEXT.INVITE_CODE_GUIDE}</p>
        <Button type="button" variant="link" onClick={onInviteCodeJoinClick}>
          {HOME_TEXT.INVITE_CODE_JOIN}
          <ChevronRightIcon />
        </Button>
      </div>
    </section>
  );
}
