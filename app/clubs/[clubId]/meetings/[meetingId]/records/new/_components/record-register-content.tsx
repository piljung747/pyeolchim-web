'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { ROUTES } from '@/constants/routes';
import { useMeeting } from '@/hooks/queries/club/use-meeting-queries';
import { useRecords, useRegisterRecord } from '@/hooks/queries/record/use-record-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { useInitialDataReady } from '@/hooks/use-initial-data-ready';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_CLOSED_MESSAGE, isClubMemberRequiredError, isMeetingNotFoundError } from '@/services/club';
import {
  isRecordType,
  MEETING_NOT_RECORDABLE_MESSAGE,
  type RecordItemResponse,
  type RecordRegisterAvailability,
  type RecordType,
} from '@/services/record';

import { NotFoundView } from '../../../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader } from '../../../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../../../constants';
import { clearRecordDraft, readRecordDraft } from '../../../../../records/_components/record-form/record-draft-storage';
import { RECORD_REGISTER_TEXT } from '../constants';
import type { RecordRegisterContentProps } from '../types';
import { RecordRegisterForm } from './record-register-form';

const RECORD_TYPE_LIST: readonly RecordType[] = ['PRESENTATION', 'REFLECTION'];

const REGISTER_UNAVAILABLE_TITLE: Readonly<Partial<Record<RecordRegisterAvailability, string>>> = {
  CLUB_CLOSED: CLUB_CLOSED_MESSAGE,
  MEETING_NOT_RECORDABLE: MEETING_NOT_RECORDABLE_MESSAGE,
};

const styles = {
  sectionState: 'max-md:px-5 max-md:pt-6',
} as const;

const findMyRecord = (
  recordList: readonly RecordItemResponse[],
  recordType: RecordType | null
): RecordItemResponse | undefined => {
  const myRecordList = recordList
    .filter(({ myself }) => myself)
    .sort((a, b) => (a.recordDtm < b.recordDtm ? 1 : -1));
  return myRecordList.find((record) => record.recordType === recordType) ?? myRecordList[0];
};

export function RecordRegisterContent({ clubId, meetingId, recordTypeParam }: RecordRegisterContentProps) {
  const router = useRouter();
  const { data: session, refetch: refetchSession } = useSession();
  const { data: meeting, error: meetingError, refetch: refetchMeeting } = useMeeting(clubId, meetingId);
  const records = useRecords(clubId, meetingId);
  const { data: recordsData, error: recordsError, refetch: refetchRecords } = records;
  const isRecordsReady = useInitialDataReady([records]);
  const registerMutation = useRegisterRecord(clubId, meetingId);
  // 쓰는 사이에 다시 받은 목록이 달라져도 쓰던 글이 사라지지 않게, 폼을 연 때의 종류로 화면을 지킨다
  const [formRecordTypeList, setFormRecordTypeList] = useState<readonly RecordType[] | null>(null);

  const sessionAccountId = session === undefined ? null : Number(session.userId);
  const [accountId, setAccountId] = useState(sessionAccountId);
  if (accountId === null && sessionAccountId !== null) setAccountId(sessionAccountId);
  const isAccountChanged = accountId !== null && sessionAccountId !== null && sessionAccountId !== accountId;
  const latestRecords = isRecordsReady ? recordsData : undefined;
  if (formRecordTypeList === null && latestRecords?.recordRegisterAvailability === 'AVAILABLE') {
    setFormRecordTypeList(latestRecords.availableRecordTypeList);
  }

  const queryRecordType = isRecordType(recordTypeParam) ? recordTypeParam : null;
  const isRegisterUnavailable =
    formRecordTypeList === null &&
    latestRecords !== undefined &&
    latestRecords.recordRegisterAvailability !== 'AVAILABLE';
  const myRecordId = isRegisterUnavailable
    ? (findMyRecord(latestRecords.recordList, queryRecordType)?.recordId ?? null)
    : null;

  const [initialRecordTypeList, setInitialRecordTypeList] = useState<readonly RecordType[] | null>(null);
  if (initialRecordTypeList === null && latestRecords !== undefined) {
    setInitialRecordTypeList(latestRecords.availableRecordTypeList);
  }

  // 화면을 연 때의 목록으로만 지운다. 쓰는 사이에 권한이 사라졌을 때는 임시 저장을 남겨야 한다.
  // 다른 탭에서 계정이 바뀌었으면 목록은 새 계정의 것인데 세션 캐시는 앞 계정일 수 있어, 세션을 다시 받아 같은 계정일 때만 지운다
  useEffect(() => {
    if (accountId === null || initialRecordTypeList === null) return;
    const staleDraftParamsList = RECORD_TYPE_LIST.filter((recordType) => !initialRecordTypeList.includes(recordType))
      .map((recordType) => ({ accountId, meetingId, recordType }))
      .filter((params) => readRecordDraft(params) !== null);
    if (staleDraftParamsList.length === 0) return;
    void refetchSession().then(({ data, isSuccess }) => {
      if (isSuccess && Number(data.userId) === accountId) staleDraftParamsList.forEach(clearRecordDraft);
    });
  }, [accountId, initialRecordTypeList, meetingId, refetchSession]);

  // 다른 탭에서 계정이 바뀌면 받아 둔 목록도 앞 계정의 것이므로 문서를 다시 연다
  useEffect(() => {
    if (isAccountChanged) window.location.reload();
  }, [isAccountChanged]);

  useEffect(() => {
    if (myRecordId !== null) router.replace(ROUTES.RECORD(clubId, myRecordId));
  }, [myRecordId, clubId, router]);

  if (isClubMemberRequiredError(recordsError) || isClubMemberRequiredError(meetingError)) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  if (isMeetingNotFoundError(recordsError) || isMeetingNotFoundError(meetingError)) notFound();
  if (isRegisterUnavailable && myRecordId === null) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView
          title={
            REGISTER_UNAVAILABLE_TITLE[latestRecords.recordRegisterAvailability] ??
            RECORD_REGISTER_TEXT.RECORD_PERMISSION_REQUIRED
          }
          action={{ label: RECORD_REGISTER_TEXT.MEETING_VIEW, href: ROUTES.MEETING(clubId, meetingId) }}
        />
      </>
    );
  }

  const refetchMyRecordId = async (recordType: RecordType): Promise<number | null> => {
    const { data } = await refetchRecords();
    return data?.recordList.find((record) => record.myself && record.recordType === recordType)?.recordId ?? null;
  };

  // 다시 받지 못했으면 폼을 두어 쓰던 글을 지킨다. refetch 는 실패해도 앞서 받은 data 를 돌려준다
  const handleClubClosed = async () => {
    const { data, isSuccess } = await refetchRecords();
    if (isSuccess && data.recordRegisterAvailability !== 'AVAILABLE') setFormRecordTypeList(null);
  };

  const meetingFailedError = meeting === undefined ? meetingError : null;
  const recordsFailedError = recordsData === undefined ? recordsError : null;
  const failedError = meetingFailedError ?? recordsFailedError;

  const handleRetry = () => {
    if (meetingFailedError !== null) void refetchMeeting();
    if (recordsFailedError !== null) void refetchRecords();
  };

  return (
    <ClubFrame clubId={clubId} isClubHeaderHidden>
      {(club) => {
        if (formRecordTypeList === null || meeting === undefined || accountId === null || isAccountChanged) {
          return (
            <>
              <ClubFrameMobileHeader clubId={clubId} />
              <div className={styles.sectionState}>
                {failedError !== null && !isUnauthorizedError(failedError) ? (
                  <SectionFailed onRetry={handleRetry} />
                ) : (
                  <SectionSkeleton variant="card" />
                )}
              </div>
            </>
          );
        }
        return (
          <RecordRegisterForm
            clubId={clubId}
            meetingId={meetingId}
            accountId={accountId}
            clubName={club.clubName}
            meetingNo={meeting.meetingNo}
            bookTitle={meeting.bookTitle ?? ''}
            recordTypeList={formRecordTypeList}
            initialRecordType={
              queryRecordType !== null && formRecordTypeList.includes(queryRecordType)
                ? queryRecordType
                : formRecordTypeList[0]
            }
            registerMutation={registerMutation}
            refetchMyRecordId={refetchMyRecordId}
            onClubClosed={() => void handleClubClosed()}
          />
        );
      }}
    </ClubFrame>
  );
}
