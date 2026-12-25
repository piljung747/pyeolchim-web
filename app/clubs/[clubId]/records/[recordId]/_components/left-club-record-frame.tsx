import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';

import type { LeftClubRecordFrameProps } from '../types';

const styles = {
  main: 'flex-1 bg-bg-page md:px-10 md:pt-10 md:pb-20',
  container: 'mx-auto w-full md:max-w-210',
  sectionState: 'max-md:px-5 max-md:pt-6',
} as const;

export function LeftClubRecordFrame({ children }: LeftClubRecordFrameProps) {
  return (
    <main className={styles.main}>
      <div className={styles.container}>{children}</div>
    </main>
  );
}

export function LeftClubRecordSectionState({ children }: LeftClubRecordFrameProps) {
  return (
    <LeftClubRecordFrame>
      <div className={styles.sectionState}>{children}</div>
    </LeftClubRecordFrame>
  );
}

export function LeftClubRecordSkeleton() {
  return (
    <LeftClubRecordSectionState>
      <SectionSkeleton variant="card" />
    </LeftClubRecordSectionState>
  );
}
