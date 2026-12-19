import { AppHeader } from '@/components/common/app-header/app-header';

import type { HomeViewProps } from '../types';

const styles = {
  root: 'flex min-h-dvh flex-col bg-muted',
  main: 'flex flex-1 flex-col items-center px-4 py-12 sm:px-0',
  card: 'w-full max-w-[480px] rounded-2xl bg-card p-6 text-[15px] leading-[1.4] text-foreground sm:p-10',
};

export function HomeView({ nickname, isLoggingOut, onLogout }: HomeViewProps) {
  return (
    <div className={styles.root}>
      <AppHeader nickname={nickname} isLoggingOut={isLoggingOut} onLogout={onLogout} />
      <main className={styles.main}>
        <p className={styles.card}>{nickname}</p>
      </main>
    </div>
  );
}
