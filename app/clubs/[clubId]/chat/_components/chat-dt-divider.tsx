import { toDtTextWithYear } from '@/services/club';

import { CHAT_TEXT } from '../constants';
import type { ChatDtDividerProps } from '../types';

const styles = {
  root: 'flex items-center gap-3 before:h-px before:flex-1 before:bg-border-default after:h-px after:flex-1 after:bg-border-default max-md:my-1.5 max-md:justify-center max-md:before:hidden max-md:after:hidden',
  dt: 'text-caption-12-medium text-text-tertiary max-md:rounded-[10px] max-md:bg-bg-subtle max-md:px-2.5 max-md:py-0.75 max-md:text-caption-11-medium',
} as const;

export function ChatDtDivider({ dt, today }: ChatDtDividerProps) {
  return (
    <li role="presentation" className={styles.root}>
      <span className={styles.dt}>{dt === today ? CHAT_TEXT.TODAY : toDtTextWithYear(dt)}</span>
    </li>
  );
}
