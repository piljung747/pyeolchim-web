import Link from 'next/link';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

import { VOTE_CANDIDATE_ROW_TEXT, VOTE_ID, VOTE_RESULT_TEXT } from '../constants';
import type { VoteResultBoxProps } from '../types';
import { toRecommendedText, toVoteCandidateName } from './vote-candidate-text';

// 768 미만은 제목 줄이 표지 위로 올라가므로 묶음을 풀어 격자에 직접 놓는다
const styles = {
  root: 'flex flex-col gap-6 rounded-lg bg-bg-brand-subtle px-8 py-7 max-md:rounded-[14px] max-md:p-4',
  candidate:
    'flex items-center gap-6 max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-x-3.5 max-md:gap-y-2.5',
  cover: 'h-30.5 w-21 rounded-sm shadow-book-cover max-md:row-start-2 max-md:h-19 max-md:w-13',
  body: 'flex min-w-0 flex-1 items-center gap-6 max-lg:flex-col max-lg:items-start max-lg:gap-3 max-md:contents',
  textGroup: 'flex min-w-0 flex-col gap-1.5 lg:flex-1 max-md:contents',
  title: 'text-label-13-semibold text-text-brand max-md:col-span-2 max-md:row-start-1 max-md:text-caption-12-semibold',
  nameGroup: 'flex min-w-0 flex-col gap-1.5 max-md:row-start-2 max-md:self-center',
  nameGroupWithoutCover: 'max-md:col-span-2',
  name: 'text-heading-24-bold wrap-anywhere text-text-primary max-md:text-label-17-bold',
  info: 'text-body-14-regular break-keep wrap-anywhere text-text-secondary max-md:text-caption-12-regular',
  meetingRegister: 'max-md:col-span-2 max-md:w-full',
} as const;

export function VoteResultBox({
  clubId,
  vote: { voteId, voteType, candidateList, topCandidateIdList, meetingRegisterable, preparingMeetingId },
  topBallotCount,
  isMeetingRegisterLinkVisible,
}: VoteResultBoxProps) {
  const isBookVote = voteType === 'BOOK';

  const toInfoText = (recommendedText: string): string => {
    const infoText = VOTE_RESULT_TEXT.INFO(VOTE_CANDIDATE_ROW_TEXT.BALLOT_COUNT(topBallotCount), recommendedText);
    return meetingRegisterable ? `${infoText}. ${VOTE_RESULT_TEXT.MEETING_REGISTER_GUIDE}` : infoText;
  };

  const getMeetingHref = (candidateId: number): string =>
    preparingMeetingId === null
      ? ROUTES.MEETING_REGISTER(clubId, { voteId, candidateId })
      : ROUTES.MEETING_UPDATE(clubId, preparingMeetingId, { voteId, candidateId });

  return (
    <div className={styles.root}>
      {candidateList
        .filter(({ candidateId }) => topCandidateIdList.includes(candidateId))
        .map((candidate) => {
          const { candidateId, bookCoverUri } = candidate;
          const nameId = VOTE_ID.TOP_CANDIDATE_NAME(candidateId);
          return (
            <div key={candidateId} className={styles.candidate}>
              {isBookVote && <BookCover src={bookCoverUri} alt="" className={styles.cover} />}
              <div className={styles.body}>
                <div className={styles.textGroup}>
                  <p className={styles.title}>{VOTE_RESULT_TEXT.TITLE[voteType]}</p>
                  <div className={cn(styles.nameGroup, !isBookVote && styles.nameGroupWithoutCover)}>
                    <p id={nameId} className={styles.name}>
                      {toVoteCandidateName(candidate)}
                    </p>
                    <p className={styles.info}>{toInfoText(toRecommendedText(candidate))}</p>
                  </div>
                </div>
                {isMeetingRegisterLinkVisible && (
                  <Button asChild className={styles.meetingRegister}>
                    <Link href={getMeetingHref(candidateId)} aria-describedby={nameId}>
                      {VOTE_RESULT_TEXT.MEETING_REGISTER}
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
    </div>
  );
}
