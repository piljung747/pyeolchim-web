'use client';

import { notFound, useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { ROUTES } from '@/constants/routes';
import { useDeleteRecord, useRecord, useRecordComments } from '@/hooks/queries/record/use-record-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import { isRecordNotFoundError, type RecordResponse } from '@/services/record';

import { NotFoundView } from '../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader } from '../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../constants';
import { RECORD_TEXT } from '../constants';
import type { RecordContentProps } from '../types';
import { RecordCommentSection } from './record-comment-section';
import { RecordDeleteAlert } from './record-delete-alert';
import { RecordQuestionBox } from './record-question-box';
import { RecordQuestionSection } from './record-question-section';
import { RecordView } from './record-view';
import { useRecordErrorToast } from './use-record-error-toast';

const styles = {
  sectionState: 'max-md:px-5 max-md:pt-6',
} as const;

export function RecordContent({ clubId, recordId }: RecordContentProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const showRecordErrorToast = useRecordErrorToast();
  // 아래 ClubFrame 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 다시 그려지지 않을 수 있으므로 여기서 꺼낸다
  const { data: recordData, error: recordError, refetch: refetchRecord } = useRecord(clubId, recordId);
  const { data: commentsData, error: commentsError, refetch: refetchComments } = useRecordComments(clubId, recordId);
  const { mutate: deleteRecord, isDeleting } = useDeleteRecord(clubId, recordId);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null);

  if (isClubMemberRequiredError(recordError) || isClubMemberRequiredError(commentsError)) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  // 지우는 동안 다시 받은 기록도 없는 기록으로 온다. 그때 화면을 내리면 회차 상세로 가는 이동 대신 없는 페이지가 보인다
  if (!isDeleting && (isRecordNotFoundError(recordError) || isRecordNotFoundError(commentsError))) notFound();

  const handleDelete = ({ meetingId }: RecordResponse) =>
    deleteRecord(undefined, {
      onSuccess: () => {
        router.push(ROUTES.MEETING(clubId, meetingId));
        showToast({ message: RECORD_TEXT.DELETED });
      },
      onError: showRecordErrorToast,
    });

  const renderSectionState = () => {
    if (recordError === null) return <SectionSkeleton variant="card" />;
    return isUnauthorizedError(recordError) ? null : <SectionFailed onRetry={() => void refetchRecord()} />;
  };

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
              onConfirm={() => handleDelete(recordData)}
              onFocusReturn={() => focusFirst([deleteButtonRef.current])}
            />
          </>
        );
      }}
    </ClubFrame>
  );
}
