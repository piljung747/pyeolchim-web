import type { ReactNode } from 'react';

const styles = {
  main: 'flex flex-1 flex-col items-center bg-bg-subtle pt-20 pb-30',
  card: 'flex w-full max-w-120 flex-col gap-6 rounded-lg border border-border-default bg-bg-page p-10',
};

export function CenteredCardLayout({ children }: { children: ReactNode }) {
  return (
    <main className={styles.main}>
      <section className={styles.card}>{children}</section>
    </main>
  );
}
