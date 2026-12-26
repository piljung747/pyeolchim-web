import { TEAM_TEXT } from '../constants';

const styles = {
  root: 'w-full max-w-120 rounded-2xl bg-bg-brand lg:max-w-155',
  head: 'flex items-center gap-2 px-5 py-3.5',
  dotGroup: 'flex gap-2',
  accentDot: 'size-3 rounded-full bg-text-accent',
  accentSubtleDot: 'size-3 rounded-full bg-bg-accent-subtle',
  brandSubtleDot: 'size-3 rounded-full bg-bg-brand-subtle',
  fileName: 'text-label-13-medium text-text-on-brand opacity-60',
  body: 'flex gap-3 px-8 pt-3 pb-9',
  promptGroup: 'flex flex-col gap-2.5 text-heading-28-bold text-text-accent',
  slogan: 'flex min-w-0 flex-col gap-2.5 text-heading-28-semibold text-text-on-brand',
  sloganLine: 'flex items-center gap-3 whitespace-nowrap',
  cursor: 'h-7.5 w-3.5 bg-text-accent',
} as const;

export function SloganTerminal() {
  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <span aria-hidden="true" className={styles.dotGroup}>
          <span className={styles.accentDot} />
          <span className={styles.accentSubtleDot} />
          <span className={styles.brandSubtleDot} />
        </span>
        <p className={styles.fileName}>{TEAM_TEXT.SLOGAN_FILE_NAME}</p>
      </div>
      <div className={styles.body}>
        <div aria-hidden="true" className={styles.promptGroup}>
          <span>{TEAM_TEXT.SLOGAN_PROMPT}</span>
          <span>{TEAM_TEXT.SLOGAN_PROMPT}</span>
        </div>
        <p className={styles.slogan}>
          <span>{TEAM_TEXT.SLOGAN_FIRST_LINE}</span>{' '}
          <span className={styles.sloganLine}>
            {TEAM_TEXT.SLOGAN_SECOND_LINE}
            <span aria-hidden="true" className={styles.cursor} />
          </span>
        </p>
      </div>
    </div>
  );
}
