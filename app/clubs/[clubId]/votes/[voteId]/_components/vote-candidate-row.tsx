import type { MouseEvent } from 'react';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { CheckIcon } from '@/components/common/icons/check-icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getBallotPercent } from '@/services/vote';

import { VOTE_CANDIDATE_ROW_TEXT, VOTE_ID } from '../constants';
import type { VoteCandidateAction, VoteCandidateRowProps } from '../types';
import { toRecommendedText, toVoteCandidateName } from './vote-candidate-text';

const styles = {
  root: 'flex items-center gap-8 border-border-default bg-bg-surface px-7 py-5 not-last:border-b md:first:rounded-t-[11px] md:last:rounded-b-[11px] max-md:flex-col max-md:items-stretch max-md:gap-2.5 max-md:rounded-[14px] max-md:border max-md:p-3.5',
  highlighted: 'bg-bg-brand-subtle max-md:border-bg-brand',
  candidate: 'flex min-w-0 flex-1 items-center gap-4 max-md:flex-none max-md:gap-3',
  cover: 'h-20.25 w-14 rounded-sm border border-border-default max-md:h-14.5 max-md:w-10 max-md:rounded-[3px]',
  textGroup: 'flex min-w-0 flex-1 flex-col gap-1 wrap-anywhere max-md:gap-0.5',
  name: 'text-body-17-bold text-text-primary max-md:text-label-15-bold',
  author: 'text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  recommend: 'text-body-14-regular text-text-secondary max-md:text-caption-12-regular',
  ballot:
    'flex w-70 shrink-0 flex-col gap-2 max-lg:w-40 max-md:w-full max-md:flex-row-reverse max-md:items-center max-md:gap-2.5',
  ballotText:
    'flex items-center justify-between max-md:shrink-0 max-md:text-caption-12-semibold max-md:text-text-secondary',
  ballotCount: 'text-label-15-bold text-text-primary max-md:text-caption-12-semibold max-md:text-text-secondary',
  ballotCountHighlighted: 'text-text-brand',
  ballotSeparator: 'whitespace-pre md:hidden',
  ballotPercent: 'text-label-13-regular text-text-tertiary max-md:text-caption-12-semibold max-md:text-text-secondary',
  ballotTrack: 'h-2 rounded-sm bg-bg-subtle max-md:min-w-0 max-md:flex-1',
  ballotFill: 'h-2 rounded-sm bg-border-brand/35',
  ballotFillHighlighted: 'bg-bg-brand',
  action:
    'flex w-28 shrink-0 flex-col items-end gap-2 max-md:w-full max-md:flex-row-reverse max-md:items-center max-md:gap-4',
  actionEmpty: 'max-md:hidden',
  ballotUpdate: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
  // 의사요소의 top 은 테두리 1px 안쪽에서 재므로 9px 이어야 아래 '내리기' 의 누르는 영역과 간격 8 의 가운데에서 만난다
  ballotUpdateAboveDelete: 'md:before:-top-2.25 md:before:translate-y-0',
  voted: 'flex items-center gap-1.5 text-label-14-semibold text-text-brand',
  votedButton:
    'gap-1.5 rounded-sm p-0 text-text-brand hover:underline disabled:bg-transparent [&_svg]:size-4.5',
  candidateDelete:
    'rounded-sm p-0 text-label-13-medium before:-inset-x-2 before:-top-1 before:translate-y-0 disabled:bg-transparent max-md:before:top-1/2 max-md:before:-translate-y-1/2',
} as const;

export function VoteCandidateRow({
  voteType,
  candidate,
  voterCount,
  isHighlighted,
  isVoteClosed,
  isActionColumnVisible,
  pendingAction,
  isActionDisabled,
  onAction,
}: VoteCandidateRowProps) {
  const { candidateId, bookAuthor, bookCoverUri, recommendReason, voted, ballotCount, deletable } = candidate;
  const candidateName = toVoteCandidateName(candidate);
  const recommendedText = toRecommendedText(candidate);

  // 이중 누름의 둘째 누름은 응답 뒤에 바뀐 버튼에 닿아 방금 한 일을 되돌린다. 키보드로 누르면 detail 이 0 이다
  const handleActionClick = (event: MouseEvent, action: VoteCandidateAction) => {
    if (event.detail <= 1) onAction(action);
  };

  const renderBallot = () => {
    if (ballotCount === null) return null;
    const ballotPercentText = VOTE_CANDIDATE_ROW_TEXT.BALLOT_PERCENT(getBallotPercent(ballotCount, voterCount));
    return (
      <div className={styles.ballot}>
        <p className={styles.ballotText}>
          <span className={cn(styles.ballotCount, isHighlighted && styles.ballotCountHighlighted)}>
            {VOTE_CANDIDATE_ROW_TEXT.BALLOT_COUNT(ballotCount)}
          </span>
          <span className={styles.ballotSeparator}> · </span>
          <span className={styles.ballotPercent}>{ballotPercentText}</span>
        </p>
        <div aria-hidden="true" className={styles.ballotTrack}>
          <div
            className={cn(styles.ballotFill, isHighlighted && styles.ballotFillHighlighted)}
            style={{ width: ballotPercentText }}
          />
        </div>
      </div>
    );
  };

  const renderVoted = () => (
    <>
      <CheckIcon variant="voteRow" />
      {VOTE_CANDIDATE_ROW_TEXT.VOTED}
    </>
  );

  const renderAction = () => {
    if (isVoteClosed) return voted && <span className={styles.voted}>{renderVoted()}</span>;
    return (
      <>
        {voted ? (
          <Button
            id={VOTE_ID.BALLOT(candidateId)}
            type="button"
            variant="link"
            className={styles.votedButton}
            aria-pressed="true"
            aria-label={VOTE_CANDIDATE_ROW_TEXT.ACTION_LABEL(candidateName, VOTE_CANDIDATE_ROW_TEXT.VOTED)}
            disabled={isActionDisabled}
            isPending={pendingAction === 'updateBallot' || pendingAction === 'deleteBallot'}
            onClick={(event) => handleActionClick(event, 'deleteBallot')}
          >
            {renderVoted()}
          </Button>
        ) : (
          <Button
            id={VOTE_ID.BALLOT(candidateId)}
            type="button"
            variant="secondary"
            size="sm"
            className={cn(styles.ballotUpdate, deletable && styles.ballotUpdateAboveDelete)}
            aria-label={VOTE_CANDIDATE_ROW_TEXT.ACTION_LABEL(candidateName, VOTE_CANDIDATE_ROW_TEXT.BALLOT_UPDATE)}
            disabled={isActionDisabled}
            isPending={pendingAction === 'updateBallot' || pendingAction === 'deleteBallot'}
            onClick={(event) => handleActionClick(event, 'updateBallot')}
          >
            {VOTE_CANDIDATE_ROW_TEXT.BALLOT_UPDATE}
          </Button>
        )}
        {deletable && (
          <Button
            id={VOTE_ID.CANDIDATE_DELETE(candidateId)}
            type="button"
            variant="link"
            className={styles.candidateDelete}
            aria-label={VOTE_CANDIDATE_ROW_TEXT.ACTION_LABEL(candidateName, VOTE_CANDIDATE_ROW_TEXT.CANDIDATE_DELETE)}
            disabled={isActionDisabled}
            isPending={pendingAction === 'deleteCandidate'}
            onClick={(event) => handleActionClick(event, 'deleteCandidate')}
          >
            {VOTE_CANDIDATE_ROW_TEXT.CANDIDATE_DELETE}
          </Button>
        )}
      </>
    );
  };

  return (
    <li className={cn(styles.root, isHighlighted && styles.highlighted)}>
      <div className={styles.candidate}>
        {voteType === 'BOOK' && <BookCover src={bookCoverUri} alt="" className={styles.cover} />}
        <div className={styles.textGroup}>
          <p className={styles.name}>{candidateName}</p>
          {bookAuthor !== null && bookAuthor !== '' && <p className={styles.author}>{bookAuthor}</p>}
          <p className={styles.recommend}>
            {recommendReason === null ? recommendedText : `${recommendedText} · ${recommendReason}`}
          </p>
        </div>
      </div>
      {renderBallot()}
      {isActionColumnVisible && (
        <div className={cn(styles.action, isVoteClosed && !voted && styles.actionEmpty)}>{renderAction()}</div>
      )}
    </li>
  );
}
