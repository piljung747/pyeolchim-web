import { useId } from 'react';

import { JOIN_REQUEST_SECTION_TEXT } from '../constants';
import type { JoinRequestSectionProps } from '../types';
import { JoinRequestRow } from './join-request-row';

const styles = {
  root: 'flex flex-col gap-3 rounded-lg bg-bg-brand-faint px-6 py-5',
  head: 'flex flex-wrap items-center gap-x-2 gap-y-1',
  title: 'flex-auto text-body-17-bold text-text-primary',
  guide: 'text-label-13-regular text-text-tertiary',
  approveUnavailable: 'text-label-13-regular text-text-secondary',
  list: 'flex flex-col gap-3',
} as const;

export function JoinRequestSection({
  joinRequestList,
  approveAvailability,
  joinQuestion,
  processingJoinRequest,
  onApprove,
  onReject,
}: JoinRequestSectionProps) {
  const titleId = useId();
  const isApproveDisabled = approveAvailability !== 'AVAILABLE';

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <h3 id={titleId} className={styles.title}>
          {JOIN_REQUEST_SECTION_TEXT.TITLE(joinRequestList.length)}
        </h3>
        <p className={styles.guide}>{JOIN_REQUEST_SECTION_TEXT.AUTO_REJECT_GUIDE}</p>
      </div>
      {isApproveDisabled && (
        <p className={styles.approveUnavailable}>{JOIN_REQUEST_SECTION_TEXT.CLUB_MEMBER_COUNT_EXCEEDED}</p>
      )}
      <ul className={styles.list}>
        {joinRequestList.map((joinRequest) => (
          <JoinRequestRow
            key={joinRequest.joinRequestId}
            joinRequest={joinRequest}
            joinQuestion={joinQuestion}
            isApproveDisabled={isApproveDisabled}
            isActionDisabled={processingJoinRequest !== null}
            processingAction={
              processingJoinRequest?.joinRequestId === joinRequest.joinRequestId ? processingJoinRequest.action : null
            }
            onApprove={() => onApprove(joinRequest)}
            onReject={() => onReject(joinRequest)}
          />
        ))}
      </ul>
    </section>
  );
}
