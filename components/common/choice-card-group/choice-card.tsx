'use client';

import { useId } from 'react';

import { RadioGroupItem } from '@/components/ui/radio-group';

export interface ChoiceCardProps {
  value: string;
  title: string;
  description: string;
  disabled?: boolean;
}

const styles = {
  card: 'flex cursor-pointer flex-col gap-1.5 rounded-lg border border-border-default bg-bg-page px-5 py-4.5 has-[[data-state=checked]]:border-border-brand has-[[data-state=checked]]:bg-bg-brand-subtle has-[:disabled]:cursor-not-allowed',
  titleRow: 'flex items-center gap-2',
  title: 'text-label-16-semibold text-text-primary',
  description: 'text-label-14-regular text-text-secondary',
};

// 카드 전체가 누르는 영역이라 label 로 감싸고, 라디오의 이름은 제목·설명은 설명으로 따로 읽힌다
export function ChoiceCard({ value, title, description, disabled }: ChoiceCardProps) {
  const id = useId();
  return (
    <label htmlFor={id} className={styles.card}>
      <span className={styles.titleRow}>
        <RadioGroupItem
          id={id}
          value={value}
          disabled={disabled}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-description`}
        />
        <span id={`${id}-title`} className={styles.title}>
          {title}
        </span>
      </span>
      <span id={`${id}-description`} className={styles.description}>
        {description}
      </span>
    </label>
  );
}
