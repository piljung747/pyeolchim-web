import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFrame } from '@/components/common/section-frame/section-frame';

import { CLUB_HOME_TEXT } from '../constants';
import type { RecentRecordSectionProps } from '../types';
import { RecentRecordRow } from './recent-record-row';

export function RecentRecordSection({ clubId, isClubClosed, recentRecordList }: RecentRecordSectionProps) {
  return (
    <SectionFrame title={CLUB_HOME_TEXT.RECENT_RECORD_TITLE}>
      {recentRecordList.length === 0 ? (
        <SectionEmpty
          title={CLUB_HOME_TEXT.RECENT_RECORD_EMPTY}
          description={isClubClosed ? undefined : CLUB_HOME_TEXT.RECENT_RECORD_EMPTY_GUIDE}
        />
      ) : (
        <ul>
          {recentRecordList.map((recentRecord) => (
            <li key={recentRecord.recordId}>
              <RecentRecordRow clubId={clubId} recentRecord={recentRecord} />
            </li>
          ))}
        </ul>
      )}
    </SectionFrame>
  );
}
