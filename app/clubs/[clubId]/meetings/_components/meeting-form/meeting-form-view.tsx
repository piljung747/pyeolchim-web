import type { FormEvent } from 'react';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { DtField } from '@/components/common/dt-field/dt-field';
import { TmSelect } from '@/components/common/tm-select/tm-select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { NOTICE_MAX_LENGTH, ONLINE_URI_MAX_LENGTH, PLACE_MAX_LENGTH } from '@/services/club';

import { BookField } from './book-field';
import { MEETING_FORM_TEXT, MEETING_METHOD_OPTION_LIST } from './constants';
import { MeetingRsvpDeadlineField } from './meeting-rsvp-deadline-field';
import type { MeetingFormViewProps } from './types';

const ID = {
  BOOK_LEGEND: 'meeting-form-book-legend',
  BOOK_MESSAGE: 'meeting-form-book-message',
  DT: 'meeting-form-dt',
  START_TM: 'meeting-form-start-tm',
  END_TM: 'meeting-form-end-tm',
  DTM_MESSAGE: 'meeting-form-dtm-message',
  SAME_TM_MEETING: 'meeting-form-same-tm-meeting',
  MEETING_METHOD_LEGEND: 'meeting-form-meeting-method-legend',
  LOCATION_MESSAGE: 'meeting-form-location-message',
  MAX_ATTENDEE_COUNT: 'meeting-form-max-attendee-count',
  MAX_ATTENDEE_COUNT_UNLIMITED: 'meeting-form-max-attendee-count-unlimited',
  MAX_ATTENDEE_COUNT_MESSAGE: 'meeting-form-max-attendee-count-message',
  RSVP_DEADLINE: 'meeting-form-rsvp-deadline',
  RSVP_DEADLINE_MESSAGE: 'meeting-form-rsvp-deadline-message',
  PRESENTER_LEGEND: 'meeting-form-presenter-legend',
  PRESENTER_HELP: 'meeting-form-presenter-help',
  NOTICE: 'meeting-form-notice',
  NOTICE_LENGTH: 'meeting-form-notice-length',
  SUBMIT_REASON: 'meeting-form-submit-reason',
} as const;

const styles = {
  form: 'mx-auto flex w-full flex-col gap-8 pt-6 md:max-w-230 md:pt-10',
  title: 'text-heading-24-bold text-text-primary md:text-heading-32-bold',
  group: 'flex flex-col gap-3',
  groupTitle: 'text-label-16-semibold text-text-primary',
  bookMessage: 'mt-0 break-keep wrap-anywhere',
  rowBlock: 'flex flex-col',
  disabledChipGroup: 'opacity-45',
  row: 'grid grid-cols-1 gap-4 md:grid-cols-2',
  dtmRow: 'grid grid-cols-1 gap-4 md:grid-cols-3',
  rowMessage: 'mt-0.5',
  sameTmMeeting: 'mt-0.5 text-label-13-regular text-text-tertiary',
  inputBlock: 'flex flex-col gap-2',
  // 셀렉트와 도움말 사이는 Figma 대로 8 이다. FieldDescription 의 기본 당김(-mt-1.5)을 지운다
  selectHelp: 'mt-0',
  unlimited: 'flex items-center gap-2',
  unlimitedCheckbox: 'disabled:opacity-45',
  unlimitedLabel: 'text-label-15-medium',
  notice: 'relative',
  noticeInput: 'block pb-9',
  noticeLength: 'pointer-events-none absolute right-4 bottom-3.5 text-label-13-regular text-text-tertiary',
  actions: 'flex flex-col gap-2 border-t border-border-default pt-6',
  openRsvpActions: 'flex flex-col gap-8 border-t border-border-default pt-6',
  actionRow: 'flex gap-2 md:justify-end',
  action: 'flex-1 md:flex-none',
  submitReason: 'text-center text-label-13-regular text-text-tertiary md:text-right',
  openRsvpSubmitReason: 'text-center text-special-13-regular-16 text-text-tertiary md:text-right',
} as const;

const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

export function MeetingFormView({
  title,
  variant,
  form,
  clubType,
  maxMemberCount,
  presenterCandidateList,
  today,
  fieldErrors,
  sameTmMeetingNo,
  voteQuestion,
  isInputDisabled,
  isSubmittable,
  isSubmitting,
  submitReason,
  cancelHref,
  footer,
  onFormChange,
  onFieldTouch,
  onBookSearchClick,
  onSubmit,
}: MeetingFormViewProps) {
  const isOpenRsvp = variant === 'openRsvp';
  const isOffline = form.meetingMethod === 'OFFLINE';
  const locationErrorMessage = isOffline ? fieldErrors.place : fieldErrors.onlineUri;
  const startDtmErrorMessage = fieldErrors.startDtm;
  const dtmErrorMessage = startDtmErrorMessage ?? fieldErrors.endDtm;
  // 날짜·시작이 지난 시각이면 둘 다, 하나가 비었으면 빈 칸만 오류 테두리로 그린다
  const isDtInvalid = startDtmErrorMessage !== undefined && (form.dt === null || form.startTm !== null);
  const isStartTmInvalid = startDtmErrorMessage !== undefined && (form.startTm === null || form.dt !== null);
  const dtmDescribedBy = describedBy(
    dtmErrorMessage !== undefined && ID.DTM_MESSAGE,
    sameTmMeetingNo !== null && ID.SAME_TM_MEETING
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const rsvpDeadlineField = (
    <Field>
      <FieldLabel htmlFor={ID.RSVP_DEADLINE}>{MEETING_FORM_TEXT.RSVP_DEADLINE_LABEL}</FieldLabel>
      <MeetingRsvpDeadlineField
        id={ID.RSVP_DEADLINE}
        dt={form.rsvpDeadlineDt}
        tm={form.rsvpDeadlineTm}
        today={today}
        disabled={isInputDisabled}
        aria-invalid={fieldErrors.rsvpDeadlineDtm !== undefined}
        aria-describedby={ID.RSVP_DEADLINE_MESSAGE}
        onChange={onFormChange}
        onClose={() => onFieldTouch('rsvpDeadlineDtm')}
      />
      {fieldErrors.rsvpDeadlineDtm !== undefined ? (
        <FieldError id={ID.RSVP_DEADLINE_MESSAGE}>{fieldErrors.rsvpDeadlineDtm}</FieldError>
      ) : (
        <FieldDescription id={ID.RSVP_DEADLINE_MESSAGE} className={styles.selectHelp}>
          {MEETING_FORM_TEXT.RSVP_DEADLINE_HELP}
        </FieldDescription>
      )}
    </Field>
  );

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      <h2 className={styles.title}>{title}</h2>

      <div className={styles.group}>
        <span id={ID.BOOK_LEGEND} className={styles.groupTitle}>
          {MEETING_FORM_TEXT.BOOK_LEGEND}
        </span>
        <BookField
          book={form.book}
          isInvalid={fieldErrors.bookTitle !== undefined}
          disabled={isInputDisabled}
          onSearchClick={onBookSearchClick}
          aria-labelledby={ID.BOOK_LEGEND}
          aria-describedby={describedBy(
            (fieldErrors.bookTitle !== undefined || voteQuestion !== null) && ID.BOOK_MESSAGE
          )}
        />
        {fieldErrors.bookTitle !== undefined ? (
          <FieldError id={ID.BOOK_MESSAGE} className={styles.bookMessage}>
            {fieldErrors.bookTitle}
          </FieldError>
        ) : (
          voteQuestion !== null && (
            <FieldDescription id={ID.BOOK_MESSAGE} className={styles.bookMessage}>
              {MEETING_FORM_TEXT.TOP_CANDIDATE_BOOK(voteQuestion)}
            </FieldDescription>
          )
        )}
      </div>

      <div className={styles.rowBlock}>
        <div className={styles.dtmRow}>
          <Field>
            <FieldLabel htmlFor={ID.DT}>{MEETING_FORM_TEXT.DT_LABEL}</FieldLabel>
            <DtField
              id={ID.DT}
              value={form.dt}
              today={today}
              placeholder={MEETING_FORM_TEXT.DT_PLACEHOLDER}
              disabled={isInputDisabled}
              aria-invalid={isDtInvalid}
              aria-describedby={dtmDescribedBy}
              onValueChange={(dt) => onFormChange({ dt })}
              onClose={() => {
                if (form.startTm !== null) onFieldTouch('startDtm');
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={ID.START_TM}>{MEETING_FORM_TEXT.START_TM_LABEL}</FieldLabel>
            <TmSelect
              id={ID.START_TM}
              value={form.startTm}
              placeholder={MEETING_FORM_TEXT.START_TM_PLACEHOLDER}
              disabled={isInputDisabled}
              aria-invalid={isStartTmInvalid}
              aria-describedby={dtmDescribedBy}
              onValueChange={(startTm) => onFormChange({ startTm })}
              onOpenChange={(open) => {
                if (!open && form.dt !== null) onFieldTouch('startDtm');
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={ID.END_TM}>{MEETING_FORM_TEXT.END_TM_LABEL}</FieldLabel>
            <TmSelect
              id={ID.END_TM}
              value={form.endTm}
              placeholder={MEETING_FORM_TEXT.END_TM_PLACEHOLDER}
              disabled={isInputDisabled}
              aria-invalid={fieldErrors.endDtm !== undefined}
              aria-describedby={dtmDescribedBy}
              onValueChange={(endTm) => onFormChange({ endTm })}
              onOpenChange={(open) => {
                if (!open) onFieldTouch('endDtm');
              }}
            />
          </Field>
        </div>
        {dtmErrorMessage !== undefined && (
          <FieldError id={ID.DTM_MESSAGE} className={styles.rowMessage}>
            {dtmErrorMessage}
          </FieldError>
        )}
        {sameTmMeetingNo !== null && (
          <p id={ID.SAME_TM_MEETING} className={styles.sameTmMeeting}>
            {MEETING_FORM_TEXT.SAME_TM_MEETING(sameTmMeetingNo)}
          </p>
        )}
      </div>

      <div className={styles.group}>
        <span id={ID.MEETING_METHOD_LEGEND} className={styles.groupTitle}>
          {MEETING_FORM_TEXT.MEETING_METHOD_LEGEND}
        </span>
        <ChipGroup
          value={form.meetingMethod}
          onValueChange={(meetingMethod) => onFormChange({ meetingMethod })}
          options={MEETING_METHOD_OPTION_LIST}
          disabled={isInputDisabled}
          aria-labelledby={ID.MEETING_METHOD_LEGEND}
          className={cn(isInputDisabled && styles.disabledChipGroup)}
        />
        <div className={styles.inputBlock}>
          {isOffline ? (
            <Input
              key="place"
              aria-label={MEETING_FORM_TEXT.PLACE_LABEL}
              placeholder={MEETING_FORM_TEXT.PLACE_PLACEHOLDER}
              value={form.place}
              maxLength={PLACE_MAX_LENGTH}
              disabled={isInputDisabled}
              aria-invalid={locationErrorMessage !== undefined}
              aria-describedby={describedBy(locationErrorMessage !== undefined && ID.LOCATION_MESSAGE)}
              onChange={(event) => onFormChange({ place: event.target.value })}
              onBlur={() => onFieldTouch('place')}
            />
          ) : (
            <Input
              key="onlineUri"
              type="url"
              inputMode="url"
              aria-label={MEETING_FORM_TEXT.ONLINE_URI_LABEL}
              placeholder={MEETING_FORM_TEXT.ONLINE_URI_PLACEHOLDER}
              value={form.onlineUri}
              maxLength={ONLINE_URI_MAX_LENGTH}
              disabled={isInputDisabled}
              aria-invalid={locationErrorMessage !== undefined}
              aria-describedby={describedBy(locationErrorMessage !== undefined && ID.LOCATION_MESSAGE)}
              onChange={(event) => onFormChange({ onlineUri: event.target.value })}
              onBlur={() => onFieldTouch('onlineUri')}
            />
          )}
          {locationErrorMessage !== undefined && (
            <FieldError id={ID.LOCATION_MESSAGE}>{locationErrorMessage}</FieldError>
          )}
        </div>
      </div>

      <div className={styles.row}>
        {clubType === 'REGULAR' && (
          <Field>
            <FieldLabel htmlFor={ID.MAX_ATTENDEE_COUNT}>{MEETING_FORM_TEXT.MAX_ATTENDEE_COUNT_LABEL}</FieldLabel>
            <Input
              id={ID.MAX_ATTENDEE_COUNT}
              inputMode="numeric"
              unit={MEETING_FORM_TEXT.MAX_ATTENDEE_COUNT_UNIT}
              placeholder={
                form.isMaxAttendeeCountUnlimited
                  ? undefined
                  : MEETING_FORM_TEXT.MAX_ATTENDEE_COUNT_PLACEHOLDER(maxMemberCount)
              }
              value={form.maxAttendeeCount}
              disabled={isInputDisabled || form.isMaxAttendeeCountUnlimited}
              aria-invalid={fieldErrors.maxAttendeeCount !== undefined}
              aria-describedby={describedBy(
                fieldErrors.maxAttendeeCount !== undefined && ID.MAX_ATTENDEE_COUNT_MESSAGE
              )}
              onChange={(event) => onFormChange({ maxAttendeeCount: event.target.value })}
              onBlur={() => onFieldTouch('maxAttendeeCount')}
            />
            <div className={styles.unlimited}>
              <Checkbox
                id={ID.MAX_ATTENDEE_COUNT_UNLIMITED}
                className={styles.unlimitedCheckbox}
                checked={form.isMaxAttendeeCountUnlimited}
                disabled={isInputDisabled}
                onCheckedChange={(checked) =>
                  onFormChange({ isMaxAttendeeCountUnlimited: checked === true, maxAttendeeCount: '' })
                }
              />
              <Label htmlFor={ID.MAX_ATTENDEE_COUNT_UNLIMITED} className={styles.unlimitedLabel}>
                {MEETING_FORM_TEXT.MAX_ATTENDEE_COUNT_UNLIMITED}
              </Label>
            </div>
            {fieldErrors.maxAttendeeCount !== undefined && (
              <FieldError id={ID.MAX_ATTENDEE_COUNT_MESSAGE}>{fieldErrors.maxAttendeeCount}</FieldError>
            )}
          </Field>
        )}
        {rsvpDeadlineField}
      </div>

      <div className={styles.group}>
        <span id={ID.PRESENTER_LEGEND} className={styles.groupTitle}>
          {MEETING_FORM_TEXT.PRESENTER_LEGEND}
        </span>
        <div className={styles.inputBlock}>
          <Select
            value={form.presenterAccountId === null ? '' : String(form.presenterAccountId)}
            onValueChange={(value) => onFormChange({ presenterAccountId: Number(value) })}
            disabled={isInputDisabled}
          >
            <SelectTrigger aria-labelledby={ID.PRESENTER_LEGEND} aria-describedby={ID.PRESENTER_HELP}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {presenterCandidateList.map((candidate) => (
                <SelectItem key={candidate.accountId} value={String(candidate.accountId)}>
                  {candidate.myself ? MEETING_FORM_TEXT.PRESENTER_MYSELF(candidate.nickname) : candidate.nickname}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription id={ID.PRESENTER_HELP} className={styles.selectHelp}>
            {MEETING_FORM_TEXT.PRESENTER_HELP}
          </FieldDescription>
        </div>
      </div>

      <div className={styles.group}>
        <label htmlFor={ID.NOTICE} className={styles.groupTitle}>
          {MEETING_FORM_TEXT.NOTICE_LABEL}
        </label>
        <div className={styles.notice}>
          <Textarea
            id={ID.NOTICE}
            value={form.notice}
            maxLength={NOTICE_MAX_LENGTH}
            disabled={isInputDisabled}
            aria-describedby={ID.NOTICE_LENGTH}
            className={styles.noticeInput}
            onChange={(event) => onFormChange({ notice: event.target.value })}
          />
          <span id={ID.NOTICE_LENGTH} className={styles.noticeLength}>
            {MEETING_FORM_TEXT.NOTICE_LENGTH(form.notice.length)}
          </span>
        </div>
      </div>

      <div className={isOpenRsvp ? styles.openRsvpActions : styles.actions}>
        <div className={styles.actionRow}>
          {/* Link 가 아니라 문서 이동(a href)이라야 저장하지 않은 입력이 있을 때 브라우저 이탈 경고(beforeunload)가 뜬다 */}
          <Button asChild variant="secondary" size="lg" className={styles.action}>
            <a href={cancelHref}>{MEETING_FORM_TEXT.CANCEL}</a>
          </Button>
          <Button
            type="submit"
            size="lg"
            className={styles.action}
            disabled={!isSubmittable}
            isPending={isSubmitting}
            aria-describedby={describedBy(submitReason !== null && ID.SUBMIT_REASON)}
          >
            {MEETING_FORM_TEXT.SUBMIT[variant]}
          </Button>
        </div>
        {submitReason !== null && (
          <p id={ID.SUBMIT_REASON} className={isOpenRsvp ? styles.openRsvpSubmitReason : styles.submitReason}>
            {submitReason}
          </p>
        )}
      </div>

      {footer}
    </form>
  );
}
