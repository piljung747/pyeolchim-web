import Image from 'next/image';
import type { ReactNode } from 'react';

import { EMPTY_BOOK_IMAGE_SRC } from '@/services/club';

interface SectionEmptyProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

const styles = {
  root: 'flex flex-col items-center rounded-lg border border-border-default px-6 pt-5 pb-10 text-center',
  title: 'mt-1.5 text-label-16-semibold break-keep text-text-secondary',
  description: 'mt-2.25 text-label-14-regular break-keep text-text-tertiary',
  action: 'mt-6',
} as const;

export function SectionEmpty({ title, description, action }: SectionEmptyProps) {
  return (
    <div className={styles.root}>
      <Image src={EMPTY_BOOK_IMAGE_SRC} alt="" width={56} height={56} unoptimized />
      <p className={styles.title}>{title}</p>
      {description !== undefined && <p className={styles.description}>{description}</p>}
      {action !== undefined && <div className={styles.action}>{action}</div>}
    </div>
  );
}
