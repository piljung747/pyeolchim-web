import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { isClubManager } from '@/services/club';
import { VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE, type VoteResponse } from '@/services/vote';

import { VOTE_ID, VOTE_TEXT } from '../constants';
import type { VoteViewProps } from '../types';
import { VoteCandidateRow } from './vote-candidate-row';
import { VoteHeader } from './vote-header';
import { VoteResultBox } from './vote-result-box';

const styles = {
  root: 'flex flex-col gap-6 pt-6 outline-none md:pt-10',
  back: 'relative flex items-center gap-1 self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus',
  backIcon: 'shrink-0 text-icon-secondary',
  notice:
    'rounded-md bg-bg-subtle px-4 py-3 text-body-14-regular break-keep text-text-secondary max-md:text-caption-12-medium',
  // 투표 목록의 빈 상자와 달리 이 상자의 시안은 그림 · 제목 · 도움말 · 버튼의 간격이 모두 12 다
  empty: 'gap-3 py-22 *:mt-0',
  candidateList:
    'rounded-lg border border-border-default max-md:flex max-md:flex-col max-md:gap-2.5 max-md:rounded-none max-md:border-0',
  candidateRegister: 'flex flex-wrap items-center gap-3',
  guide: 'text-label-13-regular break-keep text-text-tertiary',
} as const;

export function VoteView({
  club,
  vote,
  isFailed,
  pendingAction,
  isActionDisabled,
  onRetry,
  onVoteClose,
  onCandidateRegister,
  onAction,
}: VoteViewProps) {
  const renderCandidateEmpty = ({ voteType, voteStat, candidateRegisterAvailability }: VoteResponse) => {
    if (voteStat === 'CLOSED') {
      return <SectionEmpty variant="large" className={styles.empty} title={VOTE_TEXT.NO_CANDIDATE} />;
    }
    return (
      <SectionEmpty
        variant="large"
        className={styles.empty}
        title={VOTE_TEXT.CANDIDATE_EMPTY}
        description={
          candidateRegisterAvailability === 'CLUB_MANAGER_REQUIRED'
            ? VOTE_TEXT.CANDIDATE_REGISTER_MANAGER_REQUIRED
            : VOTE_TEXT.CANDIDATE_EMPTY_GUIDE[voteType]
        }
        action={
          candidateRegisterAvailability === 'AVAILABLE' ? (
            <Button id={VOTE_ID.CANDIDATE_REGISTER} type="button" onClick={onCandidateRegister}>
              {VOTE_TEXT.CANDIDATE_REGISTER}
            </Button>
          ) : undefined
        }
      />
    );
  };

  const renderSummary = (openedVote: VoteResponse) => {
    const { voteStat, voteResultType, topBallotCount, multipleBallotEnabled, meetingRegisterable } = openedVote;
    if (voteStat === 'OPEN') {
      return (
        <p className={styles.notice}>
          {multipleBallotEnabled ? VOTE_TEXT.MULTIPLE_BALLOT_GUIDE : VOTE_TEXT.SINGLE_BALLOT_GUIDE}
        </p>
      );
    }
    if (voteResultType === 'NO_BALLOT') return <p className={styles.notice}>{VOTE_TEXT.NO_BALLOT}</p>;
    if (topBallotCount === null) return null;
    return (
      <VoteResultBox
        clubId={club.clubId}
        vote={openedVote}
        topBallotCount={topBallotCount}
        isMeetingRegisterLinkVisible={meetingRegisterable && isClubManager(club.myMemberRole)}
      />
    );
  };

  const renderCandidateRegister = ({ voteType, candidateRegisterAvailability }: VoteResponse) => {
    if (candidateRegisterAvailability === 'VOTE_CLOSED') return null;
    if (candidateRegisterAvailability === 'CLUB_MANAGER_REQUIRED') {
      return <p className={styles.guide}>{VOTE_TEXT.CANDIDATE_REGISTER_MANAGER_REQUIRED}</p>;
    }
    const isCandidateCountExceeded = candidateRegisterAvailability === 'VOTE_CANDIDATE_COUNT_EXCEEDED';
    return (
      <div className={styles.candidateRegister}>
        <Button
          id={VOTE_ID.CANDIDATE_REGISTER}
          type="button"
          variant="secondary"
          size="lg"
          disabled={isCandidateCountExceeded}
          onClick={onCandidateRegister}
        >
          {VOTE_TEXT.CANDIDATE_REGISTER}
        </Button>
        {isCandidateCountExceeded && (
          <p className={styles.guide}>{VOTE_CANDIDATE_COUNT_EXCEEDED_MESSAGE[voteType]}</p>
        )}
      </div>
    );
  };

  const renderVote = (openedVote: VoteResponse) => {
    const { voteType, voteStat, voted, voterCount, candidateList, topCandidateIdList } = openedVote;
    const isVoteClosed = voteStat === 'CLOSED';
    return (
      <>
        <VoteHeader vote={openedVote} onVoteClose={onVoteClose} />
        {candidateList.length === 0 ? (
          renderCandidateEmpty(openedVote)
        ) : (
          <>
            {renderSummary(openedVote)}
            <ul className={styles.candidateList}>
              {candidateList.map((candidate) => {
                const { candidateId } = candidate;
                return (
                  <VoteCandidateRow
                    key={candidateId}
                    voteType={voteType}
                    candidate={candidate}
                    voterCount={voterCount}
                    isHighlighted={isVoteClosed ? topCandidateIdList.includes(candidateId) : candidate.voted}
                    isVoteClosed={isVoteClosed}
                    isActionColumnVisible={!isVoteClosed || voted}
                    pendingAction={pendingAction?.candidateId === candidateId ? pendingAction.action : null}
                    isActionDisabled={isActionDisabled}
                    onAction={(action) => onAction(action, candidateId)}
                  />
                );
              })}
            </ul>
            {renderCandidateRegister(openedVote)}
          </>
        )}
      </>
    );
  };

  const renderSectionState = () =>
    isFailed ? <SectionFailed onRetry={onRetry} /> : <SectionSkeleton variant="list" />;

  return (
    <div id={VOTE_ID.CONTENT} tabIndex={-1} className={styles.root}>
      <Link href={ROUTES.VOTES(club.clubId)} className={styles.back}>
        <ChevronLeftIcon variant="voteContent" className={styles.backIcon} />
        {VOTE_TEXT.BACK}
      </Link>
      {vote === undefined ? renderSectionState() : renderVote(vote)}
    </div>
  );
}
