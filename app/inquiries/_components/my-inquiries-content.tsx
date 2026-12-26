'use client';

import { useState } from 'react';

import { useInquiries } from '@/hooks/queries/inquiry/use-inquiry-queries';
import { isUnauthorizedError } from '@/services/auth';

import { InquiriesView } from './inquiries-view';
import { useInquiryForm } from './use-inquiry-form';

export function MyInquiriesContent() {
  const { data, error, refetch } = useInquiries();
  const { formProps, openForm } = useInquiryForm();
  const [expandedByInquiryId, setExpandedByInquiryId] = useState<Readonly<Record<number, boolean>>>({});

  return (
    <InquiriesView
      inquiryList={data?.inquiryList}
      isFailed={data === undefined && error !== null && !isUnauthorizedError(error)}
      expandedByInquiryId={expandedByInquiryId}
      formProps={formProps}
      onRegister={openForm}
      onToggle={(inquiryId) =>
        setExpandedByInquiryId((current) => ({ ...current, [inquiryId]: !current[inquiryId] }))
      }
      onRetry={() => void refetch()}
    />
  );
}
