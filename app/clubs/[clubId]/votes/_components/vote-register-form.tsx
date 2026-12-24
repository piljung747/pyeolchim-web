import { useState } from 'react';

import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { DtField } from '@/components/common/dt-field/dt-field';
import { TmSelect } from '@/components/common/tm-select/tm-select';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useBlurAfterPress } from '@/hooks/use-blur-after-press';
import { useMaxLength } from '@/hooks/use-max-length';
import { cn } from '@/lib/utils';
import { ANNOUNCEMENT_FIELD_ERROR_MESSAGE } from '@/services/club';
import { VOTE_FIELD_ERROR_MESSAGE, VOTE_QUESTION_MAX_LENGTH } from '@/services/vote';
import { isBlankText } from '@/shared/lib/blank-text';

import {
  CANDIDATE_REGISTER_SCOPE_OPTION_LIST,
  VOTE_REGISTER_ID,
  VOTE_REGISTER_DIALOG_TEXT,
  VOTE_TYPE_OPTION_LIST,
} from '../constants';
import type { VoteRegisterFormProps } from '../types';
import { VoteCandidateField } from './vote-candidate-field';

// 스크롤 상자는 바깥쪽 초점 테두리를 자른다. 팝업의 안쪽 여백과 간격을 빌려 테두리가 보일 자리를 둔다
const styles = {
  root: '-mx-6 -my-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-1 max-md:-mx-5 max-md:px-5',
  groupLabel: 'text-label-14-semibold text-text-primary',
  disabledChipGroup: 'opacity-45',
  scopeGroup: 'flex gap-6',
  option: 'flex items-center',
  // 라디오 줄과 체크 줄의 간격 20 을 반씩 나눠 누르는 영역이 겹치지 않게 한다
  radio: 'relative before:absolute before:-inset-x-3 before:-top-3.5 before:-bottom-2.5 disabled:opacity-45',
  radioLabel: 'relative pl-2 text-label-16-semibold before:absolute before:inset-x-0 before:-top-3 before:-bottom-2.5',
  checkbox: 'relative before:absolute before:-inset-x-3 before:-top-2.5 before:-bottom-3.5 disabled:opacity-45',
  checkboxLabel: 'relative pl-2 text-label-15-medium before:absolute before:inset-x-0 before:-top-2.5 before:-bottom-3.5',
  // 반씩 나누면 날짜가 잘리는 375 에서는 날짜 칸이 더 넓어지고, 둘이 한 줄에 들지 않는 320 에서는 줄을 바꾼다
  deadline: 'flex flex-wrap gap-2 *:min-w-max *:flex-1',
  deadlineMessage: 'mt-0',
  notificationGuide: 'text-label-13-regular text-text-secondary',
} as const;

export function VoteRegisterForm({
  form,
  candidateFieldProps,
  today,
  deadlineErrorMessage,
  isInputDisabled,
  onFormChange,
}: VoteRegisterFormProps) {
  const { voteType, voteQuestion, candidateRegisterScope, multipleBallotEnabled, deadlineDt, deadlineTm } = form;
  const { isMaxLengthExceeded, limitLength } = useMaxLength(VOTE_QUESTION_MAX_LENGTH);
  const [hasQuestionBlankError, setHasQuestionBlankError] = useState(false);
  const isDeadlineInvalid = deadlineErrorMessage !== null;
  const questionErrorMessage = isMaxLengthExceeded
    ? ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(VOTE_QUESTION_MAX_LENGTH)
    : hasQuestionBlankError
      ? VOTE_FIELD_ERROR_MESSAGE.VOTE_QUESTION_REQUIRED
      : undefined;

  const handleQuestionBlur = useBlurAfterPress((input) => setHasQuestionBlankError(isBlankText(input.value)));

  return (
    <div className={styles.root}>
      <Field aria-labelledby={VOTE_REGISTER_ID.VOTE_TYPE_LABEL}>
        <span id={VOTE_REGISTER_ID.VOTE_TYPE_LABEL} className={styles.groupLabel}>
          {VOTE_REGISTER_DIALOG_TEXT.VOTE_TYPE_LABEL}
        </span>
        <ChipGroup
          aria-labelledby={VOTE_REGISTER_ID.VOTE_TYPE_LABEL}
          value={voteType}
          options={VOTE_TYPE_OPTION_LIST}
          disabled={isInputDisabled}
          className={cn(isInputDisabled && styles.disabledChipGroup)}
          onValueChange={(value) => onFormChange({ voteType: value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={VOTE_REGISTER_ID.QUESTION}>{VOTE_REGISTER_DIALOG_TEXT.QUESTION_LABEL}</FieldLabel>
        <Input
          id={VOTE_REGISTER_ID.QUESTION}
          type="text"
          autoComplete="off"
          placeholder={VOTE_REGISTER_DIALOG_TEXT.QUESTION_PLACEHOLDER[voteType]}
          value={voteQuestion}
          disabled={isInputDisabled}
          aria-invalid={hasQuestionBlankError}
          aria-describedby={questionErrorMessage === undefined ? undefined : VOTE_REGISTER_ID.QUESTION_MESSAGE}
          onChange={(event) => {
            setHasQuestionBlankError(false);
            onFormChange({ voteQuestion: limitLength(event.target) });
          }}
          onBlur={handleQuestionBlur}
        />
        {questionErrorMessage !== undefined && (
          <FieldError id={VOTE_REGISTER_ID.QUESTION_MESSAGE}>{questionErrorMessage}</FieldError>
        )}
      </Field>
      <VoteCandidateField {...candidateFieldProps} form={form} isInputDisabled={isInputDisabled} />
      <Field>
        <span id={VOTE_REGISTER_ID.SCOPE_LABEL} className={styles.groupLabel}>
          {VOTE_REGISTER_DIALOG_TEXT.SCOPE_LABEL}
        </span>
        <RadioGroup
          aria-labelledby={VOTE_REGISTER_ID.SCOPE_LABEL}
          value={candidateRegisterScope}
          disabled={isInputDisabled}
          className={styles.scopeGroup}
          onValueChange={(value) => {
            const option = CANDIDATE_REGISTER_SCOPE_OPTION_LIST.find((item) => item.value === value);
            if (option !== undefined) onFormChange({ candidateRegisterScope: option.value });
          }}
        >
          {CANDIDATE_REGISTER_SCOPE_OPTION_LIST.map(({ value, label }) => (
            <div key={value} className={styles.option}>
              <RadioGroupItem id={VOTE_REGISTER_ID.SCOPE(value)} value={value} className={styles.radio} />
              <Label htmlFor={VOTE_REGISTER_ID.SCOPE(value)} className={styles.radioLabel}>
                {label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </Field>
      <div className={styles.option}>
        <Checkbox
          id={VOTE_REGISTER_ID.MULTIPLE_BALLOT}
          className={styles.checkbox}
          checked={multipleBallotEnabled}
          disabled={isInputDisabled}
          onCheckedChange={(checked) => onFormChange({ multipleBallotEnabled: checked === true })}
        />
        <Label htmlFor={VOTE_REGISTER_ID.MULTIPLE_BALLOT} className={styles.checkboxLabel}>
          {VOTE_REGISTER_DIALOG_TEXT.MULTIPLE_BALLOT}
        </Label>
      </div>
      <Field aria-labelledby={VOTE_REGISTER_ID.DEADLINE_LABEL}>
        <span id={VOTE_REGISTER_ID.DEADLINE_LABEL} className={styles.groupLabel}>
          {VOTE_REGISTER_DIALOG_TEXT.DEADLINE_LABEL}
        </span>
        <div className={styles.deadline}>
          <DtField
            id={VOTE_REGISTER_ID.DEADLINE_DT}
            value={deadlineDt}
            today={today}
            placeholder={VOTE_REGISTER_DIALOG_TEXT.DEADLINE_DT}
            disabled={isInputDisabled}
            isPastSelectable
            aria-invalid={isDeadlineInvalid}
            aria-describedby={VOTE_REGISTER_ID.DEADLINE_MESSAGE}
            onValueChange={(dt) => onFormChange({ deadlineDt: dt })}
          />
          <TmSelect
            value={deadlineTm}
            placeholder={VOTE_REGISTER_DIALOG_TEXT.DEADLINE_TM}
            disabled={isInputDisabled}
            aria-label={VOTE_REGISTER_DIALOG_TEXT.DEADLINE_TM}
            aria-invalid={isDeadlineInvalid}
            aria-describedby={VOTE_REGISTER_ID.DEADLINE_MESSAGE}
            onValueChange={(tm) => onFormChange({ deadlineTm: tm })}
          />
        </div>
        {isDeadlineInvalid ? (
          <FieldError id={VOTE_REGISTER_ID.DEADLINE_MESSAGE} className={styles.deadlineMessage}>
            {deadlineErrorMessage}
          </FieldError>
        ) : (
          <FieldDescription id={VOTE_REGISTER_ID.DEADLINE_MESSAGE} className={styles.deadlineMessage}>
            {VOTE_REGISTER_DIALOG_TEXT.DEADLINE_GUIDE}
          </FieldDescription>
        )}
      </Field>
      <p className={styles.notificationGuide}>{VOTE_REGISTER_DIALOG_TEXT.NOTIFICATION_GUIDE}</p>
    </div>
  );
}
