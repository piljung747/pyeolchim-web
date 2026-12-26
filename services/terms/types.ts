export type TermsType = 'TERMS_OF_SERVICE' | 'PRIVACY_POLICY';

export type TermsVersionStat = 'SCHEDULED' | 'CURRENT' | 'PAST';

export interface TermsVersionItemResponse {
  termsVersionId: number;
  effectiveDt: string;
  termsVersionStat: TermsVersionStat;
}

export interface TermsVersionResponse extends TermsVersionItemResponse {
  // 첫 버전은 null 이다
  changeSummary: string | null;
  termsText: string;
}

export interface TermsVersionListResponse {
  currentTermsVersion: TermsVersionResponse;
  termsVersionList: TermsVersionItemResponse[];
}
