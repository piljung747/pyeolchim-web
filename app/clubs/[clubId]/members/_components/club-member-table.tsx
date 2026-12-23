'use client';

import { useEffect, useRef, useState } from 'react';

import {
  getClubMemberMenuActionList,
  type ClubMemberItemResponse,
  type ClubMemberMenuAction,
} from '@/services/club';

import { CLUB_MEMBERS_TEXT, VISIBLE_CLUB_MEMBER_COUNT } from '../constants';
import type { ClubMemberTableProps } from '../types';
import { ClubMemberRow } from './club-member-row';

const styles = {
  root: 'flex flex-col gap-6',
  container: '@container',
  headerRow:
    'grid grid-cols-[minmax(0,1fr)_160px_260px_80px_32px] gap-4 rounded-md bg-bg-table-header px-4 py-2.5 text-label-13-semibold text-text-tertiary md:@max-[880px]:grid-cols-[minmax(0,1fr)_96px_200px_56px_32px] max-md:sr-only',
  menuHeader: 'sr-only',
  more: 'relative self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function ClubMemberTable({
  titleId,
  memberList,
  myMemberRole,
  isClubClosed,
  processingAccountId,
  onMenuActionSelect,
}: ClubMemberTableProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const firstExpandedRowRef = useRef<HTMLDivElement>(null);
  const visibleMemberList = isExpanded ? memberList : memberList.slice(0, VISIBLE_CLUB_MEMBER_COUNT);
  const hiddenMemberCount = memberList.length - visibleMemberList.length;

  const getMenuActionList = (member: ClubMemberItemResponse): readonly ClubMemberMenuAction[] => {
    const menuActionList = getClubMemberMenuActionList(myMemberRole, member);
    return isClubClosed ? menuActionList.filter((action) => action === 'transferLeader') : menuActionList;
  };

  // 누른 더 보기 버튼이 사라져 초점을 잃으므로 새로 보인 첫 줄로 옮긴다
  useEffect(() => {
    if (isExpanded) firstExpandedRowRef.current?.focus();
  }, [isExpanded]);

  return (
    <div className={styles.root}>
      <div className={styles.container}>
        <div role="table" aria-labelledby={titleId}>
          <div role="rowgroup">
            <div role="row" className={styles.headerRow}>
              <div role="columnheader">{CLUB_MEMBERS_TEXT.NICKNAME_HEADER}</div>
              <div role="columnheader">{CLUB_MEMBERS_TEXT.MEMBER_ROLE_HEADER}</div>
              <div role="columnheader">{CLUB_MEMBERS_TEXT.JOIN_DT_HEADER}</div>
              <div role="columnheader">{CLUB_MEMBERS_TEXT.ATTENDED_MEETING_COUNT_HEADER}</div>
              <div role="columnheader">
                <span className={styles.menuHeader}>{CLUB_MEMBERS_TEXT.MENU_HEADER}</span>
              </div>
            </div>
          </div>
          <div role="rowgroup">
            {visibleMemberList.map((member, index) => (
              <ClubMemberRow
                key={member.accountId}
                ref={index === VISIBLE_CLUB_MEMBER_COUNT ? firstExpandedRowRef : undefined}
                member={member}
                menuActionList={getMenuActionList(member)}
                isProcessing={member.accountId === processingAccountId}
                isMenuDisabled={processingAccountId !== null}
                onMenuActionSelect={onMenuActionSelect}
              />
            ))}
          </div>
        </div>
      </div>
      {hiddenMemberCount > 0 && (
        <button type="button" className={styles.more} onClick={() => setIsExpanded(true)}>
          {CLUB_MEMBERS_TEXT.MORE(hiddenMemberCount)}
        </button>
      )}
    </div>
  );
}
