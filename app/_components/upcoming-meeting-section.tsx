import { useId, useState } from 'react';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { ViewTypeGroup } from '@/components/common/view-type-group/view-type-group';

import { HOME_TEXT, UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST } from '../constants';
import type { UpcomingMeetingSectionProps, UpcomingMeetingViewType } from '../types';
import { UpcomingMeetingCalendar } from './upcoming-meeting-calendar';
import { UpcomingMeetingRow } from './upcoming-meeting-row';
import { readUpcomingMeetingViewType, saveUpcomingMeetingViewType } from './upcoming-meeting-view-type-storage';

const styles = {
  root: 'flex flex-col gap-4',
  head: 'flex h-9 items-center justify-between',
  title:
    'rounded-sm text-heading-24-bold text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
};

export function UpcomingMeetingSection({ meetingList, preparingMeetingList, titleRef }: UpcomingMeetingSectionProps) {
  const titleId = useId();
  // 이 구역은 조회가 온 뒤 브라우저에서만 처음 그려져 서버 HTML 과 어긋나지 않는다
  const [viewType, setViewType] = useState(readUpcomingMeetingViewType);

  const handleViewTypeChange = (nextViewType: UpcomingMeetingViewType) => {
    setViewType(nextViewType);
    saveUpcomingMeetingViewType(nextViewType);
  };

  const renderMeetingList = () => {
    if (viewType === 'calendar') {
      return <UpcomingMeetingCalendar meetingList={meetingList} preparingMeetingList={preparingMeetingList} />;
    }
    if (meetingList.length === 0) return <SectionEmpty title={HOME_TEXT.UPCOMING_MEETING_EMPTY} />;
    return (
      <ul>
        {meetingList.map((meeting) => (
          <li key={meeting.meetingId}>
            <UpcomingMeetingRow meeting={meeting} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <h2 ref={titleRef} id={titleId} tabIndex={-1} className={styles.title}>
          {HOME_TEXT.UPCOMING_MEETING_TITLE}
        </h2>
        <ViewTypeGroup
          value={viewType}
          onValueChange={handleViewTypeChange}
          options={UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST}
          aria-label={HOME_TEXT.UPCOMING_MEETING_VIEW_TYPE}
        />
      </div>
      {renderMeetingList()}
    </section>
  );
}
