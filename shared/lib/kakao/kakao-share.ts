// 주소와 무결성 값은 함께 바꾼다. 하나만 바꾸면 브라우저가 스크립트를 막아 공유가 늘 링크 복사로 간다
export const KAKAO_SDK_URI = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
export const KAKAO_SDK_INTEGRITY = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
export const KAKAO_SDK_SCRIPT_ID = 'kakao-sdk';

// CONVENTION-EXCEPTION: ADR 0127 — 카카오가 브라우저용으로 발급한 공개 JavaScript 키라 콘솔 이름과 같게 둔다
export const KAKAO_JAVASCRIPT_KEY = process.env.NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY ?? '';

export interface KakaoShareParams {
  title: string;
  description: string;
  imageUri: string;
  inviteLinkUri: string;
  buttonTitle: string;
}

interface KakaoLink {
  mobileWebUrl: string;
  webUrl: string;
}

interface KakaoSdk {
  init: (appKey: string) => void;
  isInitialized: () => boolean;
  Share: {
    sendDefault: (settings: {
      objectType: 'feed';
      content: { title: string; description: string; imageUrl: string; link: KakaoLink };
      buttons: { title: string; link: KakaoLink }[];
    }) => void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

// 초기화 실패는 공유 시점에 미초기화로 판정돼 링크 복사로 가므로 여기서 던지지 않는다
export const initKakaoSdk = (): void => {
  const kakao = window.Kakao;
  if (KAKAO_JAVASCRIPT_KEY === '' || kakao === undefined || kakao.isInitialized()) return;
  try {
    kakao.init(KAKAO_JAVASCRIPT_KEY);
  } catch {
    return;
  }
};

// 클릭 처리 안에서 기다리지 않고 바로 판정해야 브라우저가 공유 창을 사용자 동작으로 보고 막지 않는다. 거짓이면 호출부가 링크 복사로 간다
export const sendKakaoShare = ({ title, description, imageUri, inviteLinkUri, buttonTitle }: KakaoShareParams): boolean => {
  const kakao = window.Kakao;
  if (KAKAO_JAVASCRIPT_KEY === '' || kakao === undefined || !kakao.isInitialized()) return false;
  const link = { mobileWebUrl: inviteLinkUri, webUrl: inviteLinkUri };
  try {
    kakao.Share.sendDefault({
      objectType: 'feed',
      content: { title, description, imageUrl: imageUri, link },
      buttons: [{ title: buttonTitle, link }],
    });
    return true;
  } catch {
    return false;
  }
};
