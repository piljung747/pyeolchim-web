import Image from 'next/image';

import { TEAM_TEXT } from '../constants';

const styles = {
  root: 'flex shrink-0 flex-col items-center gap-3.5',
  // 기울인 키는 자리를 차지하지 않는 만큼 넘치므로 기울인 뒤의 크기를 자리로 잡는다
  keyArea: 'flex h-34.75 w-52 items-center justify-center lg:h-41.5 lg:w-62.5',
  key: 'relative h-37.5 w-60 shrink-0 rotate-4 scale-[0.8333] lg:scale-100',
  side: 'absolute inset-x-0 top-2.5 h-35 rounded-3xl bg-border-strong',
  top: 'absolute inset-x-0 top-0 flex h-34 flex-col items-end justify-end gap-3.5 rounded-3xl border-2 border-text-primary bg-bg-page pr-7 pb-6',
  // 그림 파일이 이미 키와 같은 각도로 기울어 있어 되돌린다
  symbol: 'mr-1 -rotate-4',
  label: 'text-heading-22-bold text-text-primary',
  caption: 'text-caption-11-medium text-text-tertiary lg:text-label-13-medium',
} as const;

export function EnterKeyIllustration() {
  return (
    <div className={styles.root}>
      <div aria-hidden="true" className={styles.keyArea}>
        <div className={styles.key}>
          <div className={styles.side} />
          <div className={styles.top}>
            <Image
              src="/design/illust-enter-symbol.svg"
              alt=""
              width={37}
              height={31}
              unoptimized
              className={styles.symbol}
            />
            <span className={styles.label}>{TEAM_TEXT.ENTER_KEY}</span>
          </div>
        </div>
      </div>
      <p className={styles.caption}>{TEAM_TEXT.ENTER_KEY_CAPTION}</p>
    </div>
  );
}
