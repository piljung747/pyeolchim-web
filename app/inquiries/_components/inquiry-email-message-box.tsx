import { Button } from '@/components/ui/button';
import { INQUIRY_EMAIL } from '@/services/inquiry';

import { INQUIRY_EMAIL_MESSAGE_BOX_TEXT } from '../constants';
import type { InquiryEmailMessageBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4 rounded-lg bg-bg-subtle p-6 max-md:mx-5 max-md:mt-4 max-md:mb-7 max-md:p-4',
  message: 'text-body-15-regular text-text-secondary',
  emailRow: 'flex items-center gap-3',
  email: 'min-w-0 text-label-18-bold wrap-anywhere text-text-primary select-text',
  copy: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
} as const;

export function InquiryEmailMessageBox({ onCopy }: InquiryEmailMessageBoxProps) {
  return (
    <div className={styles.root}>
      <p className={styles.message}>{INQUIRY_EMAIL_MESSAGE_BOX_TEXT.MESSAGE}</p>
      <div className={styles.emailRow}>
        <p className={styles.email}>{INQUIRY_EMAIL}</p>
        <Button type="button" variant="secondary" size="sm" className={styles.copy} onClick={onCopy}>
          {INQUIRY_EMAIL_MESSAGE_BOX_TEXT.COPY}
        </Button>
      </div>
    </div>
  );
}
