'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { ROUTES } from '@/constants/routes';
import { useIsRecordClubMemberRequired, useRecord, useUpdateRecord } from '@/hooks/queries/record/use-record-queries';
import { useInitialDataReady } from '@/hooks/use-initial-data-ready';
import { isUnauthorizedError } from '@/services/auth';
import { isRecordNotFoundError } from '@/services/record';

import { NotFoundView } from '../../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader } from '../../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../../constants';
import type { RecordUpdateContentProps } from '../types';
import { RecordUpdateForm } from './record-update-form';

const styles = {
  sectionState: 'max-md:px-5 max-md:pt-6',
} as const;

export function RecordUpdateContent({ clubId, recordId }: RecordUpdateContentProps) {
  const router = useRouter();
  const isClubMemberRequired = useIsRecordClubMemberRequired(clubId, recordId);
  const recordQuery = useRecord(clubId, recordId);
  const { data: record, error: recordError, refetch } = recordQuery;
  const isRecordReady = useInitialDataReady([recordQuery]);
  const updateMutation = useUpdateRecord(clubId, recordId);
  // 고치는 사이에 다시 받은 기록이 읽기 전용이 돼도 고치던 글이 사라지지 않게, 한 번 연 폼은 저장이 거부될 때까지 둔다
  const [isFormOpen, setIsFormOpen] = useState(false);

  const isUpdatable = isRecordReady && record !== undefined && record.myself && record.writable;
  if (!isFormOpen && isUpdatable) setIsFormOpen(true);
  const isUpdateUnavailable = isRecordReady && record !== undefined && !isFormOpen && !isUpdatable;

  useEffect(() => {
    if (isUpdateUnavailable) router.replace(ROUTES.RECORD(clubId, recordId));
  }, [isUpdateUnavailable, clubId, recordId, router]);

  if (isClubMemberRequired) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  if (isRecordNotFoundError(recordError)) notFound();

  const refetchRecord = async () => (await refetch()).data;

  // 다시 받지 못했으면 폼을 두어 고치던 글을 지킨다. refetch 는 실패해도 앞서 받은 data 를 돌려준다
  const handleClubClosed = async () => {
    const { data: latestRecord, isSuccess } = await refetch();
    if (isSuccess && !latestRecord.writable) setIsFormOpen(false);
  };

  return (
    <ClubFrame clubId={clubId} isClubHeaderHidden>
      {(club) => {
        if (!isFormOpen || record === undefined) {
          const isFailed = record === undefined && recordError !== null && !isUnauthorizedError(recordError);
          return (
            <>
              <ClubFrameMobileHeader clubId={clubId} />
              <div className={styles.sectionState}>
                {isFailed ? (
                  <SectionFailed onRetry={() => void refetch()} />
                ) : (
                  <SectionSkeleton variant="card" />
                )}
              </div>
            </>
          );
        }
        return (
          <RecordUpdateForm
            clubId={clubId}
            clubName={club.clubName}
            record={record}
            updateMutation={updateMutation}
            refetchRecord={refetchRecord}
            onClubClosed={() => void handleClubClosed()}
          />
        );
      }}
    </ClubFrame>
  );
}
