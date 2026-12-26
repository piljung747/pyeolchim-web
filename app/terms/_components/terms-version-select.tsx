'use client';

import { useState } from 'react';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { TERMS_TEXT } from '../constants';
import type { TermsVersionSelectProps } from '../types';
import { toEffectiveDtText } from './to-effective-dt-text';

const styles = {
  root: 'flex items-center gap-3',
  trigger: 'md:w-70',
  pastVersions:
    'relative shrink-0 rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:-inset-x-1.5 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function TermsVersionSelect({
  termsVersionList,
  selectedTermsVersionId,
  onTermsVersionSelect,
}: TermsVersionSelectProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleValueChange = (value: string) => {
    // Radix Select 는 목록에 없는 빈 값으로도 부를 수 있다
    const termsVersion = termsVersionList.find(({ termsVersionId }) => String(termsVersionId) === value);
    if (termsVersion !== undefined) onTermsVersionSelect(termsVersion.termsVersionId);
  };

  return (
    <div className={styles.root}>
      <Select
        open={isOpen}
        value={String(selectedTermsVersionId)}
        onOpenChange={setIsOpen}
        onValueChange={handleValueChange}
      >
        <SelectTrigger aria-label={TERMS_TEXT.VERSION_LABEL} className={styles.trigger}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {termsVersionList.map(({ termsVersionId, effectiveDt }) => (
            <SelectItem key={termsVersionId} value={String(termsVersionId)}>
              {TERMS_TEXT.EFFECTIVE_DT(toEffectiveDtText(effectiveDt))}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button type="button" aria-haspopup="listbox" className={styles.pastVersions} onClick={() => setIsOpen(true)}>
        {TERMS_TEXT.PAST_VERSIONS}
      </button>
    </div>
  );
}
