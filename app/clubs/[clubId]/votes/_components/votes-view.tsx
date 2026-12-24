import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { OPEN_VOTE_COUNT_EXCEEDED_MESSAGE } from '@/services/vote';

import { VOTES_ID, VOTES_TEXT } from '../constants';
import type { VotesViewProps } from '../types';
import { VoteRow } from './vote-row';

const styles = {
  root: 'flex flex-col gap-6 pt-6 md:pt-10',
  toolbar: 'flex flex-wrap items-center gap-2',
  register: 'ml-auto flex items-center gap-3',
  guide: 'text-label-13-regular text-text-tertiary',
  content: 'outline-none',
  list: 'flex flex-col gap-3 max-md:gap-2.5',
  more: 'mt-5 w-full',
} as const;

export function VotesView({
  clubId,
  votes,
  selectedVoteStat,
  isFailed,
  hasNextPage,
  isMorePending,
  onRetry,
  onVoteStatChange,
  onRegister,
  onMoreClick,
}: VotesViewProps) {
  if (votes === null) {
    return (
      <div className={styles.root}>
        {isFailed ? <SectionFailed onRetry={onRetry} /> : <SectionSkeleton variant="list" />}
      </div>
    );
  }

  const { openVoteList, closedVoteList, closedVoteCount, voteRegisterAvailability } = votes;
  const isOpenSelected = selectedVoteStat === 'OPEN';
  const voteList = isOpenSelected ? openVoteList : closedVoteList;
  const isEmpty = openVoteList.length === 0 && closedVoteCount === 0;
  const isOpenVoteCountExceeded = voteRegisterAvailability === 'OPEN_VOTE_COUNT_EXCEEDED';
  const isRegisterVisible = voteRegisterAvailability === 'AVAILABLE' || isOpenVoteCountExceeded;

  const registerButton = (
    <Button
      id={VOTES_ID.REGISTER}
      type="button"
      disabled={isOpenVoteCountExceeded}
      aria-describedby={isOpenVoteCountExceeded ? VOTES_ID.REGISTER_GUIDE : undefined}
      onClick={onRegister}
    >
      {VOTES_TEXT.REGISTER}
    </Button>
  );

  const renderVoteList = () => {
    if (isEmpty) {
      return (
        <SectionEmpty
          variant="large"
          title={VOTES_TEXT.EMPTY}
          description={isRegisterVisible ? VOTES_TEXT.EMPTY_MANAGER_GUIDE : VOTES_TEXT.EMPTY_MEMBER_GUIDE}
          action={isRegisterVisible ? registerButton : undefined}
        />
      );
    }
    if (voteList.length === 0) {
      return <SectionEmpty variant="large" title={isOpenSelected ? VOTES_TEXT.OPEN_EMPTY : VOTES_TEXT.CLOSED_EMPTY} />;
    }
    return (
      <ul className={styles.list}>
        {voteList.map((vote) => (
          <li key={vote.voteId}>
            <VoteRow vote={vote} href={ROUTES.VOTE(clubId, vote.voteId)} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <ChipGroup
          value={selectedVoteStat}
          options={[
            { value: 'OPEN', label: VOTES_TEXT.OPEN_CHIP(openVoteList.length) },
            { value: 'CLOSED', label: VOTES_TEXT.CLOSED_CHIP(closedVoteCount) },
          ]}
          onValueChange={onVoteStatChange}
        />
        {isRegisterVisible && !isEmpty && (
          <div className={styles.register}>
            {isOpenVoteCountExceeded && (
              <p id={VOTES_ID.REGISTER_GUIDE} className={styles.guide}>
                {OPEN_VOTE_COUNT_EXCEEDED_MESSAGE}
              </p>
            )}
            {registerButton}
          </div>
        )}
      </div>
      <div id={VOTES_ID.LIST} tabIndex={-1} className={styles.content}>
        {renderVoteList()}
        {!isOpenSelected && hasNextPage && (
          <Button
            type="button"
            variant="secondary"
            className={styles.more}
            isPending={isMorePending}
            onClick={onMoreClick}
          >
            {VOTES_TEXT.MORE}
          </Button>
        )}
      </div>
      <p className={styles.guide}>{VOTES_TEXT.GUIDE}</p>
    </div>
  );
}
