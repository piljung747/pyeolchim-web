import type { ReactNode, RefObject } from 'react';

import type { TermsType, TermsVersionItemResponse, TermsVersionResponse } from '@/services/terms';

export interface TermsArticle {
  // 첫 조 앞의 글은 제목이 없다
  articleTitle: string | null;
  articleText: string;
}

export interface OpenSourceLicense {
  libraryName: string;
  libraryVersion: string;
  licenseName: string;
  sourceUri: string;
  licenseTextUri: string;
  usageText?: string;
}

export interface TermsContentProps {
  hasSessionMarker: boolean;
}

export interface TermsViewProps {
  termsType: TermsType;
  hasSession: boolean;
  onTermsTypeChange: (termsType: TermsType) => void;
  children: ReactNode;
}

export interface TermsVersionContentProps {
  termsType: TermsType;
}

export interface TermsVersionViewProps {
  termsVersionList: TermsVersionItemResponse[] | null;
  selectedTermsVersion: TermsVersionItemResponse | null;
  scheduledTermsVersion: TermsVersionItemResponse | null;
  termsVersion: TermsVersionResponse | null;
  isTermsVersionsFailed: boolean;
  isTermsVersionFailed: boolean;
  changeSummaryRef: RefObject<HTMLElement | null>;
  onTermsVersionSelect: (termsVersionId: number) => void;
  onScheduledTermsVersionClick: () => void;
  onTermsVersionsRetry: () => void;
  onTermsVersionRetry: () => void;
}

export interface TermsVersionSelectProps {
  termsVersionList: TermsVersionItemResponse[];
  selectedTermsVersionId: number;
  onTermsVersionSelect: (termsVersionId: number) => void;
}

export interface ScheduledTermsVersionBannerProps {
  effectiveDt: string;
  isSelected: boolean;
  onClick: () => void;
}

export interface ChangeSummaryBoxProps {
  changeSummary: string;
  boxRef: RefObject<HTMLElement | null>;
}

export interface TermsTextBoxProps {
  termsText: string;
}
