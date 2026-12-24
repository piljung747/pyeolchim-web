'use client';

import Image from 'next/image';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import type { MouseEventHandler, Ref } from 'react';

import { CheckIcon } from '@/components/common/icons/check-icon';
import { cn } from '@/lib/utils';

interface ImageOptionProps {
  ref?: Ref<HTMLButtonElement>;
  value: string;
  // 그림을 받기 전이거나 받지 못하면 null 이고 빈 칸으로 둔다
  src: string | null;
  alt: string;
  sizes: string;
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

const styles = {
  option: 'relative overflow-hidden rounded-md bg-bg-muted outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 data-[state=checked]:after:absolute data-[state=checked]:after:inset-0 data-[state=checked]:after:rounded-md data-[state=checked]:after:border-3 data-[state=checked]:after:border-border-brand',
  image: 'object-cover',
  check: 'absolute top-2 right-2 z-10 flex size-6 items-center justify-center rounded-full bg-bg-brand text-text-on-brand',
};

// 격자의 RadioGroup 안에서 쓴다. 크기·비율은 격자마다 달라 className 으로 준다
export function ImageOption({ ref, value, src, alt, sizes, className, onClick }: ImageOptionProps) {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      value={value}
      aria-label={alt}
      className={cn(styles.option, className)}
      onClick={onClick}
    >
      {src !== null && <Image src={src} alt="" fill sizes={sizes} className={styles.image} />}
      <RadioGroupPrimitive.Indicator className={styles.check}>
        <CheckIcon variant="imageOption" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}
