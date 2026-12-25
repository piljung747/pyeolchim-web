import { notFound } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { useRecord, useRecordComments } from '@/hooks/queries/record/use-record-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError, isClubNotFoundError } from '@/services/club';
import { isRecordNotFoundError } from '@/services/record';

import { ClubFrame, ClubFrameMobileHeader } from '../../../_components/club-frame';
import type { ClubMemberRecordContentProps } from '../types';
import { LeftClubRecordSectionState, LeftClubRecordSkeleton } from './left-club-record-frame';
import { RecordClubMemberRequired } from './record-club-member-required';
import { RecordCommentSection } from './record-comment-section';
import { RecordDeleteAlert } from './record-delete-alert';
import { RecordQuestionBox } from './record-question-box';
import { RecordQuestionSection } from './record-question-section';
import { RecordView } from './record-view';

const styles = {
  sectionState: 'max-md:px-5 max-md:pt-6',
} as const;

export function ClubMemberRecordContent({ clubId, recordId, isDeleting, onDelete }: ClubMemberRecordContentProps) {
  // 아래 ClubFrame 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 다시 그려지지 않을 수 있으므로 여기서 꺼낸다
  const {
    data: recordData,
    error: recordError,
    fetchStatus: recordFetchStatus,
    refetch: refetchRecord,
  } = useRecord(clubId, recordId);
  const {
    data: commentsData,
    error: commentsError,
    isSuccess: isCommentsSuccess,
    refetch: refetchComments,
  } = useRecordComments(clubId, recordId);
  const { error: clubError, fetchStatus: clubFetchStatus, isSuccess: isClubSuccess } = useClub(clubId);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [isRecordRechecked, setIsRecordRechecked] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null);

  // 나간 모임의 내 글인지는 기록 조회만 알려 주므로, 모임이나 댓글이 거부되면 앞서 받은 기록도 한 번 다시 받아 그 답으로 가른다
  const isCommentsRejected = isClubMemberRequiredError(commentsError);
  const isClubRejected = isClubNotFoundError(clubError);
  const isRejected = isCommentsRejected || isClubRejected;
  // 모임 조회는 다시 받는 동안에도 앞 오류를 들고 있어 다시 모임원이 된 사람도 거부된 것으로 보인다. ClubFrame 이 뜨며 또 받으므로 기록을 확인한 뒤에는 기다리지 않는다
  const isClubAnswerPending = isClubRejected && clubFetchStatus !== 'idle' && !isRecordRechecked;
  const isAnswerPending = recordFetchStatus !== 'idle' || isClubAnswerPending;
  const isRecordRecheckRequired =
    isRejected && !isAnswerPending && !isRecordRechecked && recordData !== undefined && recordError === null;
  // 받은 적 없는 조회는 다시 받는 동안 앞 오류가 비므로, 거부가 안 보인다고 풀면 계속 거부하는 서버에 끝없이 다시 묻는다
  if (isClubSuccess && isCommentsSuccess && isRecordRechecked) setIsRecordRechecked(false);

  useEffect(() => {
    if (!isRecordRecheckRequired) return;
    setIsRecordRechecked(true);
    void refetchRecord();
  }, [isRecordRecheckRequired, refetchRecord]);

  const renderSectionState = () => {
    if (recordError === null) return <SectionSkeleton variant="card" />;
    return isUnauthorizedError(recordError) ? null : <SectionFailed onRetry={() => void refetchRecord()} />;
  };

  // 기록의 거부는 부모가 판정해 화면을 바꾼다. 앞 화면이 남긴 거부일 수도 있어 그때까지 앞서 받은 글을 그리지 않는다
  if (isClubMemberRequiredError(recordError) || (isRejected && (isAnswerPending || isRecordRecheckRequired))) {
    return <LeftClubRecordSkeleton />;
  }
  if (isRejected && recordError !== null && !isRecordNotFoundError(recordError)) {
    return <LeftClubRecordSectionState>{renderSectionState()}</LeftClubRecordSectionState>;
  }
  if (isCommentsRejected) return <RecordClubMemberRequired clubId={clubId} />;
  // 지우는 동안 다시 받은 기록도 없는 기록으로 온다. 그때 화면을 내리면 회차 상세로 가는 이동 대신 없는 페이지가 보인다
  if (!isDeleting && (isRecordNotFoundError(recordError) || isRecordNotFoundError(commentsError))) notFound();

  return (
    <ClubFrame clubId={clubId} isClubHeaderHidden>
      {() => {
        if (!recordData) {
          return (
            <>
              <ClubFrameMobileHeader clubId={clubId} />
              <div className={styles.sectionState}>{renderSectionState()}</div>
            </>
          );
        }
        const { recordType, questionList, writable } = recordData;
        return (
          <>
            <RecordView
              clubId={clubId}
              record={recordData}
              onDelete={(pressedButton) => {
                deleteButtonRef.current = pressedButton;
                setIsDeleteAlertOpen(true);
              }}
            >
              {recordType === 'PRESENTATION' && (
                <RecordQuestionSection questionCount={questionList.length}>
                  {questionList.map((question) => (
                    <RecordQuestionBox
                      key={question.questionId}
                      clubId={clubId}
                      recordId={recordId}
                      question={question}
                      isWritable={writable}
                      refetchRecord={refetchRecord}
                    />
                  ))}
                </RecordQuestionSection>
              )}
              <RecordCommentSection
                clubId={clubId}
                recordId={recordId}
                commentList={commentsData?.commentList}
                isFailed={commentsError !== null && !isUnauthorizedError(commentsError)}
                isWritable={writable}
                onRetry={() => void refetchComments()}
              />
            </RecordView>
            <RecordDeleteAlert
              isOpen={isDeleteAlertOpen && writable}
              isPending={isDeleting}
              onClose={() => setIsDeleteAlertOpen(false)}
              onConfirm={() => onDelete(recordData)}
              onFocusReturn={() => focusFirst([deleteButtonRef.current])}
            />
          </>
        );
      }}
    </ClubFrame>
  );
}
