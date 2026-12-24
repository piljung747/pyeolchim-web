'use client';

import { useState } from 'react';

import { DtTrigger } from '@/components/common/dt-field/dt-field';
import { MonthCalendar } from '@/components/common/month-calendar/month-calendar';
import { TmSelect } from '@/components/common/tm-select/tm-select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toDtText, toMeetingDtmText } from '@/services/club';

import { MEETING_FORM_TEXT } from './constants';
import type { MeetingRsvpDeadlineFieldProps } from './types';

const styles = {
  popover: 'flex flex-col gap-3',
} as const;

const toRsvpDeadlineText = (dt: string | null, tm: string | null): string | null => {
  if (dt === null) return null;
  return tm === null ? toDtText(dt, { hasDayOfWeek: true }) : toMeetingDtmText(`${dt}T${tm}:00`);
};

// 날짜를 골라도 시간을 마저 고르도록 팝오버를 닫지 않는다
export function MeetingRsvpDeadlineField({
  id,
  dt,
  tm,
  today,
  disabled,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
  onChange,
  onClose,
}: MeetingRsvpDeadlineFieldProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) onClose();
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <DtTrigger
          id={id}
          placeholder={MEETING_FORM_TEXT.RSVP_DEADLINE_PLACEHOLDER}
          text={toRsvpDeadlineText(dt, tm)}
          disabled={disabled}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedby}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className={styles.popover}>
        <MonthCalendar value={dt} today={today} onValueChange={(rsvpDeadlineDt) => onChange({ rsvpDeadlineDt })} />
        <TmSelect
          value={tm}
          placeholder={MEETING_FORM_TEXT.RSVP_DEADLINE_TM_LABEL}
          aria-label={MEETING_FORM_TEXT.RSVP_DEADLINE_TM_LABEL}
          onValueChange={(rsvpDeadlineTm) => onChange({ rsvpDeadlineTm })}
        />
      </PopoverContent>
    </Popover>
  );
}
