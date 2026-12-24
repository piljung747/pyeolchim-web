import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { toVoteInfoText } from '@/services/vote';

import { CLUB_HOME_VOTE_TEXT } from '../constants';
import type { ClubHomeVoteCardProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4 rounded-[14px] bg-bg-accent-subtle p-4 md:flex-row md:items-center md:gap-6 md:p-6',
  textGroup: 'flex min-w-0 flex-col gap-1.5 md:flex-1',
  title: 'text-label-18-bold break-keep wrap-anywhere text-text-primary',
  meta: 'text-label-14-regular break-keep wrap-anywhere text-text-secondary',
  track: 'h-1.5 w-full max-w-120 overflow-hidden rounded-full bg-bg-page',
  fill: 'h-full rounded-full bg-text-accent',
  voteLink: 'max-md:w-full',
} as const;

export function ClubHomeVoteCard({ clubId, vote }: ClubHomeVoteCardProps) {
  const { voteId, voteType, voteQuestion, candidateCount, memberCount, voterCount, voted } = vote;

  return (
    <div className={styles.root}>
      <div className={styles.textGroup}>
        <Badge variant={voted ? 'outline' : 'accentPoint'}>
          {voted ? CLUB_HOME_VOTE_TEXT.VOTED : CLUB_HOME_VOTE_TEXT.NOT_VOTED}
        </Badge>
        <h3 className={styles.title}>{CLUB_HOME_VOTE_TEXT.TITLE[voteType](voteQuestion, candidateCount)}</h3>
        <p className={styles.meta}>{toVoteInfoText(vote)}</p>
        <div aria-hidden="true" className={styles.track}>
          <div className={styles.fill} style={{ width: `${(voterCount / memberCount) * 100}%` }} />
        </div>
      </div>
      <Button asChild variant="secondary" className={styles.voteLink}>
        <Link href={ROUTES.VOTE(clubId, voteId)}>{CLUB_HOME_VOTE_TEXT.VOTE_LINK}</Link>
      </Button>
    </div>
  );
}
