import type { TermsType } from '@/services/terms';

import type { OpenSourceLicense } from './types';

export const TERMS_TEXT = {
  TITLE: '약관·정책',
  TABS_LABEL: '약관 종류',
  VERSION_LABEL: '버전',
  EFFECTIVE_DT: (effectiveDtText: string) => `시행일 ${effectiveDtText}`,
  PAST_VERSIONS: '지난 버전 보기',
  SCHEDULED: (effectiveDtText: string) => `${effectiveDtText}부터 바뀌어요`,
  SCHEDULED_VIEW: '바뀌는 내용 보기',
  CHANGE_SUMMARY: '변경 요약',
  OPEN_SOURCE_LICENSE: '오픈소스 라이선스',
  LICENSE_TEXT_VIEW: '라이선스 원문 보기',
} as const;

export const DEFAULT_TERMS_TYPE: TermsType = 'TERMS_OF_SERVICE';

export const TERMS_TYPE_LIST: readonly TermsType[] = [DEFAULT_TERMS_TYPE, 'PRIVACY_POLICY'];

// 라이브러리나 버전이 바뀌면 THIRD_PARTY_NOTICES.md 와 함께 고친다
export const OPEN_SOURCE_LICENSE_LIST: readonly OpenSourceLicense[] = [
  {
    libraryName: 'heic-to',
    libraryVersion: '1.6.7',
    licenseName: 'LGPL-3.0',
    sourceUri: 'https://github.com/hoppergee/heic-to',
    licenseTextUri: '/licenses/heic-to.LICENSE.txt',
    usageText: '고치지 않고 배포본을 그대로 써요. HEIC 사진을 고를 때만 따로 불러와요.',
  },
  {
    libraryName: 'tus-js-client',
    libraryVersion: '4.3.1',
    licenseName: 'MIT',
    sourceUri: 'https://github.com/tus/tus-js-client',
    licenseTextUri: '/licenses/tus-js-client.LICENSE.txt',
  },
];
