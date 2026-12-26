import type { TermsType } from './types';

export const TERMS_API = {
  TERMS_VERSIONS: '/v1/terms-versions',
  TERMS_VERSION: (termsVersionId: number) => `/v1/terms-versions/${termsVersionId}`,
} as const;

export const TERMS_TYPE_TEXT: Readonly<Record<TermsType, string>> = {
  TERMS_OF_SERVICE: '이용약관',
  PRIVACY_POLICY: '개인정보 처리방침',
};
