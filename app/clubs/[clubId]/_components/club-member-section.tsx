import Link from 'next/link';
import { useId } from 'react';

import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { ROUTES } from '@/constants/routes';
import { toMemberNickname } from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubMemberSectionProps } from '../types';

const MAX_AVATAR_COUNT = 8;

const styles = {
  root: 'flex flex-col gap-3.5 rounded-lg border border-border-default p-5',
  head: 'flex items-center justify-between gap-1.5',
  title: 'flex gap-1.5 text-label-16-bold text-text-primary',
  memberCount: 'text-text-brand',
  clubMembersLink:
    'relative shrink-0 rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 focus-visible:ring-2 focus-visible:ring-border-focus',
  avatarRow: 'flex items-center',
  avatar: 'size-9 border-2 border-bg-page text-label-13-semibold not-first:-ml-2 max-[374px]:not-first:-ml-3.5',
  remainingMemberCount: 'ml-1.5 text-label-13-medium text-text-secondary',
} as const;

export function ClubMemberSection({ clubId, memberCount, memberList }: ClubMemberSectionProps) {
  const titleId = useId();
  const visibleMemberList = memberList
    .slice(0, MAX_AVATAR_COUNT)
    .map(({ accountId, nickname }) => ({ accountId, nickname: toMemberNickname(nickname) }));
  const remainingMemberCount = memberCount - visibleMemberList.length;

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          <span>{CLUB_HOME_TEXT.CLUB_MEMBER_TITLE}</span>
          <span className={styles.memberCount}>{memberCount.toLocaleString('ko-KR')}</span>
        </h2>
        <Link
          href={ROUTES.CLUB_MEMBERS(clubId)}
          aria-label={CLUB_HOME_TEXT.CLUB_MEMBERS_LINK_LABEL}
          className={styles.clubMembersLink}
        >
          {CLUB_HOME_TEXT.CLUB_MEMBERS_LINK}
        </Link>
      </div>
      <div
        role="img"
        aria-label={CLUB_HOME_TEXT.MEMBER_AVATAR_LIST_LABEL(
          visibleMemberList.map(({ nickname }) => nickname),
          remainingMemberCount
        )}
        className={styles.avatarRow}
      >
        {visibleMemberList.map(({ accountId, nickname }) => (
          <InitialAvatar key={accountId} accountId={accountId} nickname={nickname} className={styles.avatar} />
        ))}
        {remainingMemberCount > 0 && (
          <span className={styles.remainingMemberCount}>
            {CLUB_HOME_TEXT.REMAINING_MEMBER_COUNT(remainingMemberCount)}
          </span>
        )}
      </div>
    </section>
  );
}
