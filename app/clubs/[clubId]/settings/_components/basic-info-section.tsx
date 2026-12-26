import Image from 'next/image';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CLUB_IMAGE_FIELD_TEXT } from '@/features/club';
import { cn } from '@/lib/utils';
import { INTRODUCTION_MAX_LENGTH, toClubImageProps } from '@/services/club';

import { CLUB_SETTING_TEXT, MEETING_METHOD_OPTION_LIST } from '../constants';
import type { BasicInfoSectionProps } from '../types';

const ID = {
  CLUB_NAME: 'club-setting-club-name',
  CLUB_NAME_MESSAGE: 'club-setting-club-name-message',
  INTRODUCTION: 'club-setting-introduction',
  INTRODUCTION_LENGTH: 'club-setting-introduction-length',
  INTRODUCTION_MESSAGE: 'club-setting-introduction-message',
  MEETING_METHOD_LABEL: 'club-setting-meeting-method-label',
  MAX_MEMBER_COUNT: 'club-setting-max-member-count',
  MAX_MEMBER_COUNT_MESSAGE: 'club-setting-max-member-count-message',
  REGION_LABEL: 'club-setting-region-label',
  REGION_MESSAGE: 'club-setting-region-message',
} as const;

const styles = {
  form: 'flex flex-col gap-4',
  subtitle: 'text-label-15-semibold text-text-primary',
  imageRow: 'flex items-start gap-4 md:gap-6',
  representativeImage: 'flex shrink-0 flex-col items-start gap-2',
  coverImage: 'flex w-48 min-w-0 flex-col items-start gap-2',
  picture: 'relative overflow-hidden bg-bg-muted',
  representativePicture: 'size-24 rounded-full',
  coverPicture: 'aspect-[24/7] w-full rounded-md',
  image: 'object-cover',
  ratio: 'text-label-13-regular text-text-tertiary',
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  imageChange: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  introduction: 'relative',
  introductionInput: 'block pb-9',
  introductionLength: 'pointer-events-none absolute right-4 bottom-3.5 text-label-13-regular text-text-tertiary',
  group: 'flex min-w-0 flex-col gap-2',
  label: 'text-label-14-semibold text-text-primary',
  disabledChipGroup: 'opacity-45',
  halfRow: 'grid gap-4 md:grid-cols-2 md:items-start',
  regionRow: 'grid grid-cols-2 gap-2',
  actions: 'flex justify-end',
} as const;

const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

export function BasicInfoSection({
  formRef,
  isClubClosed,
  representativeImage,
  coverImage,
  form,
  fieldErrors,
  regionList,
  sigunguNameList,
  isSaving,
  onImageChangeClick,
  onFormChange,
  onSave,
}: BasicInfoSectionProps) {
  const isDisabled = isClubClosed || isSaving;
  const regionErrorMessage = fieldErrors.sidoName ?? fieldErrors.sigunguName;
  const isSigunguInvalid =
    regionErrorMessage !== undefined &&
    form.sidoName !== null &&
    form.sigunguName === null &&
    sigunguNameList.length > 0;
  const isSidoInvalid = regionErrorMessage !== undefined && !isSigunguInvalid;
  const regionDescribedBy = describedBy(regionErrorMessage !== undefined && ID.REGION_MESSAGE);
  const imageList = [
    { fieldKey: 'representativeImage', clubImage: representativeImage, ratio: CLUB_SETTING_TEXT.REPRESENTATIVE_IMAGE_RATIO },
    { fieldKey: 'coverImage', clubImage: coverImage, ratio: CLUB_SETTING_TEXT.COVER_IMAGE_RATIO },
  ] as const;

  // 목록이 바뀔 때 Radix Select 가 빈 값을 보낼 수 있어 고른 값만 받는다
  const handleSidoChange = (sidoName: string) => {
    if (sidoName !== '') onFormChange({ sidoName });
  };

  const handleSigunguChange = (sigunguName: string) => {
    if (sigunguName !== '') onFormChange({ sigunguName });
  };

  return (
    <SettingSectionCard title={CLUB_SETTING_TEXT.BASIC_INFO_TITLE}>
      <h3 className={styles.subtitle}>{CLUB_SETTING_TEXT.CLUB_IMAGE_TITLE}</h3>
      <div className={styles.imageRow}>
        {imageList.map(({ fieldKey, clubImage, ratio }) => {
          const isCover = fieldKey === 'coverImage';
          const imageProps = toClubImageProps(clubImage, fieldKey);
          return (
            <div key={fieldKey} className={isCover ? styles.coverImage : styles.representativeImage}>
              <div className={cn(styles.picture, isCover ? styles.coverPicture : styles.representativePicture)}>
                {imageProps && (
                  <Image
                    src={imageProps.src}
                    alt={CLUB_IMAGE_FIELD_TEXT[fieldKey]}
                    fill
                    sizes={isCover ? '192px' : '96px'}
                    unoptimized={imageProps.unoptimized}
                    className={styles.image}
                  />
                )}
              </div>
              <p className={styles.ratio}>{ratio}</p>
              {!isClubClosed && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label={`${CLUB_IMAGE_FIELD_TEXT[fieldKey]} ${CLUB_SETTING_TEXT.CHANGE}`}
                  className={styles.imageChange}
                  onClick={(event) => onImageChangeClick(fieldKey, event)}
                >
                  {CLUB_SETTING_TEXT.CHANGE}
                </Button>
              )}
            </div>
          );
        })}
      </div>
      <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
        <Field>
          <FieldLabel htmlFor={ID.CLUB_NAME}>{CLUB_SETTING_TEXT.CLUB_NAME_LABEL}</FieldLabel>
          <Input
            id={ID.CLUB_NAME}
            placeholder={CLUB_SETTING_TEXT.CLUB_NAME_PLACEHOLDER}
            value={form.clubName}
            disabled={isDisabled}
            aria-invalid={fieldErrors.clubName !== undefined}
            aria-describedby={describedBy(fieldErrors.clubName !== undefined && ID.CLUB_NAME_MESSAGE)}
            onChange={(event) => onFormChange({ clubName: event.target.value })}
          />
          {fieldErrors.clubName !== undefined && (
            <FieldError id={ID.CLUB_NAME_MESSAGE}>{fieldErrors.clubName}</FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor={ID.INTRODUCTION}>{CLUB_SETTING_TEXT.INTRODUCTION_LABEL}</FieldLabel>
          <div className={styles.introduction}>
            <Textarea
              id={ID.INTRODUCTION}
              placeholder={CLUB_SETTING_TEXT.INTRODUCTION_PLACEHOLDER}
              value={form.introduction}
              maxLength={INTRODUCTION_MAX_LENGTH}
              disabled={isDisabled}
              aria-invalid={fieldErrors.introduction !== undefined}
              aria-describedby={describedBy(
                fieldErrors.introduction !== undefined && ID.INTRODUCTION_MESSAGE,
                ID.INTRODUCTION_LENGTH
              )}
              className={styles.introductionInput}
              onChange={(event) => onFormChange({ introduction: event.target.value })}
            />
            <span id={ID.INTRODUCTION_LENGTH} className={styles.introductionLength}>
              {CLUB_SETTING_TEXT.INTRODUCTION_LENGTH(form.introduction.length)}
            </span>
          </div>
          {fieldErrors.introduction !== undefined && (
            <FieldError id={ID.INTRODUCTION_MESSAGE}>{fieldErrors.introduction}</FieldError>
          )}
        </Field>
        <div className={styles.group}>
          <span id={ID.MEETING_METHOD_LABEL} className={styles.label}>
            {CLUB_SETTING_TEXT.MEETING_METHOD_LABEL}
          </span>
          <ChipGroup
            value={form.meetingMethod}
            onValueChange={(meetingMethod) => onFormChange({ meetingMethod })}
            options={MEETING_METHOD_OPTION_LIST}
            disabled={isDisabled}
            aria-labelledby={ID.MEETING_METHOD_LABEL}
            className={cn(isDisabled && styles.disabledChipGroup)}
          />
        </div>
        <div className={styles.halfRow}>
          <Field>
            <FieldLabel htmlFor={ID.MAX_MEMBER_COUNT}>{CLUB_SETTING_TEXT.MAX_MEMBER_COUNT_LABEL}</FieldLabel>
            <Input
              id={ID.MAX_MEMBER_COUNT}
              inputMode="numeric"
              value={form.maxMemberCount}
              disabled={isDisabled}
              aria-invalid={fieldErrors.maxMemberCount !== undefined}
              aria-describedby={ID.MAX_MEMBER_COUNT_MESSAGE}
              onChange={(event) => onFormChange({ maxMemberCount: event.target.value })}
            />
            {fieldErrors.maxMemberCount !== undefined ? (
              <FieldError id={ID.MAX_MEMBER_COUNT_MESSAGE}>{fieldErrors.maxMemberCount}</FieldError>
            ) : (
              <FieldDescription id={ID.MAX_MEMBER_COUNT_MESSAGE}>
                {CLUB_SETTING_TEXT.MAX_MEMBER_COUNT_HELP}
              </FieldDescription>
            )}
          </Field>
          {form.meetingMethod !== 'ONLINE' && (
            <div role="group" aria-labelledby={ID.REGION_LABEL} className={styles.group}>
              <span id={ID.REGION_LABEL} className={styles.label}>
                {CLUB_SETTING_TEXT.REGION_LABEL}
              </span>
              <div className={styles.regionRow}>
                <Select value={form.sidoName ?? ''} onValueChange={handleSidoChange} disabled={isDisabled}>
                  <SelectTrigger
                    aria-label={CLUB_SETTING_TEXT.SIDO_PLACEHOLDER}
                    aria-invalid={isSidoInvalid}
                    aria-describedby={regionDescribedBy}
                  >
                    {/* 지역 목록을 받기 전에도 저장된 값을 보이려고 고른 글자를 직접 준다 */}
                    <SelectValue placeholder={CLUB_SETTING_TEXT.SIDO_PLACEHOLDER}>
                      {form.sidoName ?? undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {regionList.map(({ sidoName }) => (
                      <SelectItem key={sidoName} value={sidoName}>
                        {sidoName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={form.sigunguName ?? ''}
                  onValueChange={handleSigunguChange}
                  disabled={isDisabled || sigunguNameList.length === 0}
                >
                  <SelectTrigger
                    aria-label={CLUB_SETTING_TEXT.SIGUNGU_PLACEHOLDER}
                    aria-invalid={isSigunguInvalid}
                    aria-describedby={regionDescribedBy}
                  >
                    <SelectValue placeholder={CLUB_SETTING_TEXT.SIGUNGU_PLACEHOLDER}>
                      {form.sigunguName ?? undefined}
                    </SelectValue>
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
        {!isClubClosed && (
          <div className={styles.actions}>
            <Button type="submit" isPending={isSaving} onClick={onSave}>
              {CLUB_SETTING_TEXT.SAVE}
            </Button>
          </div>
        )}
      </form>
    </SettingSectionCard>
  );
}
