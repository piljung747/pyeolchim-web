import {
  isSignupMethod,
  isSocialProvider,
  type EmailRegisteredWithOtherSignupMethodResponse,
  type SocialProvider,
} from '@/services/auth';

import { SOCIAL_LOGIN_STORAGE_KEY } from './constants';
import { resolveReturnTo } from './return-to';

export interface SocialSignupStorageValue {
  provider: SocialProvider;
  nickname: string;
}

export interface SocialLinkResultStorageValue {
  provider: SocialProvider;
  // null 은 성공이다. 응답을 받지 못한 실패는 code 가 없으므로 성공으로 읽히지 않게 빈 문자열로 둔다
  errorCode: string | null;
}

type SocialLoginStorageKey = (typeof SOCIAL_LOGIN_STORAGE_KEY)[keyof typeof SOCIAL_LOGIN_STORAGE_KEY];

// 저장소를 막아 둔 브라우저는 접근만으로 예외를 던진다. 값을 못 넘기면 홈 이동·문구 없음으로 물러나는 것이 화면을 멈추는 것보다 낫다
function readItem(key: SocialLoginStorageKey): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveItem(key: SocialLoginStorageKey, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    return;
  }
}

function clearItem(key: SocialLoginStorageKey): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    return;
  }
}

function readJsonObject(key: SocialLoginStorageKey): Record<string, unknown> | null {
  const raw = readItem(key);
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const saveReturnTo = (returnTo: string) => saveItem(SOCIAL_LOGIN_STORAGE_KEY.RETURN_TO, returnTo);

// 저장소 값도 사용자가 고칠 수 있는 입력이라 쿼리와 같은 검사를 거친다
export const readReturnTo = (): string => resolveReturnTo(readItem(SOCIAL_LOGIN_STORAGE_KEY.RETURN_TO) ?? undefined);

export const clearReturnTo = () => clearItem(SOCIAL_LOGIN_STORAGE_KEY.RETURN_TO);

export const saveSocialSignup = (value: SocialSignupStorageValue) =>
  saveItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_SIGNUP, JSON.stringify(value));

export const readSocialSignup = (): SocialSignupStorageValue | null => {
  const value = readJsonObject(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_SIGNUP);
  if (!isSocialProvider(value?.provider) || typeof value.nickname !== 'string') return null;
  return { provider: value.provider, nickname: value.nickname };
};

export const clearSocialSignup = () => clearItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_SIGNUP);

export const saveOtherSignupMethod = (value: EmailRegisteredWithOtherSignupMethodResponse) =>
  saveItem(SOCIAL_LOGIN_STORAGE_KEY.OTHER_SIGNUP_METHOD, JSON.stringify(value));

export const readOtherSignupMethod = (): EmailRegisteredWithOtherSignupMethodResponse | null => {
  const value = readJsonObject(SOCIAL_LOGIN_STORAGE_KEY.OTHER_SIGNUP_METHOD);
  if (!isSignupMethod(value?.signupMethod)) return null;
  return { signupMethod: value.signupMethod, email: typeof value.email === 'string' ? value.email : null };
};

export const clearOtherSignupMethod = () => clearItem(SOCIAL_LOGIN_STORAGE_KEY.OTHER_SIGNUP_METHOD);

// 응답을 받지 못한 실패는 code 가 없어 빈 문자열로 둔다. 값이 있다는 사실이 곧 실패 문구를 띄우라는 뜻이다
export const saveErrorCode = (errorCode: string | null) =>
  saveItem(SOCIAL_LOGIN_STORAGE_KEY.ERROR_CODE, errorCode ?? '');

export const readErrorCode = (): string | null => readItem(SOCIAL_LOGIN_STORAGE_KEY.ERROR_CODE);

export const clearErrorCode = () => clearItem(SOCIAL_LOGIN_STORAGE_KEY.ERROR_CODE);

// 콜백 화면이 로그인과 연결을 가르는 표시다
export const saveSocialLink = (provider: SocialProvider) => saveItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_LINK, provider);

export const readSocialLink = (): SocialProvider | null => {
  const provider = readItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_LINK);
  return isSocialProvider(provider) ? provider : null;
};

export const clearSocialLink = () => clearItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_LINK);

export const saveSocialLinkResult = (value: SocialLinkResultStorageValue) =>
  saveItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_LINK_RESULT, JSON.stringify(value));

export const readSocialLinkResult = (): SocialLinkResultStorageValue | null => {
  const value = readJsonObject(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_LINK_RESULT);
  if (!isSocialProvider(value?.provider)) return null;
  if (value.errorCode !== null && typeof value.errorCode !== 'string') return null;
  return { provider: value.provider, errorCode: value.errorCode };
};

export const clearSocialLinkResult = () => clearItem(SOCIAL_LOGIN_STORAGE_KEY.SOCIAL_LINK_RESULT);
