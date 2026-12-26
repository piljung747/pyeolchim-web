import { useEffect, useRef } from 'react';

import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { Button } from '@/components/ui/button';
import { RegularScheduleFields } from '@/features/club';
import { isFocusLost } from '@/hooks/use-return-focus';
import { toRegularScheduleSettingText } from '@/services/club';

import { CLUB_SETTING_TEXT } from '../constants';
import type { RegularScheduleSectionProps } from '../types';

const TITLE_ID = 'club-setting-regular-schedule-title';

const styles = {
  row: 'flex flex-col gap-3 md:min-h-8 md:flex-row md:items-center md:gap-2',
  rule: 'min-w-0 text-label-15-medium wrap-break-word text-text-primary md:flex-1',
  rowActions: 'flex min-h-8 shrink-0 items-center gap-2',
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  edit: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  delete: 'p-0 text-label-13-medium text-text-danger',
  form: 'flex flex-col gap-4',
  formActions: 'flex justify-end gap-2',
} as const;

export function RegularScheduleSection({
  isClubClosed,
  regularSchedule,
  form,
  errorMessage,
  nextDtText,
  isSaving,
  onEditClick,
  onDeleteClick,
  onFormChange,
  onFormTouch,
  onCancelClick,
  onSave,
}: RegularScheduleSectionProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const isEditing = form !== null && !isClubClosed;

  // 누른 [바꾸기]·[취소]·[저장] 이 줄과 함께 사라지므로, 대신 나온 쪽으로 초점을 옮긴다. 처음 그릴 때는 옮기지 않는다
  const wasEditingRef = useRef(isEditing);
  useEffect(() => {
    if (wasEditingRef.current === isEditing) return;
    wasEditingRef.current = isEditing;
    if (!isFocusLost()) return;
    const nextFocused = isEditing
      ? (formRef.current?.querySelector<HTMLElement>('[role=radio][aria-checked=true]') ??
        formRef.current?.querySelector<HTMLElement>('[role=radio]'))
      : editButtonRef.current;
    nextFocused?.focus({ preventScroll: true });
  }, [isEditing]);

  if (isEditing) {
    return (
      <SettingSectionCard title={CLUB_SETTING_TEXT.REGULAR_SCHEDULE_TITLE} titleId={TITLE_ID}>
        <form ref={formRef} className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
          <RegularScheduleFields
            {...form}
            nextDtText={nextDtText}
            errorMessage={errorMessage}
            disabled={isSaving}
            isNoRegularScheduleOptionVisible={false}
            aria-labelledby={TITLE_ID}
            onChange={onFormChange}
            onTouch={onFormTouch}
          />
          <div className={styles.formActions}>
            <Button type="button" variant="secondary" disabled={isSaving} onClick={onCancelClick}>
              {CLUB_SETTING_TEXT.CANCEL}
            </Button>
            <Button type="submit" disabled={form.repeatType === null} isPending={isSaving} onClick={onSave}>
              {CLUB_SETTING_TEXT.SAVE}
            </Button>
          </div>
        </form>
      </SettingSectionCard>
    );
  }

  return (
    <SettingSectionCard title={CLUB_SETTING_TEXT.REGULAR_SCHEDULE_TITLE} titleId={TITLE_ID}>
      <div className={styles.row}>
        <p className={styles.rule}>
          {regularSchedule === null
            ? CLUB_SETTING_TEXT.REGULAR_SCHEDULE_EMPTY
            : toRegularScheduleSettingText(regularSchedule)}
        </p>
        {!isClubClosed && (
          <div className={styles.rowActions}>
            <Button
              ref={editButtonRef}
              type="button"
              variant="secondary"
              size="sm"
              className={styles.edit}
              onClick={onEditClick}
            >
              {CLUB_SETTING_TEXT.CHANGE}
            </Button>
            {regularSchedule !== null && (
              <Button type="button" variant="link" className={styles.delete} onClick={onDeleteClick}>
                {CLUB_SETTING_TEXT.REGULAR_SCHEDULE_DELETE}
              </Button>
            )}
          </div>
        )}
      </div>
    </SettingSectionCard>
  );
}
