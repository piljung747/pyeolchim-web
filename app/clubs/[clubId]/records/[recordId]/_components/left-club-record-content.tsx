import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { useLeftClubRecord } from '@/hooks/queries/record/use-record-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_MEMBER_ROLE_TEXT } from '@/services/club';
import { isRecordNotFoundError } from '@/services/record';

import type { LeftClubRecordContentProps } from '../types';
import { LeftClubRecordFrame, LeftClubRecordSectionState, LeftClubRecordSkeleton } from './left-club-record-frame';
import { LeftClubRecordView } from './left-club-record-view';
import { RecordClubMemberRequired } from './record-club-member-required';

export function LeftClubRecordContent({ clubId, recordId }: LeftClubRecordContentProps) {
  const { data: leftClubRecord, error, refetch } = useLeftClubRecord(recordId);
  const { data: session } = useSession({ enabled: false });

  // 이 조회는 모임을 받지 않아서, 주소의 모임과 다른 모임에 쓴 글도 온다
  const isOtherClubRecord = leftClubRecord !== undefined && leftClubRecord.clubId !== clubId;
  if (isRecordNotFoundError(error) || isOtherClubRecord) return <RecordClubMemberRequired clubId={clubId} />;

  if (leftClubRecord === undefined) {
    if (error === null) return <LeftClubRecordSkeleton />;
    return (
      <LeftClubRecordSectionState>
        {!isUnauthorizedError(error) && <SectionFailed onRetry={() => void refetch()} />}
      </LeftClubRecordSectionState>
    );
  }

  return (
    <LeftClubRecordFrame>
      <LeftClubRecordView
        leftClubRecord={leftClubRecord}
        accountId={session === undefined ? undefined : Number(session.userId)}
        nickname={session?.nickname ?? CLUB_MEMBER_ROLE_TEXT.MEMBER}
      />
    </LeftClubRecordFrame>
  );
}
