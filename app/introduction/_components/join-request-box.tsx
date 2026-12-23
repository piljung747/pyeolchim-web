import Link from 'next/link';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { JoinRequestSafetyNotice } from '@/features/club';
import type { JoinAvailability } from '@/services/club';

import { CLUB_INTRODUCTION_TEXT } from '../constants';
import type { JoinRequestBoxProps } from '../types';

// 프레임이 없는 막힘 상태는 승인 대기·끝난 모임 프레임처럼 비활성 큰 버튼의 글자로 이유를 보인다
const DISABLED_REASON_TEXT: Readonly<Partial<Record<JoinAvailability, string>>> = {
  REMOVED_MEMBER_JOIN_BLOCKED: CLUB_INTRODUCTION_TEXT.REMOVED_MEMBER_JOIN_BLOCKED,
  JOIN_REQUEST_RECENTLY_REJECTED: CLUB_INTRODUCTION_TEXT.JOIN_REQUEST_RECENTLY_REJECTED,
  PENDING_JOIN_REQUEST_COUNT_EXCEEDED: CLUB_INTRODUCTION_TEXT.PENDING_JOIN_REQUEST_COUNT_EXCEEDED,
  PARTICIPATING_CLUB_COUNT_EXCEEDED: CLUB_INTRODUCTION_TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED,
  RECRUIT_CLOSED_BY_MANAGER: CLUB_INTRODUCTION_TEXT.RECRUIT_CLOSED_BY_MANAGER,
  CLUB_MEMBER_COUNT_EXCEEDED: CLUB_INTRODUCTION_TEXT.CLUB_MEMBER_COUNT_EXCEEDED,
};

const styles = {
  root: 'flex flex-col gap-4 rounded-lg border border-border-default p-6',
  title: 'text-label-18-bold text-text-primary',
  guide: 'text-body-14-regular break-keep wrap-break-word text-text-secondary',
  fullWidth: 'w-full',
  cancel: 'h-8 w-full text-label-15-medium',
} as const;

export function JoinRequestBox({
  clubType,
  memberCount,
  maxMemberCount,
  joinAvailability,
  onJoinRequest,
  onJoinRequestCancel,
  onShare,
}: JoinRequestBoxProps) {
  const titleId = useId();
  const isEnded = joinAvailability === 'RECRUIT_CLOSED';
  const disabledReason = DISABLED_REASON_TEXT[joinAvailability];
  const guide = isEnded
    ? CLUB_INTRODUCTION_TEXT.ENDED_GUIDE
    : clubType === 'ONE_TIME'
      ? CLUB_INTRODUCTION_TEXT.ONE_TIME_JOIN_GUIDE
      : CLUB_INTRODUCTION_TEXT.JOIN_REQUEST_GUIDE;

  return (
    <aside aria-labelledby={titleId} className={styles.root}>
      <h2 id={titleId} className={styles.title}>
        {CLUB_INTRODUCTION_TEXT.JOIN_REQUEST_BOX_TITLE(memberCount, maxMemberCount)}
      </h2>
      <p className={styles.guide}>{guide}</p>
      {joinAvailability === 'AVAILABLE' && (
        <Button type="button" size="lg" className={styles.fullWidth} onClick={onJoinRequest}>
          {CLUB_INTRODUCTION_TEXT.JOIN_REQUEST}
        </Button>
      )}
      {joinAvailability === 'JOIN_REQUEST_ALREADY_EXISTS' && (
        <>
          <Button type="button" size="lg" disabled className={styles.fullWidth}>
            {CLUB_INTRODUCTION_TEXT.JOIN_REQUEST_PENDING}
          </Button>
          <Button type="button" variant="link" className={styles.cancel} onClick={onJoinRequestCancel}>
            {CLUB_INTRODUCTION_TEXT.JOIN_REQUEST_CANCEL}
          </Button>
        </>
      )}
      {isEnded && (
        <>
          <Button type="button" size="lg" disabled className={styles.fullWidth}>
            {CLUB_INTRODUCTION_TEXT.ENDED}
          </Button>
          <Button asChild variant="secondary" className={styles.fullWidth}>
            <Link href={ROUTES.CLUB_SEARCH}>{CLUB_INTRODUCTION_TEXT.SIMILAR_CLUB_SEARCH}</Link>
          </Button>
        </>
      )}
      {disabledReason !== undefined && (
        <Button type="button" size="lg" disabled className={styles.fullWidth}>
          {disabledReason}
        </Button>
      )}
      {!isEnded && (
        <Button type="button" variant="secondary" className={styles.fullWidth} onClick={onShare}>
          {CLUB_INTRODUCTION_TEXT.SHARE}
        </Button>
      )}
      <JoinRequestSafetyNotice />
    </aside>
  );
}
