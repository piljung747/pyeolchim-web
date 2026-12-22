import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFrame } from '@/components/common/section-frame/section-frame';

import { CLUB_HOME_TEXT } from '../constants';

export function RecentRecordSection() {
  return (
    <SectionFrame title={CLUB_HOME_TEXT.RECENT_RECORD_TITLE}>
      <SectionEmpty
        title={CLUB_HOME_TEXT.RECENT_RECORD_EMPTY}
        description={CLUB_HOME_TEXT.RECENT_RECORD_EMPTY_GUIDE}
      />
    </SectionFrame>
  );
}
