import { useEffect, useId, useRef } from 'react';

import { isFocusLost } from '@/hooks/use-return-focus';

import { HOME_TEXT } from '../constants';
import type { RsvpTargetSectionProps } from '../types';
import { RsvpTargetCard } from './rsvp-target-card';

const styles = {
  root: 'flex flex-col gap-4',
  head: 'flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1',
  title: 'text-heading-24-bold text-text-primary',
  description: 'text-label-16-regular text-text-secondary',
  list: 'grid grid-cols-1 gap-4 md:grid-cols-2',
};

export function RsvpTargetSection({ meetingList, myRsvpMutationOptions, focusFallbackRef }: RsvpTargetSectionProps) {
  const titleId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const pressedCardRef = useRef<{ meetingId: number; nextMeetingIdList: number[] } | null>(null);

  // 응답한 카드는 누른 버튼과 함께 빠져 포커스가 body 로 떨어진다. 마지막 카드가 빠질 때도 옮겨야 해서 목록이 비어도 이 컴포넌트는 남아 있다
  useEffect(() => {
    const pressedCard = pressedCardRef.current;
    if (pressedCard === null || meetingList.some(({ meetingId }) => meetingId === pressedCard.meetingId)) return;
    pressedCardRef.current = null;
    if (!isFocusLost()) return;
    const nextIndex = meetingList.findIndex(({ meetingId }) => pressedCard.nextMeetingIdList.includes(meetingId));
    const nextButton = listRef.current?.children[nextIndex]?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    (nextButton ?? focusFallbackRef.current)?.focus({ preventScroll: true });
  }, [meetingList, focusFallbackRef]);

  if (meetingList.length === 0) return null;

  // 거부된 뒤 버튼으로 포커스가 돌아오면 누른 카드를 잊는다. 나중에 그 카드가 다른 까닭으로 빠져도 포커스를 옮기지 않는다
  const forgetPressedCard = () => {
    pressedCardRef.current = null;
  };

  return (
    <section aria-labelledby={titleId} className={styles.root} onFocus={forgetPressedCard}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {HOME_TEXT.RSVP_TARGET_TITLE(meetingList.length)}
        </h2>
        <p className={styles.description}>{HOME_TEXT.RSVP_TARGET_DESCRIPTION}</p>
      </div>
      <ul ref={listRef} className={styles.list}>
        {meetingList.map((meeting, index) => (
          <li key={meeting.meetingId}>
            <RsvpTargetCard
              meeting={meeting}
              myRsvpMutationOptions={myRsvpMutationOptions}
              onRsvpSelect={() => {
                pressedCardRef.current = {
                  meetingId: meeting.meetingId,
                  nextMeetingIdList: meetingList.slice(index + 1).map(({ meetingId }) => meetingId),
                };
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
