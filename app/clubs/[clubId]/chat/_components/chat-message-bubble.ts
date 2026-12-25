// 폭은 목록(@container)의 안쪽 폭에서 얼굴과 시각, ··· 의 자리를 뺀 값이다
export const CHAT_MESSAGE_BUBBLE_CLASS_NAME = {
  root: 'min-w-0 rounded-2xl px-3.5 py-2.5 text-label-15-regular whitespace-pre-wrap wrap-anywhere md:max-w-[min(640px,calc(100cqw-126px))] max-md:px-3.25 max-md:py-2.25 max-md:text-body-14-regular',
  other: 'rounded-tl-sm max-md:max-w-[calc(100cqw-139px)]',
  mine: 'md:rounded-tr-sm max-md:max-w-[calc(100cqw-103px)] max-md:rounded-br-sm',
  otherColor: 'bg-bg-muted text-text-primary max-md:bg-bg-subtle',
  mineColor: 'bg-bg-brand text-text-on-brand',
  deletedColor: 'border border-dashed border-border-default text-text-tertiary',
} as const;
