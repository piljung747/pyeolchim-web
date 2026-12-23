import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFrame } from '@/components/common/section-frame/section-frame';

import { CLUB_HOME_TEXT } from '../constants';
import type { RecentRecordSectionProps } from '../types';

export function RecentRecordSection({ isClubClosed }: RecentRecordSectionProps) {
  return (
    <SectionFrame title={CLUB_HOME_TEXT.RECENT_RECORD_TITLE}>
      <SectionEmpty
        title={CLUB_HOME_TEXT.RECENT_RECORD_EMPTY}
        description={isClubClosed ? undefined : CLUB_HOME_TEXT.RECENT_RECORD_EMPTY_GUIDE}
      />
    </SectionFrame>
  );
}
