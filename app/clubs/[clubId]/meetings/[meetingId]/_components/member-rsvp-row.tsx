'use client';

import { useEffect, useId, useRef } from 'react';

import { ClubMemberRoleBadge } from '@/components/common/club-member-role-badge/club-member-role-badge';
import { PencilIcon } from '@/components/common/icons/pencil-icon';
import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { RsvpButtonGroup } from '@/components/common/rsvp-button-group/rsvp-button-group';
import { isFocusLost } from '@/hooks/use-return-focus';
import { cn } from '@/lib/utils';
import {
  CLUB_ERROR_CODE,
  CLUB_ERROR_MESSAGE,
  isClubManager,
  RSVP_STAT_TEXT,
  toMemberNickname,
  toRsvpStatText,
  type RsvpOption,
} from '@/services/club';

import { MEETING_TEXT } from '../constants';
import type { MemberRsvpRowProps } from '../types';

const RSVP_OPTION_VALUE_LIST: readonly RsvpOption['value'][] = ['ABSENT', 'ATTENDING'];

const styles = {
  root: 'flex items-center gap-3 px-4 py-3',
  idle: 'border-b border-border-default',
  open: 'rounded-[10px] bg-bg-subtle',
  avatar: 'size-10',
  nickname: 'min-w-0 truncate text-label-15-semibold text-text-primary',
  right: 'ml-auto flex shrink-0 items-center gap-3',
  rsvpStat: 'text-label-14-medium text-text-secondary',
  fullReason: 'text-label-13-regular text-text-tertiary',
  buttonGroup: 'w-50 [&_button]:basis-24',
  iconButton:
    'relative flex size-10 items-center justify-center rounded-md text-icon-primary outline-none before:absolute before:-inset-0.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  iconButtonPlaceholder: 'size-10',
  closeIcon: 'size-5',
} as const;

export function MemberRsvpRow({
  memberRsvp,
  isMeetingFull,
  isOpen,
  isPending,
  onOpen,
  onClose,
  onSelect,
}: MemberRsvpRowProps) {
  const { accountId, memberRole, rsvpStat } = memberRsvp;
  const nickname = toMemberNickname(memberRsvp.nickname);
  const rowRef = useRef<HTMLLIElement>(null);
  const wasOpenRef = useRef(isOpen);
  const fullReasonId = useId();
  const isFullReasonVisible = isMeetingFull && rsvpStat !== 'ATTENDING';
  const updateLabel = MEETING_TEXT.MEMBER_RSVP_UPDATE(nickname);

  // 연필과 응답 버튼이 서로 바뀌면 누른 버튼이 사라져 포커스를 잃으므로 같은 행의 첫 버튼으로 옮긴다
  useEffect(() => {
    if (wasOpenRef.current === isOpen) return;
    wasOpenRef.current = isOpen;
    if (isOpen || isFocusLost()) {
      rowRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    }
  }, [isOpen]);

  return (
    <li ref={rowRef} className={cn(styles.root, isOpen ? styles.open : styles.idle)}>
      <InitialAvatar accountId={accountId} nickname={nickname} className={styles.avatar} />
      <span className={styles.nickname}>{nickname}</span>
      {memberRole !== null && isClubManager(memberRole) && <ClubMemberRoleBadge memberRole={memberRole} />}
      {isOpen ? (
        <div role="group" aria-label={updateLabel} className={styles.right}>
          {isFullReasonVisible && (
            <p id={fullReasonId} className={styles.fullReason}>
              {CLUB_ERROR_MESSAGE[CLUB_ERROR_CODE.ATTENDEE_COUNT_EXCEEDED]}
            </p>
          )}
          <div className={styles.buttonGroup}>
            <RsvpButtonGroup
              optionList={RSVP_OPTION_VALUE_LIST.map((value) => ({
                value,
                label: RSVP_STAT_TEXT[value],
                isSelected: rsvpStat === value,
              }))}
              variant="web"
              isPending={isPending}
              attendingDisabledReasonId={isFullReasonVisible ? fullReasonId : undefined}
              onSelect={onSelect}
            />
          </div>
          <button
            type="button"
            aria-label={MEETING_TEXT.CLOSE}
            disabled={isPending}
            className={styles.iconButton}
            onClick={onClose}
          >
            <XMarkIcon variant="memberRsvpRow" className={styles.closeIcon} />
          </button>
        </div>
      ) : (
        <div className={styles.right}>
          <span className={styles.rsvpStat}>{toRsvpStatText(memberRsvp)}</span>
          {memberRole === null ? (
            <span aria-hidden="true" className={styles.iconButtonPlaceholder} />
          ) : (
            <button
              type="button"
              aria-label={updateLabel}
              disabled={isPending}
              className={styles.iconButton}
              onClick={onOpen}
            >
              <PencilIcon />
            </button>
          )}
        </div>
      )}
    </li>
  );
}
