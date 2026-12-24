import Link from 'next/link';

import { CheckIcon } from '@/components/common/icons/check-icon';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toVoteInfoText, VOTE_TYPE_TEXT } from '@/services/vote';

import { VOTES_ID, VOTES_TEXT } from '../constants';
import type { VoteRowProps } from '../types';

const styles = {
  root: 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-2 rounded-lg border border-border-default bg-bg-surface px-7 py-6 outline-none focus-visible:ring-2 focus-visible:ring-border-focus max-md:grid-cols-[auto_minmax(0,1fr)] max-md:rounded-[14px] max-md:p-4',
  question:
    'text-label-18-bold wrap-break-word text-text-primary max-md:col-span-2 max-md:row-start-2 max-md:text-label-16-bold',
  closedQuestion: 'text-text-secondary',
  meta: 'col-span-2 row-start-2 text-label-14-regular text-text-secondary max-md:row-start-3 max-md:text-caption-12-regular',
  action: 'col-start-3 row-span-2 row-start-1 ml-2.5 self-center',
  ballotUpdate:
    'max-md:col-span-2 max-md:col-start-1 max-md:row-span-1 max-md:row-start-4 max-md:ml-0 max-md:h-10 max-md:px-4 max-md:text-label-15-semibold',
  status:
    'flex items-center gap-1.5 text-label-14-semibold max-md:col-start-2 max-md:row-span-1 max-md:row-start-1 max-md:ml-0 max-md:justify-self-end',
  voted: 'text-text-brand',
  closed: 'text-text-secondary',
} as const;

export function VoteRow({ vote, href }: VoteRowProps) {
  const { voteId, voteType, voteQuestion, voteStat, voted } = vote;
  const isClosed = voteStat === 'CLOSED';

  const renderAction = () => {
    if (isClosed) {
      return (
        <span className={cn(styles.action, styles.status, styles.closed)}>
          {VOTES_TEXT.RESULT_SHOW}
          <ChevronRightIcon variant="voteRow" />
        </span>
      );
    }
    if (voted) {
      return (
        <span className={cn(styles.action, styles.status, styles.voted)}>
          <CheckIcon variant="voteRow" />
          {VOTES_TEXT.VOTED}
        </span>
      );
    }
    return (
      <span
        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), styles.action, styles.ballotUpdate)}
      >
        {VOTES_TEXT.BALLOT_UPDATE}
      </span>
    );
  };

  return (
    <Link id={VOTES_ID.ROW(voteId)} href={href} className={styles.root}>
      <Badge variant={isClosed ? 'muted' : 'subtle'}>{VOTE_TYPE_TEXT[voteType]}</Badge>
      <span className={cn(styles.question, isClosed && styles.closedQuestion)}>{voteQuestion}</span>
      <span className={styles.meta}>{toVoteInfoText(vote)}</span>
      {renderAction()}
    </Link>
  );
}
