import { LogoWordmarkIcon } from '@/components/common/icons/logo-wordmark-icon';

import { INVITE_TEXT } from '../constants';

const styles = {
  root: 'flex h-14 shrink-0 items-center border-b border-border-default bg-bg-page pr-2 pl-5',
};

export function InviteHeader() {
  return (
    <header className={styles.root}>
      <LogoWordmarkIcon role="img" aria-label={INVITE_TEXT.LOGO} />
    </header>
  );
}
