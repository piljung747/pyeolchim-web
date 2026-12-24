import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toDtTextWithYear, toMemberNickname } from '@/services/club';
import {
  VOTE_CANDIDATE_EMPTY_MESSAGE,
  VOTE_STAT_TEXT,
  VOTE_TYPE_TEXT,
  toVoteDtmText,
  toVoterCountText,
  type VoteResponse,
} from '@/services/vote';

import { VOTE_ID, VOTE_TEXT } from '../constants';
import type { VoteHeaderProps } from '../types';

const styles = {
  root: 'grid grid-cols-[minmax(0,1fr)_auto] border-b border-border-default pb-6',
  voteStat: 'max-md:self-center',
  voteQuestion:
    'col-start-1 mt-2.5 text-heading-28-bold wrap-anywhere text-text-primary max-md:col-span-2 max-md:mt-4 max-md:text-heading-22-bold',
  info: 'col-start-1 mt-2.5 text-body-14-regular break-keep wrap-anywhere text-text-secondary max-md:col-span-2 max-md:mt-1 max-md:text-caption-12-regular',
  voteCloseGuide:
    'col-start-1 mt-2.5 text-label-13-regular break-keep text-text-tertiary max-md:col-span-2',
  voteClose:
    'col-start-2 row-start-1 ml-4 max-md:h-8 max-md:px-3 max-md:text-label-14-semibold max-md:before:absolute max-md:before:inset-x-0 max-md:before:top-1/2 max-md:before:h-11 max-md:before:-translate-y-1/2 md:row-end-5 md:self-end',
} as const;

const toInfoText = (vote: VoteResponse): string => {
  const { voteType, voteStat, nickname, voteOpenDtm, voteDeadlineDtm, voteCloseDtm } = vote;
  const dtmText =
    voteStat === 'OPEN'
      ? VOTE_TEXT.DEADLINE(toVoteDtmText(voteDeadlineDtm))
      : VOTE_TEXT.CLOSED_DTM(toVoteDtmText(voteCloseDtm ?? voteDeadlineDtm));
  const openInfoText = VOTE_TEXT.OPEN_INFO(
    VOTE_TYPE_TEXT[voteType],
    toMemberNickname(nickname),
    toDtTextWithYear(voteOpenDtm)
  );
  return `${openInfoText} · ${dtmText} · ${toVoterCountText(vote)}`;
};

export function VoteHeader({ vote, onVoteClose }: VoteHeaderProps) {
  const { voteQuestion, voteStat, voteClosable, candidateList } = vote;
  const isCandidateRequired = voteClosable && candidateList.length === 0;

  return (
    <div className={styles.root}>
      <Badge variant={voteStat === 'OPEN' ? 'accentPoint' : 'muted'} className={styles.voteStat}>
        {VOTE_STAT_TEXT[voteStat]}
      </Badge>
      <h2 className={styles.voteQuestion}>{voteQuestion}</h2>
      <p className={styles.info}>{toInfoText(vote)}</p>
      {isCandidateRequired && <p className={styles.voteCloseGuide}>{VOTE_CANDIDATE_EMPTY_MESSAGE}</p>}
      {voteClosable && (
        <Button
          id={VOTE_ID.VOTE_CLOSE}
          type="button"
          variant="secondary"
          size="lg"
          className={styles.voteClose}
          disabled={isCandidateRequired}
          onClick={onVoteClose}
        >
          {VOTE_TEXT.VOTE_CLOSE}
        </Button>
      )}
    </div>
  );
}
