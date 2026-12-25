'use client';

import { useRouter } from 'next/navigation';

import { useToast } from '@/components/common/toast/use-toast';
import { ROUTES } from '@/constants/routes';
import { useDeleteRecord, useIsRecordClubMemberRequired } from '@/hooks/queries/record/use-record-queries';
import type { RecordResponse } from '@/services/record';

import { RECORD_TEXT } from '../constants';
import type { RecordContentProps } from '../types';
import { ClubMemberRecordContent } from './club-member-record-content';
import { LeftClubRecordContent } from './left-club-record-content';
import { RecordClubMemberRequired } from './record-club-member-required';
import { useRecordErrorToast } from './use-record-error-toast';

export function RecordContent({ clubId, recordId }: RecordContentProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const showRecordErrorToast = useRecordErrorToast();
  const isClubMemberRequired = useIsRecordClubMemberRequired(clubId, recordId);
  const { mutate: deleteRecord, isDeleting } = useDeleteRecord(clubId, recordId);

  const handleDelete = ({ meetingId }: RecordResponse) =>
    deleteRecord(undefined, {
      onSuccess: () => {
        router.push(ROUTES.MEETING(clubId, meetingId));
        showToast({ message: RECORD_TEXT.DELETED });
      },
      onError: showRecordErrorToast,
    });

  if (!isClubMemberRequired) {
    return (
      <ClubMemberRecordContent clubId={clubId} recordId={recordId} isDeleting={isDeleting} onDelete={handleDelete} />
    );
  }
  // 지우는 중에 내보내지면 이미 지운 글을 물을 수 있어 나간 모임의 글을 받지 않는다
  if (isDeleting) return <RecordClubMemberRequired clubId={clubId} />;
  return <LeftClubRecordContent clubId={clubId} recordId={recordId} />;
}
