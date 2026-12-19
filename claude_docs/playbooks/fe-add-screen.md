# Playbook: 프론트 화면 추가

대상: 서버 API 를 소비하는 화면 한 벌(목록·상세·폼) 추가.

사전: `conventions/frontend.md`, `project.md`, `contracts.md`. 인증이 걸린 화면이면 `decisions/0001-fe-screen-layer-location.md`·`0002-fe-list-state-location.md`·`0007-ui-route-permission-public-decl.md`.

## 이 문서에 없는 것

`fe-check.sh` 가 **기계로 잡는 것은 여기 적지 않는다.** 체크리스트 한 줄로 두면 바쁠 때 조용히 건너뛰기 때문이다. 그래서 스크립트로 옮겼다.

| 스크립트가 잡는다 | 이 문서가 다룬다 |
|---|---|
| 계층 위반·경로 문자열·쿼리 키 | **무엇을 만들지 말지** |
| `contracts.md` 소비 등록 | 서버가 실제로 주는가 |
| 권한 규칙 등록 (fail-open) | 메뉴 ID 를 모를 때 어떻게 하는가 |
| 시각 필드 타입 | 시각 필드를 **어떤 포맷으로 보내는가** |

## 체크리스트

0. **디자인 규격을 먼저 확정한다 (ADR 0021)**
   - 소스는 `project.md` 의 `## 디자인 소스` 절에 있다 — 없으면 `/link-design <URL>` 로
     등록하고 시작한다. **"어느 피그마인가"를 매번 다시 묻지 않는 자리다**
   - 확정할 것: 토큰(색·radius·간격)·타이포 스케일·상태 변형(빈 목록·로딩·에러)·
     컴포넌트 사용. 피그마 MCP 가 붙어 있으면 `get_design_context`·`get_variable_defs`,
     없으면 **사람이 규격을 붙여넣는다** — 도구가 없다고 흐름이 끊기지 않는다
   - **추출은 메인 단계에서 끝낸다.** 로스터 서브에이전트는 도구 목록이 고정이라
     MCP 를 못 부른다 — 규격은 **확정 텍스트로 하달한다**. "피그마 보고 만들어라"는
     지시는 구조적으로 이행 불가다
   - 에셋(SVG·이미지)은 `public/design/` 에 **받아서 커밋한다.** 피그마 에셋 URL 은
     만료된다(실측 7일) — 원격 URL 을 코드에 박으면 나중에 조용히 깨진다
   - **디자인이 없으면 "없다"고 적고 진행한다.** 추측한 간격·색은 지어낸 값과 같은
     부류다 (6번과 같은 선). 대조는 사람 몫이고 `e2e-check` 가 대신하지 않는다 (ADR 0016)
   - **근거가 어긋나면 축으로 가른다 (ADR 0026).** 동작(요소 유무·검증·표시 조건·전이)은
     요구사항명세서(스펙) > Figma 프로토타입 > 기존 코드 순이고, 시각(레이아웃·색·간격·타이포·
     변형)은 Figma > Design Token > 기존 코드 > 스펙 순이다 — Figma 값은 같은 값의 토큰으로
     적고, 안 그려진 상태는 토큰 안에서 고른다. 프로토타입에만 있는 버튼·필터는 만들지 않고(7번),
     스펙에만 있는 요소는 만들되 시각은 토큰 안에서 정하고 "디자인 없음(토큰 안에서)"으로 적는다. **시각 축은 재현이다** — Figma 수치를 그대로 옮기고,
     공통 컴포넌트가 Figma 와 다르면 "범위 밖"이 아니라 드리프트다(이번 화면이 쓰면 Figma 에 맞춘다).
     충돌은 `12_design_spec.md` 에 표로
     가른 뒤 하달한다 — 축이 모호하면(표시 순서·빈 목록 문구) 가르지 말고 올린다

1. **서버 계약을 먼저 확정한다.** 어떤 엔드포인트가 실제로 있는지, 응답 필드가 무엇인지.
   - 제공 측이 같은 저장소면 컨트롤러를 읽는다. 다른 저장소면 **물어서 확인한다**
   - 확인되지 않은 연산은 **만들지 않는다.** 없는 엔드포인트를 부르는 버튼은 컴파일·타입체크를 통과하고 처음 눌렀을 때 404/405 로 터진다

2. **서비스 계층은 생성기로 만든다** — `/new-fe-domain <앱> <도메인> --fields=… --ops=…`
   - `--ops` 에 **1에서 확인한 연산만** 넣는다
   - 서버가 채우는 필드(`registerDtm`, PK 등)는 `--readonly` 로 뺀다. 요청 타입에 남으면 폼이 그 값을 요구한다
   - 생성기가 `query-key-factory` 와 `contracts.md` 등록까지 한다. **손으로 만들면 그 둘이 빠진다**

3. **화면을 만든다** — `app/{route}/_components/`, back-office 4단 구조 (ADR 0001·0015,
   상세는 `conventions/frontend.md` 화면 계층 절)
   - `page.tsx` — 라우트 껍데기 (서버 컴포넌트). content 를 감싸는 것 외에 로직을 두지 않는다
   - `{화면}-content.tsx` — `'use client'`. 페이지 상태·권한 판정·핸들러.
     데이터 페칭 부분을 **`AsyncBoundary` 로 감싼다**
   - `{화면}-list-content.tsx` — 데이터 페칭. 쿼리 훅을 부르고 결과를 뷰 props 로 옮긴다
   - `{화면}-list-view.tsx` — 순수 UI. props 만 받는다 (`{화면}-list-columns.tsx` 는 목록이면)
   - 라우트 로컬 `types.ts` 에 그 라우트의 props 인터페이스 전부, `constants.ts` 에
     화면 전용 문구·기본값을 둔다
   - 가르는 기준: **뷰는 서버·스토어를 모른다.** 그래야 Storybook 과 테스트에서 props 만으로
     세울 수 있다
   - SVG 아이콘이 걸리면 **발견 즉시 옮기지 말고 기존 패턴부터 검색한다** — 컴포넌트
     import 방식·`icons/` 구조·SVGR 설정. 있으면 반드시 재사용, 없으면 UI 아이콘은
     SVG React 컴포넌트로 만든다 (`conventions/frontend.md` SVG 아이콘 절 —
     `currentColor` 치환·`SVGProps` spread). **UI 아이콘에 `<img src="*.svg">` 금지**
   - **컴포넌트는 디자인 시스템부터 검색한다 (ADR 0026)** — `packages/ui` → `components/ui/`
     → `components/common/` 순. 같은 역할이 있으면 쓰고 변형은 props·variant 로 넓힌다.
     새로 만드는 것은 "디자인 시스템에 없음"을 근거와 함께 보고에 남길 때만이고, 자리는
     화면 하나면 라우트 로컬, 둘 이상이면 `components/common/` 이다 (ADR 0001)
   - **Code Connect 매핑이 있으면 그것이 답이다 (ADR 0028)** — 놓기 전에 `**/*.figma.ts` 헤더의
     `component=` 를 검색한다(`12_design_spec.md` 컴포넌트 매핑 표가 그 요약). 공통 컴포넌트를
     새로 만들고 대응 Figma 컴포넌트가 있으면 `.figma.ts` 를 **함께** 만든다:
     ```bash
     bash .claude/skills/link-component/scripts/link-component.sh <프로젝트> <피그마-노드-URL> <소스 경로>
     ```
     본문(속성 ↔ props)은 `12_design_spec.md` 의 "Figma 컴포넌트 속성" 표로 채운다 — 골격(TODO)
     그대로 두면 `code-connect-check` 가 잡는다. 발행은 사람 요청 시
   - 스토리북이 설치된 프로젝트면 뷰 옆에 `{화면}-view.stories.tsx` 를 함께 만든다 —
     모양은 `conventions/frontend.md` 스토리 절 (대상은 뷰만·표본은 services 타입으로·
     상태 변형을 남긴다). 미설치 프로젝트는 만들지 않는다
   - 단순 화면(조회 하나)은 content 하나가 상태와 페칭을 겸해도 된다 — 뷰 분리만은 생략하지 않는다
   - `useSuspenseQuery` 의 전제는 **프리렌더에서 쿼리가 돌지 않는 배선**이다
     (클라이언트 가드 또는 서버 프리페치 — `conventions/frontend.md` 스택 표). 배선도
     `AsyncBoundary` 도 없는 프로젝트는 `useQuery` 폴백이고, 배선 없는 습관용
     `<Suspense>` 는 빈 껍데기다 — 감싸지 않는다
   - **렌더 실패 경계는 화면 단위 의무가 아니다** — 앱 차원 결정이고, App Router 의
     정규 형태는 라우트 그룹의 `error.tsx` 다 (없으면 Next 기본 global-error 가
     `<html>` 을 통째로 교체해 앱 셸·캐시가 날아간다). `AsyncBoundary` 의 ErrorBoundary 는
     페칭 실패의 화면 내 경계이고, 이것과 별개다

4. **문구의 자리 셋.** 화면에 흩으면 같은 말이 여러 철자로 갈린다.
   - 도메인 의미(상태 라벨·뱃지 클래스) → `services/{도메인}/constants.ts`
   - 화면 전용 문구(제목·설명·버튼 라벨) → 라우트 로컬 `constants.ts`
   - 앱 전역 공통 문구 → `constants/messages.ts` (화면 둘 이상이 공유할 때 만든다)

5. **등록 3곳.** 셋 다 빠뜨려도 화면은 정상 동작한다.

   | 곳 | 빠뜨리면 |
   |---|---|
   | `constants/routes.ts` (`ROUTES`) | 경로 문자열이 화면에 흩어진다 — 파일이 없으면 만들고 기존 라우트도 함께 등재한다 (하나만 있는 SSOT 는 SSOT 가 아니다) |
   | 사이드바 메뉴 | 화면은 있는데 들어갈 길이 없다 — 네비게이션이 아직 없는 프로젝트는 생길 때 소급 등록 |
   | `features/auth/route-permission.ts` | **권한 검사 없이 열린다** |

   메뉴 ID(`ADMIN_MENU_ID`)는 **서버가 내려주는 권한 맵의 키다.** 모르면 지어내지 않는다 — 6번을 따른다. 권한을 걸지 않는 것이 **결정된 의도**라면 `PUBLIC` 으로 등록한다 (ADR 0007 — 미등록 fail-open 과 공개 선언은 다르다).

6. **모르는 값은 비워두고 넘긴다.** 지어낸 값은 없느니만 못하다.
   - 메뉴 ID 를 모르면 등록하지 않은 채 "이 화면은 지금 권한 검사 없이 열려 있다"를 명시해 담당에게 넘긴다. 이때 `fe-check` 의 미등록 FAIL 이 남는데, **그 실패가 정상 상태다** (ADR 0007) — "권한 결정이 아직 없다"는 정확한 신호라서, 지우는 게 아니라 해소한다(ID 수령 → 등록 / 공개 결정 → `PUBLIC`). 임의 번호·주석 등록으로 실패를 지우는 것이 결함이다
   - 업무 규칙(값 범위, 필수 조합)을 서버 DTO 없이 추측해 넣지 않는다. `discountRate` 가 퍼센트처럼 보여도 0~100 인지는 서버가 안다
   - 동적 세그먼트(`[couponId]`) 검증도 같다 — **기술 방어만** 한다(숫자 변환 실패 → `notFound()`, 안 막으면 `/v1/…/NaN` 을 서버에 쏜다). 값 범위(양수 등)는 업무 규칙이라 서버가 판정한다 — `id <= 0` 가드는 서버가 0 을 쓰는 순간 실재 데이터를 묻지도 않고 404 로 만든다 (front-dev-team 첫 완주에서 감사가 잡은 부류)
   - 시각 필드의 **전선 포맷**은 계약이다. `<input type="datetime-local">` 값과 `toISOString()` 은 다른 문자열이고, 서버가 어느 쪽을 파싱하는지는 실호출로만 안다. 확인 못 했으면 **추측이라고 적는다**

7. **없는 것을 UI 로 노출하지 않는다.**
   - 서버가 `page`/`perPage` 만 받는데 검색·필터 입력을 만들면, 사용자는 검색했다고 믿고 서버는 무시한다
   - `--ops` 에 `delete` 가 없으면 삭제 버튼도 없다

8. **목록 상태는 컴포넌트 로컬** (ADR 0002). URL 에 올리지 않는다.

9. **검증한다.**
   ```bash
   bash .claude/skills/frontend-verify/scripts/fe-check.sh <프로젝트> [--app=<앱>]
   ```
   - 종료 코드 `1`(결함) 과 `2`(환경 문제)를 구분해 보고한다
   - **SKIP 을 통과로 세지 않는다**
   - 타입체크 통과 ≠ 계약 일치. `types.ts` 는 손으로 쓴 선언이라 서버가 그 모양을 주는지는 실호출로만 확인된다
   - **백엔드를 띄울 수 있으면 실호출까지 한다** — 손으로 curl 치지 않는다:
     ```bash
     bash .claude/skills/contract-check/scripts/contract-check.sh <프로젝트>
     ```
     통과(0)면 근거로 적고, 미실행(2)이면 그 사유가 곧 "계약 미확인"의 내용이다
   - **Playwright 배선이 있으면 화면 실기동까지 판정한다** (ADR 0016) — 하이드레이션
     오류·클라이언트 예외·빈 렌더는 위 둘이 전부 통과한 채로 브라우저에서만 드러난다:
     ```bash
     bash .claude/skills/e2e-check/scripts/e2e-check.sh <프로젝트>
     ```
     새 화면이 동적 라우트(`[id]`)면 스모크가 SKIP 으로 남긴다 — `e2e/{여정}.spec.ts`
     가 그 자리다 (`conventions/frontend.md` E2E 절). 미배선 프로젝트는 미실행(2)이고,
     그때 화면 확인은 사람 육안 몫으로 명시한다.
     **스펙 §3 이 `e2e/*.spec.ts` 를 검증 수단으로 이름 붙였으면 그 파일을 이 슬라이스에서 만든다**
     — 수단 파일 없이는 수용 기준이 미판정이고 스펙은 `구현됨` 에 못 오른다(E2E 절 "스펙 수단" 행)
   - **화면은 Figma 와 대조하고서야 완료다 (ADR 0027)**: 서버를 띄운 채(`e2e-check --keep`
     또는 dev 서버) **Figma 프레임과 같은 viewport** 로 스크린샷을 만들어 `_workspace/design-ref/`
     의 참조와 나란히 읽어 비교한다. 참조가 있으면 스크립트가 붙여 주는 `.compare.png` 한 장을
     읽는다 (viewport 는 `12_design_spec.md` 의 프레임 크기 — 지어내지 않는다):
     ```bash
     bash .claude/skills/e2e-check/scripts/render-shot.sh <프로젝트> --route=<경로>@<WxH>
     ```
     차이는 layout → container → position → spacing → typography → color/border/shadow →
     icon/image → pixel 순으로 고치고 다시 찍는다. **비교 없이 완료라 적지 않는다** — 참조·배선이
     없으면 "대조 미실행 + 사유"(배선만 없으면 "수동 대조")다. 결과는 구현 보고 `## Figma 대조`
     절에. 최종 육안은 사람이다

## Do not

- 서버 응답 필드명을 화면 사정으로 개명하지 않는다 (`glossary.md`)
- 서버 데이터를 Zustand 에 복사하지 않는다. 무효화 시점이 둘이 되고 낡은 값이 보이기 때문이다
- 확인되지 않은 엔드포인트·업무 규칙·메뉴 ID 를 추측해 채우지 않는다
- `contracts.md`·`glossary.md`·`project.md` 를 직접 고치지 않는다 — 각각 담당이 있다. 고쳐야 하면 요청한다
- Figma 에만 있는 요소를 "디자인에 있으니까" 만들지 않는다 — 동작의 근거는 스펙이다 (ADR 0026)
- 디자인 시스템을 검색하지 않고 컴포넌트를 새로 만들지 않는다. 같은 역할이 두 벌이 되기 때문이다 (ADR 0026)
- Figma 에서 확인되는 값을 두고 임의의 CSS 값을 만들지 않는다 — spacing·typography "개선", 색 변경, 재배치, container 폭 변경, 반응형 추측, 아이콘 교체, 단순화·현대화 전부 (ADR 0027)
- 스크린샷 대조 없이 화면을 "완료"로 보고하지 않는다 — viewport 도 지어내지 않는다 (ADR 0027)
