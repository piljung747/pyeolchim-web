import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// 글자 스타일 토큰(text-label-16-semibold 등)을 알려 주지 않으면 tailwind-merge 가 글자색으로 보고 text-text-primary 와 합칠 때 지운다
const isTextStyleToken = (value: string) => /^(display|heading|body|label|caption|special)-\d+-(regular|medium|semibold|bold|extrabold)(-\d+)?$/.test(value);

// 그림자 토큰도 알려 주지 않으면 앞에 온 shadow-md 가 지워지지 않는다
const twMerge = extendTailwindMerge({ extend: { theme: { text: [isTextStyleToken], shadow: ['menu', 'dialog', 'book-cover'] } } });

// 위치·이름은 shadcn 표준이라 바꾸지 않는다
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
