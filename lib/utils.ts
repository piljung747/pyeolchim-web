import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// 위치·이름은 shadcn 표준이라 바꾸지 않는다
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
