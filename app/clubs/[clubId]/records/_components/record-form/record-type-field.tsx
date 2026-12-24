import { ChipGroup } from '@/components/common/chip-group/chip-group';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { RECORD_TYPE_TEXT } from '@/services/record';

import { RECORD_FORM_ID, RECORD_FORM_TEXT } from './constants';
import type { RecordTypeFieldProps } from './types';

const styles = {
  root: 'flex flex-col gap-2.5',
  legend: 'text-label-15-semibold text-text-primary max-md:sr-only',
  row: 'flex h-10 items-center gap-2 md:h-9',
  chipGroup: 'min-w-0 flex-1',
  chipGroupDisabled: 'opacity-45',
  help: 'text-label-13-regular text-text-tertiary max-md:hidden',
} as const;

export function RecordTypeField({
  recordType,
  recordTypeList,
  isInputDisabled,
  onRecordTypeChange,
  onTemplateInsert,
}: RecordTypeFieldProps) {
  return (
    <div className={styles.root}>
      <span id={RECORD_FORM_ID.RECORD_TYPE_LEGEND} className={styles.legend}>
        {RECORD_FORM_TEXT.RECORD_TYPE_LEGEND}
      </span>
      <div className={styles.row}>
        <ChipGroup
          value={recordType}
          onValueChange={onRecordTypeChange}
          options={recordTypeList.map((value) => ({ value, label: RECORD_TYPE_TEXT[value] }))}
          disabled={isInputDisabled}
          aria-labelledby={RECORD_FORM_ID.RECORD_TYPE_LEGEND}
          className={cn(styles.chipGroup, isInputDisabled && styles.chipGroupDisabled)}
        />
        {recordType === 'REFLECTION' && (
          <Button type="button" variant="secondary" disabled={isInputDisabled} onClick={onTemplateInsert}>
            {RECORD_FORM_TEXT.TEMPLATE_INSERT}
          </Button>
        )}
      </div>
      <p className={styles.help}>{RECORD_FORM_TEXT.RECORD_TYPE_HELP[recordType]}</p>
    </div>
  );
}
