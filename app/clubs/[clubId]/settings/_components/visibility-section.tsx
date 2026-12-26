import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { FieldError } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

import { CLUB_SETTING_TEXT, VISIBILITY_OPTION_LIST } from '../constants';
import type { VisibilitySectionProps } from '../types';

const ID = {
  TITLE: 'club-setting-visibility-title',
  MESSAGE: 'club-setting-visibility-message',
  OPTION: (value: string) => `club-setting-visibility-${value.toLowerCase()}`,
} as const;

// 글자와 원의 그림은 그대로 두고 누르는 영역만 세로 44 로 넓힌다. 둘 사이의 8 도 글자 쪽이 받는다
const styles = {
  root: 'flex flex-col gap-2',
  row: 'flex flex-col gap-3 md:min-h-8 md:flex-row md:items-center md:gap-5',
  radioGroup: 'flex min-h-8 items-center gap-5',
  readOnly: 'opacity-45',
  option: 'flex items-center',
  radio: 'relative before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
  label:
    'relative pl-2 text-label-16-semibold text-text-primary select-none before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
  message: 'mt-0',
} as const;

export function VisibilitySection({
  isClubClosed,
  selectedVisibility,
  isUpdating,
  isBasicInfoSaveRequired,
  onVisibilityClick,
  children,
}: VisibilitySectionProps) {
  return (
    <SettingSectionCard title={CLUB_SETTING_TEXT.VISIBILITY_TITLE} titleId={ID.TITLE}>
      <div className={styles.root}>
        <div className={styles.row}>
          <RadioGroup
            value={selectedVisibility}
            disabled={isClubClosed || isUpdating}
            aria-labelledby={ID.TITLE}
            aria-describedby={isBasicInfoSaveRequired ? ID.MESSAGE : undefined}
            className={cn(styles.radioGroup, isClubClosed && styles.readOnly)}
          >
            {VISIBILITY_OPTION_LIST.map(({ value, label }) => (
              <div key={value} className={styles.option}>
                <RadioGroupItem
                  id={ID.OPTION(value)}
                  value={value}
                  className={styles.radio}
                  onClick={(event) => onVisibilityClick(value, event)}
                />
                <label htmlFor={ID.OPTION(value)} className={styles.label}>
                  {label}
                </label>
              </div>
            ))}
          </RadioGroup>
          {children}
        </div>
        {isBasicInfoSaveRequired && (
          <FieldError id={ID.MESSAGE} className={styles.message}>
            {CLUB_SETTING_TEXT.BASIC_INFO_SAVE_REQUIRED}
          </FieldError>
        )}
      </div>
    </SettingSectionCard>
  );
}
