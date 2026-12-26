import { LogoWordmarkIcon } from '@/components/common/icons/logo-wordmark-icon';

import { TEAM_TEXT } from '../constants';
import { EnterKeyIllustration } from './enter-key-illustration';
import { SloganTerminal } from './slogan-terminal';
import { TeamTitle } from './team-title';

const styles = {
  root: 'flex flex-1 flex-col items-center gap-7 overflow-x-clip bg-bg-page px-5 pt-6 pb-8 md:px-10 lg:gap-14 lg:pt-24 lg:pb-30',
  head: 'flex w-full flex-col items-center gap-5',
  description: 'text-center text-heading-20-medium text-text-secondary',
  descriptionLine: 'max-lg:block',
  slogan: 'flex w-full flex-col items-center justify-center gap-7 lg:flex-row lg:gap-12',
  service: 'flex flex-col items-center gap-1.5',
  version: 'text-label-13-medium text-text-tertiary',
} as const;

export function TeamView() {
  return (
    <main className={styles.root}>
      <div className={styles.head}>
        <TeamTitle />
        <p className={styles.description}>
          <span className={styles.descriptionLine}>{TEAM_TEXT.DESCRIPTION_FIRST_LINE}</span>{' '}
          <span className={styles.descriptionLine}>{TEAM_TEXT.DESCRIPTION_SECOND_LINE}</span>
        </p>
      </div>
      <div className={styles.slogan}>
        <SloganTerminal />
        <EnterKeyIllustration />
      </div>
      <div className={styles.service}>
        <LogoWordmarkIcon aria-hidden="true" />
        <p className={styles.version}>{TEAM_TEXT.VERSION}</p>
      </div>
    </main>
  );
}
