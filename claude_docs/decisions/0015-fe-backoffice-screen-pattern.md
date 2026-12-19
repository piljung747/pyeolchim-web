# 0015. 프론트 화면·훅 컨벤션을 back-office 실측으로 갱신한다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-08-16 |
| 관련 | `conventions/frontend.md`, `playbooks/fe-add-screen.md`, ADR 0001·0002·0007 |

## 맥락

요청자가 "프론트 개발은 `mnalist-web/apps/back-office` 개발방식을 따르라" 고 지시했다.

이 저장소의 프론트 규약은 애초에 mnalist-web 에서 뽑았지만(`conventions/frontend.md` 첫 줄),
그 후 back-office 가 규약보다 앞서 발전했다. 2026-08-16 실측으로 확인한 격차 넷:

| 축 | back-office 실측 | 갱신 전 규약 |
|---|---|---|
| 화면 구조 | **4단**: `page.tsx`(서버, 껍데기) → `{화면}-content.tsx`(상태·권한, `AsyncBoundary` 래핑) → `{화면}-list-content.tsx`(데이터 페칭) → `{화면}-view.tsx`(순수 UI) + 라우트 로컬 `types.ts`·`constants.ts` | content/view 2단만. 바깥 content·라우트 로컬 파일 규칙 없음 |
| 서버 상태 | 전 화면 `useSuspenseQuery` + `AsyncBoundary`(Suspense+ErrorBoundary). `useQuery` 사용처 0 | `useQuery` 기본, `useSuspenseQuery` 는 서버 프리페치 배선 전제 |
| 읽기 훅 래퍼 | 전 도메인 래퍼 있음 — `useAdminAccounts = () => useSuspenseQuery(옵션)` 한 줄 + 옵션 export 병행 | "기본은 만들지 않는다" |
| 라우트 경로 | 리소스 **복수형** (`/admins`, `/admins/new`, `/admins/[adminId]`) | 도메인 물리명 **단수** (`/coupon`) |

제약: ①규약을 갈아끼우면 이 규약으로 이미 만든 화면(단수 라우트·useQuery)이 위반이 된다
②`useSuspenseQuery` 를 무조건 표준으로 하면 스캐폴딩 단일 앱에서 `next build` 프리렌더가
서버에서 fetch 를 시도해 깨진다 — **실측된 결함**이라 되살릴 수 없다 ③FE 생성기
(`add-fe-domain.sh`)·스캐폴딩(`scaffold-fe.sh`)의 생성물 변경은 셀프테스트 재설계가 걸린
별개 작업이다.

## 결정

**back-office 실측을 프론트 규약의 표준으로 갱신한다.** 네 축 전부:

1. **화면 4단 구조** — page(껍데기) → content(상태·권한·`AsyncBoundary`) →
   {부분}-content(데이터) → view(순수 UI). props 인터페이스는 라우트 로컬 `types.ts`,
   화면 전용 문구·기본값은 라우트 로컬 `constants.ts`. 스토리는 뷰 옆
   `.stories.tsx`(**스토리북이 설치된 프로젝트만**).
2. **`useSuspenseQuery` 표준, 단 전제 조건부** — 프리렌더에서 쿼리가 돌지 않는 배선
   (back-office: 클라이언트 `AuthGuard` 가 하이드레이션 전 화면을 세우지 않는다 — 또는
   서버 프리페치+`HydrationBoundary`)이 있어야 한다. 배선 없는 바닥은 `useQuery` 폴백 —
   기존 실측 경고를 뒤집는 게 아니라 **조건으로 좁힌다**.
3. **읽기 훅 래퍼를 만든다** — `use-{domain}-queries.ts` 에 한 줄 래퍼. 옵션 export 는
   그대로 남긴다(prefetch·invalidate 통로 — 이 절반은 기존 규칙 유지).
4. **새 라우트 경로는 리소스 복수형** — `/admins`, 등록 화면 `/admins/new`, 상세
   `/admins/[adminId]`. 동적 세그먼트는 계약 필드명 그대로(기존 규칙 유지).
   **기존 단수 라우트는 소급하지 않는다** — 이미 공유된 URL 을 깨뜨린다.

생성기·스캐폴딩은 이 ADR 범위 밖이다(제약 ③). 생성기가 만드는
`{domain}ListQueryOptions`·mutation 훅은 `useQuery`·`useSuspenseQuery` 어느 쪽과도
호환이라 생성물이 새 규약과 어긋나지 않는다 — 래퍼는 화면 작업에서 얹는다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 규약을 두 벌로 (back-office 방식 / 스캐폴딩 방식) | 중복 문서는 반드시 한쪽이 낡는다(셸↔Python 사본에서 실측). 한 벌에 조건을 적는 쪽이 싸다 |
| `useSuspenseQuery` 를 무조건 표준으로 | 배선 없는 단일 앱에서 `next build` 가 깨지는 것이 실측돼 있다. 실측을 뒤집으려면 반증이 필요한데 없다 |
| 기존 단수 라우트도 복수형으로 소급 | 이미 공유된 링크가 깨진다. ADR 0002 의 URL 이행 비대칭과 같은 저울 — 앞으로만 적용한다 |
| 생성기·스캐폴딩을 함께 갱신 | 생성물 변경은 selftest-commands FE 케이스·변이 확인까지 걸린 별개 작업량. 규약 갱신과 묶으면 되돌림 단위가 커진다. 후속으로 미룬다 |
| 스토리북을 표준 요구로 | 스캐폴딩은 스토리북을 만들지 않고(의도), 미설치 프로젝트에 `.stories.tsx` 를 지시하면 없는 도구를 지시하는 것이다("없는 명령을 지시하지 않는다" 와 같은 선) |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (문서만 갱신) | `conventions/frontend.md`·`playbooks/fe-add-screen.md` 되돌림 — 싸다 |
| 새 규약으로 화면이 쌓인 후 | 화면 구조·라우트 경로가 코드에 박힌다. 라우트는 공유 URL 이라 사실상 비가역 |

## 결과

- 반영한 문서: `conventions/frontend.md`(스택 표·모듈 경계·화면 계층 절 신설·네이밍),
  `playbooks/fe-add-screen.md`(3·4번 항목)
- 할 수 없게 된 것: 새 화면을 content/view 2단으로만 만드는 것, 새 라우트를 단수로 파는 것
- 미루는 것: 생성기·스캐폴딩의 back-office 정렬(AsyncBoundary 템플릿 동봉 포함) —
  실사례가 생기면 별도 작업으로

## 확정하지 않은 것

- 스캐폴딩에 `AsyncBoundary`+가드 배선을 동봉해 신규 프로젝트가 처음부터
  `useSuspenseQuery` 를 쓰게 할지 — 스캐폴딩 산출물로 실제 화면을 만든 완주가 한 번 더
  쌓이면 재검토한다
- `constants/messages.ts`(앱 전역 문구) 신설 시점 — 화면 둘 이상이 같은 문구를 공유하는
  실사례가 생기면 그때 만든다 (back-office 는 인증·플레이스홀더 문구가 그 사례였다)
