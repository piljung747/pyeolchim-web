'use client';

import Script from 'next/script';

import {
  KAKAO_JAVASCRIPT_KEY,
  KAKAO_SDK_INTEGRITY,
  KAKAO_SDK_SCRIPT_ID,
  KAKAO_SDK_URI,
  initKakaoSdk,
} from '@/shared/lib/kakao/kakao-share';

// 공유 버튼이 보이는 동안 미리 내려받아야 클릭 처리에서 기다리지 않는다. 같은 id 라 여러 화면이 그려도 한 번만 내려받는다
export function KakaoSdkScript() {
  if (KAKAO_JAVASCRIPT_KEY === '') return null;

  return (
    <Script
      id={KAKAO_SDK_SCRIPT_ID}
      src={KAKAO_SDK_URI}
      integrity={KAKAO_SDK_INTEGRITY}
      crossOrigin="anonymous"
      strategy="afterInteractive"
      onReady={initKakaoSdk}
    />
  );
}
