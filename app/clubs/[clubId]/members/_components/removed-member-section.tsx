'use client';

import { useId, useState } from 'react';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { cn } from '@/lib/utils';

import { REMOVED_MEMBER_SECTION_TEXT } from '../constants';
import type { RemovedMemberSectionProps } from '../types';
import { RemovedMemberRow } from './removed-member-row';

const styles = {
  root: 'flex flex-col gap-3 rounded-lg border border-border-default px-5 py-4',
  toggle:
    'relative flex w-full items-center gap-2 rounded-sm text-left outline-none before:absolute before:-inset-x-5 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus',
  textGroup: 'flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1',
  title: 'flex-auto text-label-15-semibold text-text-primary',
  clubManagerOnly: 'text-label-13-regular text-text-tertiary',
  chevron: 'shrink-0 text-icon-secondary',
  chevronExpanded: 'rotate-180',
  content: 'flex flex-col gap-3',
  list: 'flex flex-col gap-3',
  releaseGuide: 'text-label-13-regular break-keep text-text-tertiary',
} as const;

export function RemovedMemberSection({
  removedMemberList,
  isClubClosed,
  releasingRemovedMemberId,
  onRelease,
}: RemovedMemberSectionProps) {
  const titleId = useId();
  const contentId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <h3>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? contentId : undefined}
          className={styles.toggle}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span className={styles.textGroup}>
            <span id={titleId} className={styles.title}>
              {REMOVED_MEMBER_SECTION_TEXT.TITLE(removedMemberList.length)}
            </span>
            <span className={styles.clubManagerOnly}>{REMOVED_MEMBER_SECTION_TEXT.CLUB_MANAGER_ONLY}</span>
          </span>
          <ChevronDownIcon
            variant="removedMemberSection"
            className={cn(styles.chevron, isExpanded && styles.chevronExpanded)}
          />
        </button>
      </h3>
      {isExpanded && (
        <div id={contentId} className={styles.content}>
          <ul className={styles.list}>
            {removedMemberList.map((removedMember) => (
              <RemovedMemberRow
                key={removedMember.removedMemberId}
                removedMember={removedMember}
                isReleaseVisible={!isClubClosed}
                isReleasing={removedMember.removedMemberId === releasingRemovedMemberId}
                isReleaseDisabled={releasingRemovedMemberId !== null}
                onRelease={onRelease}
              />
            ))}
          </ul>
          {!isClubClosed && <p className={styles.releaseGuide}>{REMOVED_MEMBER_SECTION_TEXT.RELEASE_GUIDE}</p>}
        </div>
      )}
    </section>
  );
}
