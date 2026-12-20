import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { Button } from '@/components/ui/button';

import { HOME_TEXT } from '../constants';
import type { HomeViewProps } from '../types';

const styles = {
  title: 'text-heading-24-bold text-text-primary',
  logout: 'w-full',
};

export function HomeView({ nickname, isLoggingOut, onLogout }: HomeViewProps) {
  return (
    <CenteredCardLayout>
      <h1 className={styles.title}>
        {nickname}
        {HOME_TEXT.NICKNAME_SUFFIX}
      </h1>
      <Button variant="secondary" size="lg" className={styles.logout} isPending={isLoggingOut} onClick={onLogout}>
        {HOME_TEXT.LOGOUT}
      </Button>
    </CenteredCardLayout>
  );
}
