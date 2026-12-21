import type { ReactNode } from 'react';

import { InviteHeader } from './_components/invite-header';

const styles = {
  root: 'flex flex-1 justify-center bg-bg-subtle',
  column: 'flex min-h-dvh w-full max-w-93.75 flex-col bg-bg-page',
};

export default function InviteLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.root}>
      <div className={styles.column}>
        <InviteHeader />
        {children}
      </div>
    </div>
  );
}
