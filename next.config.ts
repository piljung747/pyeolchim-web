import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

// 전체 CSP(script-src 등)는 Next·에셋과 충돌 여지가 있어 별도 결정이다 — 여기는 클릭재킹·MIME 추측 차단까지만 기본값으로 둔다
const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

// API 는 브라우저가 NEXT_PUBLIC_API_BASE_URL 로 직접 부른다 (ADR 0078) — Next 서버가 프록시하면 게이트웨이가 모든 사용자를 Next 서버 하나의 IP 로 본다
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
};

// 이 값은 빌드할 때 번들에 고정되므로, 비운 채 빌드하면 화면이 자기 출처로 API 를 불러 조용히 404 가 난다
export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_API_BASE_URL) {
    throw new Error('NEXT_PUBLIC_API_BASE_URL 이 비어 있다 — API 주소(예: https://api.example.com)를 주고 다시 빌드한다');
  }
  return nextConfig;
}
