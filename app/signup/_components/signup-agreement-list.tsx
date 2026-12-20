import { DisabledLink } from '@/components/common/disabled-link/disabled-link';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { SIGNUP_AGREEMENT_ITEMS, SIGNUP_TEXT } from '../constants';
import type { SignupAgreementListProps } from '../types';

const ALL_AGREED_ID = 'signup-all-agreed';

const styles = {
  box: 'flex flex-col gap-3 rounded-md border border-border-default p-4',
  row: 'flex items-center gap-2',
  label: 'text-label-15-medium',
  divider: 'h-px bg-border-default',
  view: 'ml-auto text-body-14-medium text-text-tertiary',
};

export function SignupAgreementList({
  agreements,
  isAllAgreed,
  disabled,
  onAgreementChange,
  onAllAgreementsChange,
}: SignupAgreementListProps) {
  return (
    <div className={styles.box}>
      <div className={styles.row}>
        <Checkbox
          id={ALL_AGREED_ID}
          checked={isAllAgreed}
          disabled={disabled}
          onCheckedChange={(checked) => onAllAgreementsChange(checked === true)}
        />
        <Label htmlFor={ALL_AGREED_ID} className={styles.label}>
          {SIGNUP_TEXT.ALL_AGREED_LABEL}
        </Label>
      </div>
      <div className={styles.divider} />
      {SIGNUP_AGREEMENT_ITEMS.map(({ key, label, hasViewLink }) => (
        <div key={key} className={styles.row}>
          <Checkbox
            id={`signup-${key}`}
            checked={agreements[key]}
            disabled={disabled}
            onCheckedChange={(checked) => onAgreementChange(key, checked === true)}
          />
          <Label htmlFor={`signup-${key}`} className={styles.label}>
            {label}
          </Label>
          {hasViewLink && <DisabledLink className={styles.view}>{SIGNUP_TEXT.VIEW_AGREEMENT}</DisabledLink>}
        </div>
      ))}
    </div>
  );
}
