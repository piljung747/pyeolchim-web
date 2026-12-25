import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';

import { MY_RECORDS_ID, MY_RECORDS_TEXT } from '../constants';
import type { MyRecordsViewProps } from '../types';
import { CountBox } from './count-box';
import { MyRecordRow } from './my-record-row';
import { MyRecordsEmpty } from './my-records-empty';
import { MyRecordsFrame } from './my-records-frame';

const ALL_CLUBS_VALUE = 'all';

const styles = {
  summary: 'flex flex-col gap-5 md:gap-6',
  countBoxList: 'grid grid-cols-3 gap-2 md:gap-6',
  clubFilterLabel: 'sr-only',
  list: 'mt-2 outline-none md:mt-6',
  more: 'mt-5 w-full',
} as const;

export function MyRecordsView({
  myRecordSummary,
  isMyRecordSummaryFailed,
  selectedClubId,
  myRecordList,
  isMyRecordListFailed,
  hasNextPage,
  isMorePending,
  onMyRecordSummaryRetry,
  onMyRecordListRetry,
  onClubChange,
  onMoreClick,
}: MyRecordsViewProps) {
  const isMyRecordSummaryPending = myRecordSummary === null && !isMyRecordSummaryFailed;
  const isMyRecordListPending = myRecordList === null && !isMyRecordListFailed;

  if (isMyRecordSummaryPending && isMyRecordListPending) {
    return (
      <MyRecordsFrame selectedTab="records">
        <SectionSkeleton variant="list" />
      </MyRecordsFrame>
    );
  }

  if (isMyRecordSummaryFailed && isMyRecordListFailed) {
    const handleRetry = () => {
      onMyRecordSummaryRetry();
      onMyRecordListRetry();
    };
    return (
      <MyRecordsFrame selectedTab="records">
        <SectionFailed onRetry={handleRetry} />
      </MyRecordsFrame>
    );
  }

  const renderSummary = () => {
    if (myRecordSummary === null) {
      return isMyRecordSummaryFailed ? (
        <SectionFailed onRetry={onMyRecordSummaryRetry} />
      ) : (
        <SectionSkeleton variant="list" count={1} />
      );
    }
    const { attendedMeetingCount, readBookCount, myRecordCount, clubList } = myRecordSummary;
    return (
      <div className={styles.summary}>
        <dl className={styles.countBoxList}>
          <CountBox variant="myRecords" label={MY_RECORDS_TEXT.ATTENDED_MEETING_COUNT} count={attendedMeetingCount} />
          <CountBox variant="myRecords" label={MY_RECORDS_TEXT.READ_BOOK_COUNT} count={readBookCount} />
          <CountBox variant="myRecords" label={MY_RECORDS_TEXT.MY_RECORD_COUNT} count={myRecordCount} />
        </dl>
        {myRecordCount > 0 && (
          <div>
            <span id={MY_RECORDS_ID.CLUB_FILTER_LABEL} className={styles.clubFilterLabel}>
              {MY_RECORDS_TEXT.CLUB_FILTER_LABEL}
            </span>
            <ChipGroup
              value={selectedClubId === null ? ALL_CLUBS_VALUE : String(selectedClubId)}
              options={[
                { value: ALL_CLUBS_VALUE, label: MY_RECORDS_TEXT.ALL_CLUBS },
                ...clubList.map(({ clubId, clubName }) => ({ value: String(clubId), label: clubName })),
              ]}
              onValueChange={(value) => onClubChange(value === ALL_CLUBS_VALUE ? null : Number(value))}
              aria-labelledby={MY_RECORDS_ID.CLUB_FILTER_LABEL}
            />
          </div>
        )}
      </div>
    );
  };

  const renderMyRecordList = () => {
    if (myRecordList !== null && myRecordList.length > 0) {
      return (
        <>
          <ul>
            {myRecordList.map((myRecord) => (
              <li key={MY_RECORDS_ID.ROW(myRecord)}>
                <MyRecordRow myRecord={myRecord} />
              </li>
            ))}
          </ul>
          {hasNextPage && (
            <Button
              type="button"
              variant="secondary"
              className={styles.more}
              isPending={isMorePending}
              onClick={onMoreClick}
            >
              {MY_RECORDS_TEXT.MORE}
            </Button>
          )}
        </>
      );
    }
    if (myRecordSummary?.myRecordCount === 0 || myRecordList !== null) return <MyRecordsEmpty />;
    if (isMyRecordListFailed) return <SectionFailed onRetry={onMyRecordListRetry} />;
    return <SectionSkeleton variant="list" />;
  };

  return (
    <MyRecordsFrame selectedTab="records">
      {renderSummary()}
      <div id={MY_RECORDS_ID.LIST} tabIndex={-1} className={styles.list}>
        {renderMyRecordList()}
      </div>
    </MyRecordsFrame>
  );
}
