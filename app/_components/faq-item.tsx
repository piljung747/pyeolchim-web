import { useId, useState } from 'react';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { ChevronUpIcon } from '@/components/common/icons/chevron-up-icon';
import { cn } from '@/lib/utils';

import type { FaqItemProps } from '../types';

const styles = {
  openRoot: 'mx-1',
  question:
    'flex min-h-15.5 w-full items-center justify-between gap-4 border-b border-border-default py-2 text-left text-label-19-medium break-keep text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  closedQuestion: 'px-1',
  icon: 'shrink-0 text-text-secondary',
  answer: 'border-b border-border-default bg-bg-sunken px-5 py-4 text-label-16-regular break-keep text-text-secondary',
};

export function FaqItem({ faq, isInitiallyOpen }: FaqItemProps) {
  const answerId = useId();
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);

  return (
    <div className={cn(isOpen && styles.openRoot)}>
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? answerId : undefined}
          className={cn(styles.question, !isOpen && styles.closedQuestion)}
          onClick={() => setIsOpen(!isOpen)}
        >
          {faq.question}
          {isOpen ? (
            <ChevronUpIcon className={styles.icon} />
          ) : (
            <ChevronDownIcon variant="faq" className={styles.icon} />
          )}
        </button>
      </h3>
      {isOpen && (
        <p id={answerId} className={styles.answer}>
          {faq.answer}
        </p>
      )}
    </div>
  );
}
