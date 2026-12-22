import { useEffect, useState } from 'react';

import {
  CALENDAR_DOT_CLASS_NAME,
  MonthCalendar,
  type CalendarDot,
} from '@/components/common/month-calendar/month-calendar';
import { cn } from '@/lib/utils';
import {
  HOME_REFETCH_INTERVAL_MS,
  RSVP_STAT_TEXT,
  toDayOfWeekText,
  toDtText,
  type MyMeetingResponse,
} from '@/services/club';
import { getKstNow } from '@/shared/lib/kst-dtm';

import { HOME_TEXT } from '../constants';
import type { UpcomingMeetingCalendarProps } from '../types';
import { UpcomingMeetingCard } from './upcoming-meeting-card';

const styles = {
  root: 'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,469fr)_minmax(0,475fr)]',
  calendar: 'flex min-h-105.5 flex-col gap-2.5 rounded-lg border border-border-default p-3',
  legend: 'flex flex-wrap gap-x-4 gap-y-1',
  legendItem: 'flex items-center gap-1.5 text-caption-12-regular text-text-secondary',
  legendMark: 'shrink-0',
  legendToday: 'size-2.5 rounded-full inset-ring-[1.5px] inset-ring-border-focus',
  legendSelectedDt: 'size-2.5 rounded-full bg-accent-point',
  selectedDt: 'flex flex-col gap-3 rounded-lg bg-bg-subtle p-4',
  selectedDtHead: 'flex flex-col gap-3',
  selectedDtTitle: 'text-label-16-semibold text-text-primary',
  selectedDtEmpty: 'text-label-14-regular text-text-tertiary',
  cardList: 'flex flex-col gap-3',
};

const LEGEND_LIST = [
  { label: RSVP_STAT_TEXT.ATTENDING, markClassName: CALENDAR_DOT_CLASS_NAME.filled },
  { label: RSVP_STAT_TEXT.NO_RSVP, markClassName: CALENDAR_DOT_CLASS_NAME.outlined },
  { label: HOME_TEXT.CALENDAR_LEGEND_TODAY, markClassName: styles.legendToday },
  { label: HOME_TEXT.CALENDAR_LEGEND_SELECTED_DT, markClassName: styles.legendSelectedDt },
] as const;

const toDt = (dtm: string): string => dtm.slice(0, 10);

const getToday = (): string => toDt(getKstNow());

const toCalendarDot = (meetingList: MyMeetingResponse[]): CalendarDot | null => {
  const rsvpStatList = meetingList.map(({ myRsvp }) => myRsvp.rsvpStat);
  if (rsvpStatList.includes('NO_RSVP')) return 'outlined';
  return rsvpStatList.includes('ATTENDING') || rsvpStatList.includes('WAITING') ? 'filled' : null;
};

const toDayLabel = (dt: string, meetingList: MyMeetingResponse[]): string => {
  const dayText = HOME_TEXT.CALENDAR_DAY(toDtText(dt), toDayOfWeekText(dt));
  if (meetingList.length === 0) return dayText;
  const rsvpStatTextList = [...new Set(meetingList.map(({ myRsvp }) => RSVP_STAT_TEXT[myRsvp.rsvpStat]))];
  return [dayText, HOME_TEXT.CALENDAR_DAY_MEETING_COUNT(meetingList.length), ...rsvpStatTextList].join(', ');
};

export function UpcomingMeetingCalendar({ meetingList }: UpcomingMeetingCalendarProps) {
  const [today, setToday] = useState(getToday);
  // 목록은 시작이 가까운 순서라 오늘 회차가 있으면 첫 회차가 오늘 것이다
  const initialDt = meetingList.length > 0 ? toDt(meetingList[0].startDtm) : today;
  const [pickedDt, setPickedDt] = useState<string | null>(null);
  const selectedDt = pickedDt ?? initialDt;

  // 다시 받은 회차가 같으면 화면이 다시 그려지지 않으므로, 자정을 넘긴 오늘은 회차 조회와 같은 때에 따로 다시 읽는다
  useEffect(() => {
    const refreshToday = () => setToday(getToday());
    const timerId = window.setInterval(refreshToday, HOME_REFETCH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refreshToday);
    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', refreshToday);
    };
  }, []);

  const getMeetingList = (dt: string) => meetingList.filter(({ startDtm }) => toDt(startDtm) === dt);
  const selectedMeetingList = getMeetingList(selectedDt);

  return (
    <div className={styles.root}>
      <div className={styles.calendar}>
        <MonthCalendar
          variant="panel"
          isPastSelectable
          value={selectedDt}
          today={today}
          getCalendarDot={(dt) => toCalendarDot(getMeetingList(dt))}
          getDayLabel={(dt) => toDayLabel(dt, getMeetingList(dt))}
          onValueChange={setPickedDt}
        />
        <ul className={styles.legend}>
          {LEGEND_LIST.map(({ label, markClassName }) => (
            <li key={label} className={styles.legendItem}>
              <span aria-hidden="true" className={cn(styles.legendMark, markClassName)} />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.selectedDt}>
        <div aria-live="polite" className={styles.selectedDtHead}>
          <h3 className={styles.selectedDtTitle}>
            {HOME_TEXT.SELECTED_DT_TITLE(toDtText(selectedDt), selectedMeetingList.length)}
          </h3>
          {selectedMeetingList.length === 0 && <p className={styles.selectedDtEmpty}>{HOME_TEXT.SELECTED_DT_EMPTY}</p>}
        </div>
        {selectedMeetingList.length > 0 && (
          <ul className={styles.cardList}>
            {selectedMeetingList.map((meeting) => (
              <li key={meeting.meetingId}>
                <UpcomingMeetingCard meeting={meeting} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
