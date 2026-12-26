import { useId } from 'react';

import { TERMS_TEXT } from '../constants';
import type { ChangeSummaryBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-2 rounded-lg bg-bg-subtle p-6 outline-none',
  title: 'text-body-17-bold text-text-primary',
  text: 'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-secondary',
} as const;

export function ChangeSummaryBox({ changeSummary, boxRef }: ChangeSummaryBoxProps) {
  const titleId = useId();

  return (
    <section ref={boxRef} tabIndex={-1} aria-labelledby={titleId} className={styles.root}>
      <h2 id={titleId} className={styles.title}>
        {TERMS_TEXT.CHANGE_SUMMARY}
      </h2>
      <p className={styles.text}>{changeSummary}</p>
    </section>
  );
}
