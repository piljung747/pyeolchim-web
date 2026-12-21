'use client';

import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { MEETING_TEXT } from '../constants';
import type { MeetingNoticeProps } from '../types';

// 누르는 영역은 위 본문(간격 6)에 올라타지 않게 위로 6 만 넓히고, 나머지는 아래 본문 여백(24) 쪽으로 넓혀 44 를 채운다
const styles = {
  webBody: 'rounded-lg bg-bg-subtle px-6 py-5 text-body-15-regular break-words whitespace-pre-wrap text-text-primary',
  mobileRoot: 'flex flex-col gap-1.5',
  mobileTitle: 'text-label-16-bold text-text-primary',
  mobileBody: 'text-body-14-regular break-words whitespace-pre-wrap text-text-secondary',
  mobileBodyClamped: 'line-clamp-3',
  more: 'relative self-start text-label-13-semibold text-text-brand outline-none before:absolute before:inset-x-0 before:-top-1.5 before:-bottom-5.25 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function MeetingNotice({ notice, variant }: MeetingNoticeProps) {
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);

  // 웹 배치에서는 모바일 트리가 숨어 높이가 0 이다. 768 미만으로 바뀌어 보일 때 다시 재야 해서 크기 변화를 지켜본다
  useEffect(() => {
    const body = bodyRef.current;
    if (body === null || isExpanded) return;
    const observer = new ResizeObserver(() => setIsOverflowing(body.scrollHeight > body.clientHeight));
    observer.observe(body);
    return () => observer.disconnect();
  }, [isExpanded, notice]);

  if (variant === 'web') return <p className={styles.webBody}>{notice}</p>;

  const isClamped = !isExpanded;

  return (
    <section className={styles.mobileRoot}>
      <h2 className={styles.mobileTitle}>{MEETING_TEXT.NOTICE_TITLE}</h2>
      <p ref={bodyRef} className={cn(styles.mobileBody, isClamped && styles.mobileBodyClamped)}>
        {notice}
      </p>
      {isClamped && isOverflowing && (
        <button type="button" className={styles.more} onClick={() => setIsExpanded(true)}>
          {MEETING_TEXT.NOTICE_MORE}
        </button>
      )}
    </section>
  );
}
