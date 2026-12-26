import { SideMenuFrame } from '@/components/common/side-menu/side-menu-frame';
import { Button } from '@/components/ui/button';

import { INQUIRIES_TEXT, INQUIRIES_ID } from '../constants';
import type { InquiriesViewProps } from '../types';
import { InquiryForm } from './inquiry-form';
import { InquirySection } from './inquiry-section';

export function InquiriesView({ formProps, onRegister, ...sectionProps }: InquiriesViewProps) {
  const isFormOpen = formProps !== null;

  return (
    <SideMenuFrame
      title={INQUIRIES_TEXT.TITLE}
      hasSession
      action={
        <Button
          id={INQUIRIES_ID.REGISTER}
          type="button"
          aria-expanded={isFormOpen}
          aria-controls={isFormOpen ? INQUIRIES_ID.FORM : undefined}
          disabled={formProps?.isInputDisabled}
          onClick={onRegister}
        >
          {INQUIRIES_TEXT.REGISTER}
        </Button>
      }
    >
      {isFormOpen && <InquiryForm {...formProps} />}
      <InquirySection {...sectionProps} />
    </SideMenuFrame>
  );
}
