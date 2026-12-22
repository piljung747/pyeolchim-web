import type { FormEvent, ReactNode } from 'react';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { ChoiceCardGroup } from '@/components/common/choice-card-group/choice-card-group';
import { SettingCard } from '@/components/common/setting-card/setting-card';
import { SettingRow } from '@/components/common/setting-card/setting-row';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ROUTES } from '@/constants/routes';
import { INTRODUCTION_MAX_LENGTH, JOIN_QUESTION_MAX_LENGTH, OPEN_CHAT_URI_MAX_LENGTH } from '@/services/club';

import {
  CLUB_REGISTER_TEXT,
  CLUB_TYPE_OPTION_LIST,
  MEETING_METHOD_OPTION_LIST,
  VISIBILITY_OPTION_LIST,
} from '../constants';
import type { ClubRegisterViewProps } from '../types';
import { ClubImageFields } from './club-image-fields';
import { RegularScheduleFields } from './regular-schedule-fields';

const ID = {
  CLUB_TYPE_LEGEND: 'club-register-club-type-legend',
  VISIBILITY_LEGEND: 'club-register-visibility-legend',
  CLUB_NAME: 'club-register-club-name',
  CLUB_NAME_MESSAGE: 'club-register-club-name-message',
  INTRODUCTION: 'club-register-introduction',
  INTRODUCTION_LENGTH: 'club-register-introduction-length',
  INTRODUCTION_MESSAGE: 'club-register-introduction-message',
  MEETING_METHOD_LEGEND: 'club-register-meeting-method-legend',
  REGION_LABEL: 'club-register-region-label',
  REGION_MESSAGE: 'club-register-region-message',
  MAX_MEMBER_COUNT: 'club-register-max-member-count',
  MAX_MEMBER_COUNT_MESSAGE: 'club-register-max-member-count-message',
  JOIN_APPROVAL_HELP: 'club-register-join-approval-help',
  JOIN_QUESTION: 'club-register-join-question',
  OPEN_CHAT_URI: 'club-register-open-chat-uri',
  OPEN_CHAT_URI_MESSAGE: 'club-register-open-chat-uri-message',
  SUBMIT_REASON: 'club-register-submit-reason',
} as const;

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-14 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  form: 'flex w-full flex-col gap-9 md:max-w-230 md:gap-12',
  pageHead: 'flex flex-col gap-2',
  title: 'text-heading-24-bold text-text-primary md:text-heading-32-bold',
  description: 'text-label-15-regular text-text-secondary md:text-label-16-regular',
  step: 'flex flex-col gap-7 border-t border-border-default pt-8',
  stepHead: 'flex items-center gap-2.5',
  stepNumber: 'flex size-7 shrink-0 items-center justify-center rounded-full bg-text-primary text-body-14-bold text-text-on-brand',
  stepTitle: 'text-heading-20-bold text-text-primary md:text-heading-24-bold',
  group: 'flex flex-col gap-3',
  groupTitle: 'text-label-16-bold text-text-primary',
  sectionLabel: 'text-body-14-semibold',
  introduction: 'relative',
  introductionInput: 'block pb-9',
  introductionLength: 'pointer-events-none absolute right-4 bottom-3.5 text-label-13-regular text-text-tertiary',
  region: 'flex flex-col gap-2 pt-2',
  regionLabel: 'text-body-14-semibold text-text-primary',
  regionRow: 'grid grid-cols-2 gap-2',
  settingHead: 'flex flex-col gap-0.5',
  help: 'text-label-13-regular text-text-tertiary',
  chatCard: 'gap-0.5',
  actions: 'flex flex-col gap-2 border-t border-border-default pt-6',
  actionRow: 'flex gap-2 md:justify-end',
  action: 'flex-1 md:flex-none',
  submitReason: 'text-center text-label-13-regular text-text-tertiary md:text-right',
};

const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className={styles.step}>
      <div className={styles.stepHead}>
        <span className={styles.stepNumber} aria-hidden="true">
          {number}
        </span>
        <h2 className={styles.stepTitle}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function ClubRegisterView({
  form,
  joinApprovalEnabled,
  chatEnabled,
  fieldErrors,
  regionList,
  sigunguNameList,
  nextDtLabel,
  imageFields,
  imageErrorMessage,
  isInputDisabled,
  isSubmittable,
  isSubmitting,
  submitReason,
  onFormChange,
  onFieldTouch,
  onImageChangeClick,
  onSubmit,
}: ClubRegisterViewProps) {
  const isPublic = form.visibility === 'PUBLIC';
  const regionErrorMessage = fieldErrors.sidoName ?? fieldErrors.sigunguName;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const handleRegionOpenChange = (open: boolean) => {
    if (!open) onFieldTouch('sidoName');
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <form className={styles.form} noValidate onSubmit={handleSubmit}>
          <div className={styles.pageHead}>
            <h1 className={styles.title}>{CLUB_REGISTER_TEXT.TITLE}</h1>
            <p className={styles.description}>{CLUB_REGISTER_TEXT.DESCRIPTION}</p>
          </div>

          <Step number={1} title={CLUB_REGISTER_TEXT.STEP_BASIC}>
            <div className={styles.group}>
              <span id={ID.CLUB_TYPE_LEGEND} className={styles.groupTitle}>
                {CLUB_REGISTER_TEXT.CLUB_TYPE_LEGEND}
              </span>
              <ChoiceCardGroup
                value={form.clubType}
                onValueChange={(clubType) => onFormChange({ clubType })}
                options={CLUB_TYPE_OPTION_LIST}
                disabled={isInputDisabled}
                aria-labelledby={ID.CLUB_TYPE_LEGEND}
              />
            </div>
            <div className={styles.group}>
              <span id={ID.VISIBILITY_LEGEND} className={styles.groupTitle}>
                {CLUB_REGISTER_TEXT.VISIBILITY_LEGEND}
              </span>
              <ChoiceCardGroup
                value={form.visibility}
                onValueChange={(visibility) => onFormChange({ visibility })}
                options={VISIBILITY_OPTION_LIST}
                disabled={isInputDisabled}
                aria-labelledby={ID.VISIBILITY_LEGEND}
              />
            </div>
            <Field>
              <FieldLabel htmlFor={ID.CLUB_NAME}>{CLUB_REGISTER_TEXT.CLUB_NAME_LABEL}</FieldLabel>
              <Input
                id={ID.CLUB_NAME}
                placeholder={CLUB_REGISTER_TEXT.CLUB_NAME_PLACEHOLDER}
                value={form.clubName}
                disabled={isInputDisabled}
                aria-invalid={fieldErrors.clubName !== undefined}
                aria-describedby={describedBy(fieldErrors.clubName !== undefined && ID.CLUB_NAME_MESSAGE)}
                onChange={(event) => onFormChange({ clubName: event.target.value })}
                onBlur={() => onFieldTouch('clubName')}
              />
              {fieldErrors.clubName !== undefined && (
                <FieldError id={ID.CLUB_NAME_MESSAGE}>{fieldErrors.clubName}</FieldError>
              )}
            </Field>
            <ClubImageFields
              imageFields={imageFields}
              errorMessage={imageErrorMessage}
              disabled={isInputDisabled}
              onChangeClick={onImageChangeClick}
            />
            <Field>
              <FieldLabel htmlFor={ID.INTRODUCTION} className={styles.sectionLabel}>
                {CLUB_REGISTER_TEXT.INTRODUCTION_LABEL}
              </FieldLabel>
              <div className={styles.introduction}>
                <Textarea
                  id={ID.INTRODUCTION}
                  placeholder={CLUB_REGISTER_TEXT.INTRODUCTION_PLACEHOLDER}
                  value={form.introduction}
                  maxLength={INTRODUCTION_MAX_LENGTH}
                  disabled={isInputDisabled}
                  aria-invalid={fieldErrors.introduction !== undefined}
                  aria-describedby={describedBy(
                    fieldErrors.introduction !== undefined && ID.INTRODUCTION_MESSAGE,
                    ID.INTRODUCTION_LENGTH
                  )}
                  className={styles.introductionInput}
                  onChange={(event) => onFormChange({ introduction: event.target.value })}
                  onBlur={() => onFieldTouch('introduction')}
                />
                <span id={ID.INTRODUCTION_LENGTH} className={styles.introductionLength}>
                  {CLUB_REGISTER_TEXT.INTRODUCTION_LENGTH(form.introduction.length)}
                </span>
              </div>
              {fieldErrors.introduction !== undefined && (
                <FieldError id={ID.INTRODUCTION_MESSAGE}>{fieldErrors.introduction}</FieldError>
              )}
            </Field>
          </Step>

          <Step number={2} title={CLUB_REGISTER_TEXT.STEP_MEETING}>
            <div className={styles.group}>
              <span id={ID.MEETING_METHOD_LEGEND} className={styles.groupTitle}>
                {CLUB_REGISTER_TEXT.MEETING_METHOD_LEGEND}
              </span>
              <ChipGroup
                value={form.meetingMethod}
                onValueChange={(meetingMethod) => onFormChange({ meetingMethod })}
                options={MEETING_METHOD_OPTION_LIST}
                disabled={isInputDisabled}
                aria-labelledby={ID.MEETING_METHOD_LEGEND}
              />
              {form.meetingMethod !== 'ONLINE' && (
                <div role="group" aria-labelledby={ID.REGION_LABEL} className={styles.region}>
                  <span id={ID.REGION_LABEL} className={styles.regionLabel}>
                    {CLUB_REGISTER_TEXT.REGION_LABEL}
                  </span>
                  <div className={styles.regionRow}>
                    <Select
                      value={form.sidoName ?? ''}
                      onValueChange={(sidoName) => onFormChange({ sidoName })}
                      onOpenChange={handleRegionOpenChange}
                      disabled={isInputDisabled}
                    >
                      <SelectTrigger
                        aria-label={CLUB_REGISTER_TEXT.SIDO_PLACEHOLDER}
                        aria-invalid={regionErrorMessage !== undefined && form.sidoName === null}
                        aria-describedby={describedBy(regionErrorMessage !== undefined && ID.REGION_MESSAGE)}
                      >
                        <SelectValue placeholder={CLUB_REGISTER_TEXT.SIDO_PLACEHOLDER} />
                      </SelectTrigger>
                      <SelectContent>
                        {regionList.map((region) => (
                          <SelectItem key={region.sidoName} value={region.sidoName}>
                            {region.sidoName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={form.sigunguName ?? ''}
                      onValueChange={(sigunguName) => onFormChange({ sigunguName })}
                      onOpenChange={handleRegionOpenChange}
                      disabled={isInputDisabled || sigunguNameList.length === 0}
                    >
                      <SelectTrigger
                        aria-label={CLUB_REGISTER_TEXT.SIGUNGU_PLACEHOLDER}
                        aria-invalid={
                          regionErrorMessage !== undefined && form.sigunguName === null && sigunguNameList.length > 0
                        }
                        aria-describedby={describedBy(regionErrorMessage !== undefined && ID.REGION_MESSAGE)}
                      >
                        <SelectValue placeholder={CLUB_REGISTER_TEXT.SIGUNGU_PLACEHOLDER} />
                      </SelectTrigger>
                      <SelectContent>
                        {sigunguNameList.map((sigunguName) => (
                          <SelectItem key={sigunguName} value={sigunguName}>
                            {sigunguName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {regionErrorMessage !== undefined && (
                    <FieldError id={ID.REGION_MESSAGE}>{regionErrorMessage}</FieldError>
                  )}
                </div>
              )}
            </div>
            {form.clubType === 'REGULAR' && (
              <RegularScheduleFields
                repeatType={form.repeatType}
                dayOfWeek={form.dayOfWeek}
                weekOfMonth={form.weekOfMonth}
                startTm={form.startTm}
                endTm={form.endTm}
                defaultPlace={form.defaultPlace}
                nextDtLabel={nextDtLabel}
                errorMessage={fieldErrors.regularSchedule}
                disabled={isInputDisabled}
                onChange={onFormChange}
                onTouch={() => onFieldTouch('regularSchedule')}
              />
            )}
            <Field>
              <FieldLabel htmlFor={ID.MAX_MEMBER_COUNT}>{CLUB_REGISTER_TEXT.MAX_MEMBER_COUNT_LABEL}</FieldLabel>
              <Input
                id={ID.MAX_MEMBER_COUNT}
                inputMode="numeric"
                unit={CLUB_REGISTER_TEXT.MAX_MEMBER_COUNT_UNIT}
                value={form.maxMemberCount}
                disabled={isInputDisabled}
                aria-invalid={fieldErrors.maxMemberCount !== undefined}
                aria-describedby={ID.MAX_MEMBER_COUNT_MESSAGE}
                onChange={(event) => onFormChange({ maxMemberCount: event.target.value })}
                onBlur={() => onFieldTouch('maxMemberCount')}
              />
              {fieldErrors.maxMemberCount !== undefined ? (
                <FieldError id={ID.MAX_MEMBER_COUNT_MESSAGE}>{fieldErrors.maxMemberCount}</FieldError>
              ) : (
                <FieldDescription id={ID.MAX_MEMBER_COUNT_MESSAGE}>
                  {CLUB_REGISTER_TEXT.MAX_MEMBER_COUNT_HELP}
                </FieldDescription>
              )}
            </Field>
          </Step>

          <Step number={3} title={CLUB_REGISTER_TEXT.STEP_PARTICIPATION}>
            <SettingCard>
              <div className={styles.settingHead}>
                <SettingRow
                  title={CLUB_REGISTER_TEXT.JOIN_APPROVAL_TITLE}
                  description={
                    isPublic
                      ? CLUB_REGISTER_TEXT.JOIN_APPROVAL_PUBLIC_DESCRIPTION
                      : CLUB_REGISTER_TEXT.JOIN_APPROVAL_PRIVATE_DESCRIPTION
                  }
                  checked={joinApprovalEnabled}
                  onCheckedChange={(privateJoinApprovalEnabled) => onFormChange({ privateJoinApprovalEnabled })}
                  disabled={isInputDisabled || isPublic}
                />
                {isPublic && (
                  <p id={ID.JOIN_APPROVAL_HELP} className={styles.help}>
                    {CLUB_REGISTER_TEXT.JOIN_APPROVAL_PUBLIC_HELP}
                  </p>
                )}
              </div>
              {joinApprovalEnabled && (
                <Field>
                  <FieldLabel htmlFor={ID.JOIN_QUESTION}>{CLUB_REGISTER_TEXT.JOIN_QUESTION_LABEL}</FieldLabel>
                  <Input
                    id={ID.JOIN_QUESTION}
                    placeholder={CLUB_REGISTER_TEXT.JOIN_QUESTION_PLACEHOLDER}
                    value={form.joinQuestion}
                    maxLength={JOIN_QUESTION_MAX_LENGTH}
                    disabled={isInputDisabled}
                    onChange={(event) => onFormChange({ joinQuestion: event.target.value })}
                  />
                </Field>
              )}
            </SettingCard>
            <SettingCard className={chatEnabled ? styles.chatCard : undefined}>
              <SettingRow
                title={CLUB_REGISTER_TEXT.CHAT_TITLE}
                description={CLUB_REGISTER_TEXT.CHAT_DESCRIPTION}
                checked={chatEnabled}
                onCheckedChange={(nextChatEnabled) => onFormChange({ chatEnabled: nextChatEnabled })}
                disabled={isInputDisabled}
              />
              {chatEnabled ? (
                <p className={styles.help}>{CLUB_REGISTER_TEXT.CHAT_HELP}</p>
              ) : (
                <Field>
                  <FieldLabel htmlFor={ID.OPEN_CHAT_URI}>{CLUB_REGISTER_TEXT.OPEN_CHAT_URI_LABEL}</FieldLabel>
                  <Input
                    id={ID.OPEN_CHAT_URI}
                    type="url"
                    inputMode="url"
                    placeholder={CLUB_REGISTER_TEXT.OPEN_CHAT_URI_PLACEHOLDER}
                    value={form.openChatUri}
                    maxLength={OPEN_CHAT_URI_MAX_LENGTH}
                    disabled={isInputDisabled}
                    aria-invalid={fieldErrors.openChatUri !== undefined}
                    aria-describedby={ID.OPEN_CHAT_URI_MESSAGE}
                    onChange={(event) => onFormChange({ openChatUri: event.target.value })}
                    onBlur={() => onFieldTouch('openChatUri')}
                  />
                  {fieldErrors.openChatUri !== undefined ? (
                    <FieldError id={ID.OPEN_CHAT_URI_MESSAGE}>{fieldErrors.openChatUri}</FieldError>
                  ) : (
                    <FieldDescription id={ID.OPEN_CHAT_URI_MESSAGE}>
                      {CLUB_REGISTER_TEXT.OPEN_CHAT_URI_HELP}
                    </FieldDescription>
                  )}
                </Field>
              )}
            </SettingCard>
          </Step>

          <div className={styles.actions}>
            <div className={styles.actionRow}>
              {/* Link 가 아니라 문서 이동(a href)이라야 저장하지 않은 입력이 있을 때 브라우저 이탈 경고(beforeunload)가 뜬다 */}
              <Button asChild variant="secondary" size="lg" className={styles.action}>
                <a href={ROUTES.MY_CLUBS}>{CLUB_REGISTER_TEXT.CANCEL}</a>
              </Button>
              <Button
                type="submit"
                size="lg"
                className={styles.action}
                disabled={!isSubmittable}
                isPending={isSubmitting}
                aria-describedby={describedBy(submitReason !== null && ID.SUBMIT_REASON)}
              >
                {CLUB_REGISTER_TEXT.SUBMIT}
              </Button>
            </div>
            {submitReason !== null && (
              <p id={ID.SUBMIT_REASON} className={styles.submitReason}>
                {submitReason}
              </p>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
