# 0035. Server Action 을 기본 통로로 쓰지 않는다 — API 계층의 SSOT 는 Spring REST

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-09-03 |
| 관련 | `conventions/frontend.md` Server Action 절·모듈 경계 표, `contracts.md`, ADR 0015 |

## 맥락

Next.js App Router 는 Server Action(`'use server'`)으로 서버 실행 함수를 화면에서 직접
부를 수 있다. 그러나 이 하네스의 백엔드는 Spring Boot REST API 가 SSOT API 계층이고,
프론트 규약(화면 → 쿼리 훅 → 서비스 함수 → `httpClient`)·계약 장부(`contracts.md` —
계약이 박히는 곳은 `services/*/constants.ts`·`types.ts` 둘뿐)·판정기(`contract-check`
실호출 대조·`fe-check` 계층 판정) 전부가 그 REST 경로를 전제한다. Server Action 이
조회·변경의 통로로 섞이면 같은 데이터가 두 계층(REST + RSC 액션 프로토콜)으로 흐르고,
액션 쪽 절반은 계약 판정·소비자 등록 밖에 남는다. 요청자가 조직 정책 문서(Next.js
Server Action 사용 정책)로 기본 금지를 지시했다 (2026-09-03).

## 결정

1. **Server Action 은 기본적으로 쓰지 않는다.** 조회·변경·인증 어느 것도 Server Action
   을 기본 통로로 삼지 않으며, Spring REST API 를 우회하거나 중복 구현하지 않는다.
2. **조회** — Server Component 는 Spring REST API 직호출, Client Component 는 TanStack
   Query. **변경**(POST/PUT/PATCH/DELETE) — `useMutation` → 서비스 함수 → REST.
3. **인증** — JWT 발급·검증·갱신·권한 처리는 Spring Security 기준이다. Server Action 을
   기본 인증 계층으로 쓰지 않는다.
4. ~~**BFF 가 필요하면 Route Handler 를 우선 검토한다.**~~ **ADR 0043 이 대체
   (2026-09-09)**: Route Handler 도 전면 금지다 — BFF 자체를 두지 않는다.
5. **예외** — Next.js 서버 기능과 강하게 결합해야 하는 명확한 사유가 있을 때만, 구현
   전에 그 사유를 명시하고 쓴다. 판단 질문은 하나다: "이 로직이 Next.js 서버에서
   실행되어야 하는 명확한 이유가 있는가." 사유 없는 `'use server'` 는 결함이다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| Server Action 을 기본 뮤테이션 통로로 (Next 공식 권장 흐름) | Spring REST 를 단순 중계하는 중복 계층이 된다. 계약이 `types.ts`·`contracts.md` 밖(액션 시그니처)으로 새서 `contract-check` 가 못 보고, 백엔드 변경 통지 시 전수 확인 지점(도메인당 두 파일)이 무너진다 |
| 전면 금지 (예외 없음) | Next 서버 기능과 강결합하는 부류가 실재한다 (back-office `shared/server` 실측). 예외를 "사유 명시 의무"로 좁히는 것으로 충분하고, 전면 금지는 그 실재를 규약 밖으로 밀어낸다 |
| BFF 필요 시 Server Action 으로 | Route Handler 는 HTTP 계약(경로·메서드·상태 코드)으로 남아 관측·캐시·판정이 가능하지만, Server Action 은 RSC 프로토콜에 묻혀 계약 경계가 보이지 않는다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (문서만) | 문서 2곳 수정 |
| Server Action 코드가 쌓인 후 | 액션마다 서비스 함수·훅·REST 엔드포인트로 재배선하고 `contracts.md` 소비 등록을 소급 — 액션 수에 비례한다 |

## 결과

- 반영할 문서: `conventions/frontend.md` (Server Action 절 신설 + 모듈 경계 표 `shared/server` 칸 단서)
- 이 결정 때문에 **할 수 없게 된 것**: 사유 명시 없는 `'use server'` / REST 단순 중계 목적의 Server Action / Server Action 기반 기본 인증 계층
- 이 결정이 **미루는 것**: 기계 판정 (`fe-check` 의 `'use server'` 검출 — 아래 미확정)

## 확정하지 않은 것

- **예외 선언 형식과 기계 판정** — 예외 사유를 어디에 어떻게 적는가(코드 주석 마커 vs
  구현 보고)가 실사용에서 안정된 뒤에야 `fe-check` 가 "사유 없는 `'use server'`" 를 기계로
  가를 수 있다. 지금은 감사(`convention-audit`)의 판정이다. 첫 예외 실사례가 실측이다.
- **기존 back-office `shared/server` 액션의 소급 여부** — 실측 관례라 소급하지 않는다
  (기존 단수 라우트를 소급하지 않는 것과 같은 선). 신규부터 적용한다.
