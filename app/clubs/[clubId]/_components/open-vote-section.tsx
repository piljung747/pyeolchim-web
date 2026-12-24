import Link from 'next/link';

import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { CLUB_HOME_VOTE_TEXT } from '../constants';
import type { OpenVoteSectionProps } from '../types';
import { ClubHomeVoteCard } from './club-home-vote-card';

const styles = {
  votesLink: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

export function OpenVoteSection({ clubId, openVoteCount, nextClosingVote }: OpenVoteSectionProps) {
  if (nextClosingVote === null) return null;

  return (
    <SectionFrame
      title={CLUB_HOME_VOTE_TEXT.SECTION_TITLE(openVoteCount)}
      action={
        openVoteCount > 1 && (
          <Button asChild variant="secondary" size="sm" className={styles.votesLink}>
            <Link href={ROUTES.VOTES(clubId)} aria-label={CLUB_HOME_VOTE_TEXT.VOTES_LINK_LABEL}>
              {CLUB_HOME_VOTE_TEXT.VOTES_LINK}
            </Link>
          </Button>
        )
      }
    >
      <ClubHomeVoteCard clubId={clubId} vote={nextClosingVote} />
    </SectionFrame>
  );
}
