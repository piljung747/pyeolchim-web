import { useId } from 'react';

import { HOME_TEXT } from '../constants';
import type { FaqSectionProps } from '../types';
import { FaqItem } from './faq-item';

const styles = {
  root: 'flex flex-col gap-2',
  title: 'text-heading-24-bold text-text-primary',
  list: 'flex flex-col gap-2',
};

export function FaqSection({ faqList }: FaqSectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <h2 id={titleId} className={styles.title}>
        {HOME_TEXT.FAQ_TITLE}
      </h2>
      <ul className={styles.list}>
        {faqList.map((faq, index) => (
          <li key={faq.question}>
            <FaqItem faq={faq} isInitiallyOpen={index === 0} />
          </li>
        ))}
      </ul>
    </section>
  );
}
