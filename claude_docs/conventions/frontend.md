# 프론트엔드 (React + TanStack Query)

부모 인덱스: `claude_docs/conventions.md`

`mnalist-web` 의 실제 구조에서 뽑았다. **코드가 SSOT다** — 이 문서와 코드가 다르면 코드를 보고 이 문서를 고친다.

## 스택

> **표의 값은 mnalist-web 실측이다. 이 프로젝트의 실태는 `project.md` §4(레이아웃)·
> §7(기술 스택)이 우선한다** — 스캐폴딩으로 만든 단일 앱은 아래 표와 여러 축이
> 다르다(폼 라이브러리·스타일·모노레포 없음). 표에 있다고 설치돼 있다고 가정하면
> 빌드가 깨진다 (FE 2차 완주 실측).

| 축 | 채택 |
|---|---|
| 렌더링 | React 19 + Next.js App Router (`app/` 라우트 그룹) |
| 서버 상태 | **TanStack Query v5** — `queryOptions` + `useSuspenseQuery`(back-office 표준, ADR 0015) / `useMutation`. 전제는 **프리렌더에서 쿼리가 돌지 않는 배선**이다 — back-office 는 클라이언트 `AuthGuard` 가 하이드레이션 전 화면을 세우지 않아 안전하고, 서버 프리페치+`HydrationBoundary` 도 같은 값이다. 그 배선이 없는 바닥(스캐폴딩 기본: 프리페치·가드 없음)에서 쓰면 `next build` 프리렌더가 서버에서 fetch 를 시도해 깨진다 (실측) — 이때는 `useQuery` 폴백 |
| 클라이언트 상태 | **Zustand** — 서버에서 온 것을 여기 복사하지 않는다 (미설치 프로젝트는 도입 전까지 로컬 state) |
| 읽기 쿼리 훅 래퍼 | **만든다** (back-office 방식, ADR 0015) — `use-{domain}-queries.ts` 에 한 줄 래퍼(`useAdminAccounts = (params?) => useSuspenseQuery(adminAccountsQueryOptions(params))`). content 는 래퍼를 부른다. 래퍼가 있어도 **옵션 export 는 남긴다** (prefetch·invalidate 통로). 생성기는 옵션·mutation 까지만 만든다 — 래퍼는 화면 작업에서 얹는다 |
| 폼 | **zod** (스키마는 `services/{domain}/schema.ts` 한 곳). react-hook-form 은 설치된 프로젝트만 — 없으면 `useState` + zod 로 충분하고, 뷰를 폼 라이브러리와 분리해 두면 도입 시 content 만 바뀐다. 조회한 서버 값을 편집 폼에 넣는 방식은 아래 `## 편집 폼 — 서버 값 반영` 절 |
| 스타일 | `project.md` §7 을 따른다 (mnalist-web: Tailwind v4. 미설치면 class 를 지어내지 않는다). 신규 생성은 `/new-fe-project` 의 shadcn 옵트인이 배선(globals.css 토큰·`components.json`·`lib/utils.ts` cn)을 깐다 — 컴포넌트는 `npx shadcn add` 로 `components/ui/` 에 |
| 레이아웃 | `project.md` §4 를 따른다 — 모노레포(Turborepo, `apps/*` + `packages/*`, yarn workspaces) 또는 단일 앱(루트가 곧 앱, npm) |

## 모듈 경계

> **레이아웃이 셋이다.** 아래 표는 모노레포 기준이다. 단일 앱 프로젝트(`apps/` 가
> 없고 루트가 곧 앱)에서는 **`apps/{app}/` 접두를 떼고 읽는다** — `services/{domain}/`,
> `hooks/queries/{domain}/`, `shared/` 는 그대로고 `packages/*` 만 해당 없음이다.
> 단일 앱의 변형으로 **`src/ 접두`**(코드 트리 전체가 `src/` 아래에 있는 구조로, 기존 실프로젝트에
> 흔하다)가 있다. 이때는 접두를 `src/` 로 바꿔 읽고, 계층도 `src/` 안에 둔다
> (루트에 만들면 한 프로젝트의 코드 트리가 둘로 갈린다).
> 어느 쪽인지는 `project.md` §4 가 말한다. 생성기(`add-fe-domain.sh`)와
> 검증기(`fe-check.sh`)도 같은 기준(`apps/` 유무 → `src/` 접두)으로 판정한다.
>
> 이 단서가 없으면 단일 앱 저장소에서는 **표의 경로가 하나도 실재하지 않는다.**
>
> **모노레포의 판정 앱** — 판정기(`fe-check`·`e2e-check`·`contract-check`·`story-check`·`design-check`)와
> `render-shot` 은 `--app=<앱>` 이 없으면 `project.md` 의 `| 기본 앱 | `<앱>` |` 행을 읽고, 그것도 없으면
> 앱이 하나일 때만 그 앱을 쓴다. 앱이 여럿인데 둘 다 없으면 **미실행(2)** 이다 — 알파벳 첫째 앱을 말없이
> 고르면 디자인·스토리가 없는 앱을 판정해 늘 미실행이거나 엉뚱한 앱이 통과로 남는다 (이슈 #192).
> 디자인 도구 둘(`design-check`·`render-shot`)은 디자인 소스 절의 `대상 앱` 을 `기본 앱` 보다 먼저 본다.
> 모노레포의 `render-shot` 은 저장소 루트에서 돌리고, 산출·참조 기본 위치는 루트 `_workspace/` 다.

| 위치 | 역할 |
|---|---|
| `apps/{app}/services/{domain}/` | **API 계층** — 경로·타입·호출 함수·zod 스키마 |
| `apps/{app}/hooks/queries/{domain}/` | TanStack Query 래퍼 (`queryOptions`·`useMutation`) |
| `apps/{app}/app/{route}/_components/` | **화면 계층** — 라우트 옆에 둔다 (ADR 0001) |
| `apps/{app}/features/{feature}/` | **라우트에 매이지 않는 횡단 기능**만 (인증 등). 화면의 기본 위치가 아니다 |
| `apps/{app}/components/common/` | 그 앱 안에서만 공용인 컴포넌트 — **직접 만든 것** (AsyncBoundary 등) |
| `apps/{app}/components/ui/` | **shadcn CLI 관리 영역** (설치 프로젝트만) — `npx shadcn add` 가 넣는다. 직접 만든 공통은 여기가 아니라 `common/` 이다 |
| `apps/{app}/shared/` | 앱 내부 공용 — back-office 세분: `api`(httpClient·봉투 타입) / `lib`(query-client·query-key-factory·utils) / `providers` / `navigation`(사이드바 항목 데이터) / `server`(서버 액션 — **예외만**, 아래 Server Action 절·ADR 0035. `bff` 칸은 없다 — Route Handler·BFF 는 전면 금지다, ADR 0043) 등. 새 공용 코드는 이 중 성격이 맞는 칸에 둔다 |
| `apps/{app}/constants/` | 앱 전역 상수 — 라우트 경로 표(`routes.ts` 의 `ROUTES`) 등. 도메인 상수는 여기가 아니라 `services/{domain}/constants.ts` 다 |
| `packages/ui` | **앱 간** 공용 디자인 시스템 |
| `packages/lib` | **앱 간** 공용 — `create-api-client`, utils |

**컴포넌트에서 `httpClient` 를 직접 부르지 않는다.** 화면 → 쿼리 훅 → 서비스 함수 → `httpClient` 순서다. 건너뛰면 같은 엔드포인트가 여러 곳에서 서로 다른 타입으로 호출된다.

`packages/*` 로 올리는 기준은 **앱이 둘 이상 쓰는가** 하나다. 한 앱만 쓰면 그 앱의 `shared/` 에 둔다.

## Server Action — 기본 쓰지 않는다 (ADR 0035)

**API 계층의 SSOT 는 Spring Boot REST API 다.** Server Action(`'use server'`)을 조회·변경·
인증의 기본 통로로 쓰지 않는다 — Spring REST 를 우회하거나 단순 중계하는 계층을 만들지
않는다. 데이터가 REST 밖으로 흐르면 그 절반은 계약 장부(`contracts.md`)·계약 실측
(`contract-check`) 밖에 남는다.

| 목적 | 통로 |
|---|---|
| 조회 — Server Component | Spring REST API 직호출 |
| 조회 — Client Component | TanStack Query → 서비스 함수 → `httpClient` |
| 변경 (POST/PUT/PATCH/DELETE) | `useMutation` → 서비스 함수 → `httpClient` |
| 인증 (JWT 발급·검증·갱신·권한) | **Spring Security 가 기준** — Server Action 을 기본 인증 계층으로 쓰지 않는다 |
| BFF·Route Handler | **금지** — 아래 Route Handler·BFF 절 (ADR 0043) |
| Server Action | **예외만** — 아래 성립 조건 |

**예외의 성립 조건**: Next.js 서버 기능과 강하게 결합해야 하는 명확한 사유가 있을 때만이다.
쓰기 전에 "이 로직이 Next.js 서버에서 실행되어야 하는 명확한 이유가 있는가"를 묻고, 답을
**구현 전에 사유로 명시**한 뒤에 쓴다 — 사유 없는 `'use server'` 는 결함이다. "Spring REST
API 를 호출하기 위해서"는 답이 아니다(그건 중계다). 기존 실측 관례(back-office
`shared/server`)는 소급하지 않는다 — 신규부터 적용한다.

기계 판정은 아직 없다 — 감사(`convention-audit`)가 판정한다 (ADR 0035 확정하지 않은 것).

## Route Handler·BFF — 쓰지 않는다 (ADR 0043)

**Route Handler(`app/api/**`)는 전면 금지다 — 예외 없음.** Server Action 의 '사유
명시 예외'(위 절) 같은 출구도 두지 않는다. 인증·중계·BFF 어느 목적으로도 만들지
않는다. 브라우저는 백엔드(게이트웨이)를 직호출한다 — 브라우저가 부르는 경로가 곧
백엔드 공개 경로(`/v1/*`)이고, 세션 쿠키의 발급·만료도 BE 몫이다 (아래 인증 경계
절 · `playbooks/add-auth-feature.md` §F).

기획이 BFF 를 정해 두어도 예외가 아니다. 그 충돌의 해소는 이 규약(ADR 0043)을 뒤집는
사람의 결정이지 구현이 아니다. 기계 판정: `fe-check` 가 `app/api/**/route.*` 의
**존재 자체**를 결함으로 잡는다. Server Action 과 달리 파일 실존 판정이라 예외
마커도 없다. 쿠버네티스 헬스체크도 예외가 아니다 — 프로브는 Route Handler 없이
`public/` 정적 파일에 건다 (아래 `쿠버네티스 프로브` 절).

## 쿠버네티스 프로브 — Next 앱 (ADR 0025 추기 · 이슈 #346)

Route Handler 가 금지라 `/api/health` 같은 헬스체크 경로를 만들지 않는다. 대신
`public/` 정적 파일에 `httpGet` 을 거는 것을 기본형으로 한다. 정적 파일 응답도 Next 의
요청 처리 경로(middleware 포함)를 실제로 지나므로, 포트만 보는 `tcpSocket` 과 달리
"Next 가 요청을 받아 응답한다" 까지 확인하면서 화면 렌더링에는 묶이지 않는다.
매니페스트와 middleware 는 대상 저장소의 소유이고, 하네스는 형태만 정한다.

```yaml
readinessProbe:
  httpGet: { path: /healthz.txt, port: 3000 }   # public/healthz.txt · 포트는 Next 리슨 포트
```

```ts
// middleware.ts — 프로브 경로를 matcher 에서 뺀다 (기존 제외 목록에 더한다)
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|healthz.txt).*)'],
};
```

| 형태 | 쓰는 자리 | 조건 |
|---|---|---|
| `httpGet` + `public/` 정적 파일 (기본형, 예: `public/healthz.txt`) | readiness · liveness 를 둔다면 liveness 도 | **middleware `matcher` 에서 그 경로를 반드시 제외한다.** kubelet 요청에는 쿠키도 `x-forwarded-for` 도 없어 인증 리다이렉트·허용 IP 검사에 막힌다. 빠뜨리면 파드가 Ready 가 되지 않아 배포가 멈춘다 |
| `tcpSocket` (대안) | middleware 를 고칠 수 없을 때만 | 없음. 포트가 열렸는지만 보므로 요청 처리가 고장 난 프로세스도 Ready 로 본다 |

정적 파일 프로브를 걸 때 확인할 것 (틀리면 프로브가 404 를 받아 파드가 Ready 가 되지 않는다):

- **`basePath`** — `next.config` 에 `basePath` 가 있으면 프로브 경로에도 붙인다
  (예: `basePath: '/admin'` 이면 `path: /admin/healthz.txt`).
- **standalone 이미지의 `public/`** — `output: 'standalone'` 빌드 결과물에는 `public/` 이
  들어가지 않는다. Dockerfile 이 `public/` 을 이미지에 따로 복사하는지 확인한다.
  지금까지 아이콘이 `app/` 아래에만 있던 앱은 이 복사가 빠져 있을 수 있다.

이 방식도 화면 렌더링 고장(예: 환경변수 누락으로 화면만 깨진 상태)은 잡지 못한다.
확인하는 범위는 "Next 가 요청을 받아 응답한다" 까지다.

쓰지 않는 것:

- `app/favicon.ico`·`app/icon.*` 같은 **메타데이터 라우트** — 정적 파일이 아니라
  앱 라우터가 처리해 기동 직후 첫 요청이 느리다 (#346 실측: `timeoutSeconds: 5` 초과로
  Unhealthy 경고). 탭 아이콘을 옮기거나 지우면 배포가 깨지는데, 매니페스트만 봐서는
  그 이유를 알 수 없다. `public/favicon.ico` 도 프로브로 겸하지 않는다 — 프로브 전용
  파일을 두어 용도를 이름으로 드러낸다.
- 화면 경로(`/` 등) — SSR 과 인증 리다이렉트를 타서 응답이 화면 상태에 묶인다.
- `app/api/**` — 위 절의 전면 금지다.

프로브 타임아웃 경고가 반복되면 경로를 바꾸기 전에 기동 시간을 먼저 본다.
`initialDelaySeconds` 를 실측 기동 시간보다 길게 잡는다.

## services/{domain} — 파일 넷

도메인 하나가 파일 넷으로 고정된다. 이 분리가 **계약 경계를 기계적으로 찾을 수 있게** 해준다.

| 파일 | 담는 것 |
|---|---|
| `constants.ts` | `{도메인}_API` 엔드포인트 경로, 상태 상수·라벨·뱃지 클래스, 목록 기본값 |
| `types.ts` | **서버 응답/요청 타입** — 백엔드 DTO 의 JSON 키를 그대로 미러링 |
| `schema.ts` | zod 스키마 (폼 검증) |
| `index.ts` | 호출 함수 + 배럴 재export |

```ts
// constants.ts — 경로는 여기 한 곳에만 쓴다
export const ADMINS_API = { ACCOUNTS: '/v1/admin/accounts' } as const;

// types.ts — 필드명이 곧 JSON 키다
export interface AdminAccountItem {
  accountId: number; loginId: string; status: AdminAccountStatus;
}

// index.ts — 봉투를 여기서 벗긴다
export const getAdminAccounts = async (params: AdminAccountListParams = {})
  : Promise<PaginatedData<AdminAccountItem>> => {
  const response = await httpClient.get<ApiResponse<PaginatedData<AdminAccountItem>>>(
    ADMINS_API.ACCOUNTS, { params });
  return response.data;
};
```

**경로 문자열을 컴포넌트나 훅에 쓰지 않는다.** `constants.ts` 의 `{도메인}_API` 가 유일한 출처다 — 백엔드가 경로를 바꿨을 때 고칠 곳이 한 군데여야 한다.

**이 규칙과 `fe-check` 경로 리터럴 판정의 범위는 앱 코드(컴포넌트·훅·화면)다** (이슈 #54).
`e2e/`·`__tests__/`·`*.spec.*`·`*.test.*` 는 범위 밖이다 — 판정 재료는 상수를 경유하지
않고 실경로로 실물을 검증하는 자리이고, 상수로 옮기면 상수의 오타가 테스트와 함께
움직여 검증력이 죽는다. Route Handler 는 전면 금지이므로(위 Route Handler·BFF 절,
ADR 0043) 백엔드 경로 리터럴이 허용되는 앱 코드는 없다. `constants.ts` 가 유일한
자리다.

## 응답 봉투

백엔드가 `@DatauApiResponse` 로 감싸서 준다. 프론트는 그 모양을 그대로 안다.

```ts
interface ApiResponse<T> { code: string; message: string; data: T; errors?: FieldErrorDetail[]; }
interface FieldErrorDetail { field: string; reason: string; }
```

`FieldErrorDetail` 은 라이브러리 `ApiResponse.FieldErrorDetail`(공통 jar 실물)의 미러다 —
**이름은 계약 그대로 두되 필드는 부분집합이다.**

**실패 봉투의 필드 지목 축은 `errors[]` 하나다** (이슈 #44) — 봉투 최상위에 `field`
단수 키를 만들지 않는다. 단수 키는 여러 필드가 동시에 틀린 응답을 표현하지 못하고,
소비(`toFieldErrors`)가 두 모양을 다 알아야 해서 축이 둘이 된다. 단일 필드 실패도
원소 하나짜리 `errors[]` 다.

**`rejectedValue` 는 싣지 않는다.** 서버 400 봉투는 `errors[].rejectedValue` 를 함께 주지만
(라이브러리 실측: 비밀번호 필드에서도 입력값이 그대로 온다), 전송 계층(`shared/api/http-client.ts`
의 `toFieldErrors`)이 `field`·`reason` 두 값만 새 객체로 복사해 버린다. 이렇게 담을 타입 경로
자체를 없애 화면·스토어·로그로 원문 입력값이 흘러갈 길을 막는다. 신규 스캐폴딩은 이 배선을
포함하고, 배선이 없는 기존 프로젝트도 `rejectedValue` 를 화면·스토어·로그로 나르지 않는다.

**봉투는 서비스 함수에서 벗긴다.** 훅과 컴포넌트는 `data` 만 본다. `ApiResponse` 를 화면까지 들고 가면 모든 컴포넌트가 `code` 를 알아야 한다.

`code` 는 성공/실패 판정에 쓴다 — HTTP status 만 보지 않는다. 에러코드 대역은 제공 측 `project.md` §5 가 SSOT다.

**목록의 `data` 안쪽 모양은 서버를 따른다** — 두 가지가 있고 섞으면 안 된다:

| 서버 목록 응답 | `data` 모양 | 생성기 |
|---|---|---|
| 평평한 배열 (`List<T>` — 백엔드 생성기 `add-api.sh` 의 기본) | `T[]` | `add-fe-domain.sh` **기본** |
| 페이지네이션 봉투 | `PaginatedData<T>` = `{list, pagination}` + `page/perPage` 쿼리 | `--paginated` |

어긋나면 `response.data.list` 가 `undefined` 로 **목록이 조용히 비는데, 타입체크·빌드·fe-check 전부 통과한다** — 타입은 손으로 쓴 선언이라 계약을 검증하지 않기 때문이다. 그래서 `contracts.md` 소비 행의 비고에 봉투 모양을 함께 적는다 (생성기가 자동으로 적는다). 위 `getAdminAccounts` 예시는 페이지네이션 서버(`--paginated` 부류)의 모양이다.

## 쿼리 키

`shared/lib/query-key-factory.ts` **한 곳**에서 만든다. 훅이나 컴포넌트에서 배열 리터럴을 직접 쓰지 않는다.

```ts
export const queryKeys = {
  admins: {
    all: ['admins'] as const,
    accounts: (page: number, perPage: number) => [...queryKeys.admins.all, 'accounts', { page, perPage }] as const,
    accountsRoot: () => [...queryKeys.admins.all, 'accounts'] as const,   // invalidate 용
  },
};
```

**`*Root()` 를 함께 둔다.** 파라미터가 붙은 키는 invalidate 대상을 특정할 수 없어서, 목록 전체를 무효화할 상위 키가 필요하다. 없으면 등록 후 목록이 갱신되지 않는다.

**키에 넣는 값의 판별 기준 — 응답 내용을 바꾸는 값만 키에 싣는다** (이슈 #51).
서버가 관측용으로만 읽는 값(진입점 `?from=` 부류 — 로그에만 쓰이고 응답이 같다)은
queryFn 클로저로 넘긴다. 키에 실으면 같은 자원이 진입점마다 다른 캐시 항목으로 갈라져
왕복만 는다. 선례 둘: `lang`(계약상 값이 하나라 키에 안 싣는다) · `page`(응답을 바꾸므로
키에 싣는다 — 무한 쿼리는 `pageParam`).

### 조건부 쿼리 — `enabled` 는 캐시를 지우지 않는다 (이슈 #56)

`enabled: false` 는 **다음 요청만** 막고 이미 받아 둔 `data` 를 지우지 않는다
(invalidate 는 remove 가 아니다). 그래서 **조건이 서버 응답 본문에서 오는 쿼리는 호출
게이트(`enabled`)만으로 부족하다** — 낙관적 업데이트로 조건이 뒤집히는 프레임에 캐시
값이 살아남아, 조건이 사라진 자리에 값만 남는다 (같은 저장소 재발 실측 0010→0014:
별점 뱃지가 사라진 프레임에 "별점 없는 근거" 문장이 남았다).

**렌더 게이트를 따로 건다:**

```ts
const query = useQuery({ ...opts, enabled: isRequestable });
const data = isRequestable ? query.data : undefined;   // 렌더 게이트 — 캐시 수명 > 조건 수명
```

tsc·fe-check·첫 렌더 e2e 전부가 이 부류를 못 본다(전이 프레임의 상태라서다) —
규약과 감사가 유일한 방어선이다.

## 화면 계층 — back-office 4단 구조 (ADR 0015)

화면 한 벌은 `app/{route}/_components/` (ADR 0001) 에 이렇게 갈라 둔다.
back-office 의 전 화면이 이 모양이고, 가르는 기준은 **뷰는 서버·스토어를 모른다**다.

| 파일 | 역할 | 아는 것 |
|---|---|---|
| `page.tsx` | 라우트 껍데기 (서버 컴포넌트) — content 를 감싸는 것 외 로직 없음 | content 뿐 |
| `_components/{화면}-content.tsx` | `'use client'`. 페이지 상태(`useState`)·권한 판정(`hasPermission`)·핸들러. 데이터 페칭 부분을 **`AsyncBoundary` 로 감싼다** | 스토어·라우팅 |
| `_components/{화면}-list-content.tsx` | 데이터 페칭 — 쿼리 훅을 부르고 결과를 뷰 props 로 옮긴다. `AsyncBoundary` 안쪽이라 로딩·에러 분기가 없다 | 쿼리 훅 |
| `_components/{화면}-view.tsx` / `{화면}-list-view.tsx` | 순수 UI — props 만 받는다. 파일 상단 `const styles = { root: cn(…) }` 객체로 클래스를 모은다 | props 뿐 |
| `types.ts` (라우트 로컬) | 그 라우트의 **모든 props 인터페이스** (`{화면}ViewProps`·`{화면}ListContentProps` …) | — |
| `constants.ts` (라우트 로컬) | 화면 전용 문구(제목·설명·버튼 라벨)·기본값 | — |
| `_components/{화면}-view.stories.tsx` | 뷰 스토리 — **스토리북이 설치된 프로젝트만** (아래 스토리 절) | 뷰 |

- `AsyncBoundary` 는 `components/common/async-boundary/` 의 Suspense+ErrorBoundary 조합이다.
  없는 프로젝트에서 `useSuspenseQuery` 를 쓰려면 먼저 만든다 — 배선 없이 감싸는 습관용
  `<Suspense>` 는 여전히 금지다 (`playbooks/fe-add-screen.md`)
- **실물 관례가 이미 다르면 그것을 먼저 본다.** 스캐폴딩으로 만든 단일 앱은 뷰가 전부 단일 클라이언트
  컴포넌트(content+view 미분리)인 경우가 있다(moviepedia2 실측 10/10). 이때 새 화면 하나만 4단으로
  만들면 한 저장소에 두 관례가 생긴다 — 기존 관례를 따르되 **뷰가 서버·스토어를 모른다**는 경계만은
  지키고, 4단 전환은 `context.md` Open questions 에 올려 팀이 정한다 (한 화면에서 조용히 시작하지 않는다)
- **동적 라우트(`requireSession`·`searchParams` 를 읽는 서버 컴포넌트)의 뒤로가기 스크롤 복원은 Next 기본
  복원에 기대지 못한다** — popstate 시 RSC 재요청이 끝나기 전 높이가 없어 0 으로 고정된다(실측). 목록 화면은
  쿼리 키 단위 `sessionStorage` 저장(클릭 캡처·`pagehide`)·캐시 데이터로 첫 렌더 뒤 1회 복원 훅을 라우트 로컬에
  둔다. 둘째 화면이 쓰면 `components/common/` 이 아니라 `hooks/` 로 승격한다 (UI 가 아니다)
- 단순 화면(조회 하나)은 `{화면}-content.tsx` 하나가 상태와 페칭을 겸해도 된다 —
  4단은 상한이 아니라 **역할 분리의 기본형**이다. 뷰 분리만은 생략하지 않는다
- 문구의 자리 셋: 도메인 의미(상태 라벨·뱃지)는 `services/{domain}/constants.ts`,
  화면 전용 문구는 라우트 로컬 `constants.ts`, 앱 전역 공통 문구는 `constants/messages.ts`

## 구현 근거의 우선순위 — 무엇을 만드는가 (ADR 0026)

화면 앞에 놓이는 근거는 넷이다 — 요구사항명세서·Figma·디자인 토큰·기존 코드, 그리고 컴포넌트
차원의 디자인 시스템. **어느 쪽을 따르는가를 축으로 가른다.** 축이 없으면 어느 쪽을 골라도
"근거 있음"이라 감사가 잡지 못하고, 실행마다 답이 갈린다.

| 축 | 우선순위 | 뜻 |
|---|---|---|
| **UI 외형** (어떻게 보이는가) | **Figma > Design Token > 기존 코드 > 요구사항명세서** | 레이아웃·간격·크기·radius·색·타이포·컴포넌트 변형·아이콘·상태의 **모양**. Figma 에 그려진 것은 그 수치가 답이고(**재현이지 재설계가 아니다** — "비슷하게"·"관례대로"는 재현이 아니다), 그려지지 않은 요소·상태는 프로젝트 **디자인 토큰** 안에서 고르고, 토큰이 없는 값은 인접 화면의 기존 코드를 따르고, 셋 다 침묵할 때만 스펙의 문구("붉게 강조" 등)를 시각으로 옮긴다 |
| **기능·동작** (무엇을 하는가) | **요구사항명세서 > Figma 프로토타입 > 기존 코드** | 요소의 존재 여부·검증 규칙·표시 조건·상태 전이·버튼이 하는 일·권한·데이터 규칙 |
| **컴포넌트 구현** (무엇으로 그리는가) | **기존 디자인 시스템 컴포넌트 > 신규 구현** | `packages/ui`(모노레포) → `components/ui/`(shadcn 옵트인) → `components/common/`(직접 만든 공통) 순으로 **먼저 검색한다** |
| **충돌** (Figma ≠ 요구사항명세서) | **시각적 표현은 Figma, 기능·업무 로직은 요구사항명세서** | 위 두 축의 교차 규칙 — 같은 항목을 두 문서가 다르게 말하면 UI 외형 축은 Figma 가, 기능·동작 축은 스펙이 이긴다 |

**디자인 토큰의 실체**는 Figma 변수(`get_variable_defs` 로 뽑는 색·간격·타이포·radius 컬렉션)와
그것이 코드에 내려온 자리(`globals.css` 의 CSS 변수·Tailwind 테마 스케일·`packages/ui` 의
토큰 모듈)다. 둘의 대응은 `12_design_spec.md` 에 적어 하달한다 (ADR 0021 은 자동 동기화를
미뤘다. 그래서 대응은 화면마다 사람·오케스트레이터가 확정한다).

- **요구사항명세서의 실체는 `claude_docs/specs/NNNN-*.md` 다** (ADR 0010). 조직 양식의 원본
  문서가 있으면 스펙 머리표 `관련` 에 경로를 적고, 스펙이 그것을 옮겨 적은 것이다 — 둘이
  다르면 원본을 확인해 스펙을 고친다(`spec-author`). 판정은 항상 스펙 §3 수용 기준으로 한다
- **Figma 프로토타입은 스펙이 침묵하는 동작만 채운다** — 화면 전이·클릭 동선·상태 변형.
  스펙과 다르면 스펙이 이기고, 그 충돌을 보고한다
- **Figma 수치는 토큰으로 옮겨 적는다 — 순서가 아니라 표기의 규칙이다.** UI 외형 축에서
  Figma 가 1순위라는 것은 **값의 근거**가 Figma 라는 뜻이고, 그 값을 코드에 쓸 때는 같은 값을
  가리키는 토큰(`text-primary`·`rounded-md`·`--color-…`)이 있으면 토큰으로, 없으면 원시값으로
  쓴다. 토큰이 있는 값의 하드코딩은 감사(F10)가 잡는다. 반대로 Figma 값과 토큰 값이 다르면
  (토큰 primary `#1A73E8`, Figma `#1B6FE0` 처럼 실측에서 나온 부류) **Figma 가 이긴다**. 값을 토큰에 맞춰
  바꾸는 것은 재현 실패고, 그 어긋남은 드리프트로 등록한다(토큰 자체를 고칠지는 디자인
  시스템의 결정이라 보고에 올린다)
- **Design Token 은 Figma 가 침묵하는 시각만 채운다** — 그려지지 않은 상태(hover·disabled·
  빈 목록·오류)와 스펙에만 있는 요소. 팔레트·스케일 **안에서** 고르고 "디자인 없음 — 임의
  결정(토큰 안에서)"으로 명시한다. 토큰 밖의 값(팔레트에 없는 색·스케일에 없는 간격)을
  지어내는 것은 지어낸 메뉴 ID 와 같은 부류다. **기존 코드**(인접 화면의 관례)는 토큰도 없는
  값에만, **스펙**은 시각을 말하는 문구가 있을 때 마지막이다 — 스펙이 시각을 말해도 Figma·토큰이
  있으면 그쪽이 앞선다(충돌 축)
- **기존 코드는 둘 다 침묵할 때만 따른다.** 인접 화면의 관례(확인 다이얼로그 유무·정렬 기본값
  등)를 옮겨왔으면 "관례 따름"으로 보고한다. **셋 다 침묵하면 추측하지 않는다** — 미결로
  올린다(`playbooks/fe-add-screen.md` 6번)
- **"코드가 SSOT"는 어떻게의 규칙이지 무엇의 근거가 아니다.** 이 문서 첫머리의 "규약과 코드가
  다르면 코드를 본다"는 계층·배치·훅 모양(패턴)에 대한 것이다. 화면이 무엇을 해야 하는지는
  위 동작 축 순서다
- **Figma 에만 있는 요소는 만들지 않는다.** 스펙 범위 밖의 버튼·필터가 프로토타입에 있으면
  기능 축이라 스펙이 이긴다 — 플레이북 7번("없는 것을 UI 로 노출하지 않는다")과 같은 선.
  반대로 스펙에만 있는 요소는 만들되 시각은 토큰 안에서 정하고 **"디자인 없음 — 임의 결정(토큰 안에서)"**을
  명시한다(ADR 0021)
- **UI 를 새로 디자인하지 않는다 — Figma 디자인을 코드로 정확히 재현한다.** "임의 결정"은 Figma 에 없는 요소에만
  (그것도 토큰 안에서) 허용되고, Figma 에 있는 것을 다른 값으로 그리는 것은 임의 결정이 아니라 **재현 실패**다. 기존 공통 컴포넌트가
  Figma 컴포넌트와 규격이 다르면(실측: radius 8 vs 6, 헤더 68 vs 52) 그것은 "이번 범위 밖"이 아니라 **디자인 시스템
  드리프트**다: 그 컴포넌트를 이번 화면이 쓰면 **Figma 에 맞춰 고치고**(다른 화면도 함께 바뀌는 것이 의도된 정렬이다.
  변경 범위를 보고에 적는다), 이번 화면이 쓰지 않으면 드리프트로 등록한다. 재현 여부는 스크린샷 대조 루프(아래 Figma 재현 규칙 절, ADR 0027)와 사람의 최종 육안(ADR 0016)이 판정한다
- **컴포넌트를 새로 만드는 것은 "디자인 시스템에 없음"을 근거와 함께 남길 때만이다.** 같은
  역할이 있으면 그것을 쓰고, 변형은 props·variant 로 넓힌다. Figma 컴포넌트가 Code Connect 로
  코드 컴포넌트에 연결돼 있으면 그것이 답이다(Figma 재현 규칙 절). 새로 만들 때의 자리는 모듈 경계
  표다 — 화면 하나면 라우트 로컬, 둘 이상이면 `components/common/`(ADR 0001). SVG 아이콘
  절의 "발견 즉시 만들지 않는다"를 컴포넌트 전체로 넓힌 것이다
- **충돌은 표로 남긴다.** 구현 보고(`03_impl_report.md`)의 `## 충돌 해소` 에 항목·Figma 가
  말한 것·스펙이 말한 것·적용한 축·결과를 적는다. 조용히 한쪽을 고른 충돌은 추적이 끊긴다.
  **축이 모호한 것**(표시 순서·빈 목록 문구처럼 시각인지 기능인지 갈리는 것)은 가르지 말고
  올린다
- **충돌 판정은 메인/오케스트레이터 단계에서 끝내고 확정 텍스트로 하달한다.** 서브에이전트는
  Figma 를 못 본다(ADR 0021). `12_design_spec.md` 에 프로토타입 동작 힌트·컴포넌트 매핑
  (Figma 컴포넌트 ↔ 디자인 시스템 컴포넌트)·충돌 목록과 판정을 함께 적는다. 구현자는 거기
  없는 충돌을 새로 발견하면 위 축으로 가르고 보고한다

## Figma 재현 규칙 — 추측하지 않는다 (ADR 0027)

당신의 역할은 UI 를 새롭게 디자인하는 것이 아니라 **Figma 디자인을 코드로 정확하게 재현하는
것**이다. 화면의 시각적 결과에 대한 최종 기준은 Figma 다 (위 구현 근거 절 UI 외형 축 1순위).

### 그대로 옮기는 값

다음 항목은 **반드시 Figma 값을 그대로** 쓴다 (같은 값의 토큰이 있으면 토큰으로 표기한다 —
값은 그대로다):

| 부류 | 항목 |
|---|---|
| 크기 | width / height · min-width / max-width · icon size · image ratio |
| 간격·배치 | padding · margin · gap · alignment · component position (**시각적 결과**의 재현이다 — 절대 좌표 구현이 아니다, 아래 좌표 절) |
| 타이포 | font family · font size · font weight · line height · letter spacing |
| 색·면 | color · border · border radius · shadow · opacity |

값을 임의로 추측하거나 "보기 좋게" 수정하지 않는다. **Figma 에서 값을 확인할 수 있으면
임의의 CSS 값을 만들지 않는다.** Figma 가 그 값을 말하지 않을 때만 UI 외형 축 2순위(디자인
토큰)로 내려간다.

**접근성 최소값은 시각 값이 아니다.** 터치 타깃 44×44(모바일)·키보드 포커스 링·`aria-*` 는
**기능·동작 축**이라 Figma 가 32 로 그렸어도 사라지지 않는다 — 그림은 Figma 값(32) 그대로 두고
**히트 영역만** 투명 패딩·의사요소로 44 까지 넓힌다. 인접 컨트롤과 히트 영역이 겹치면(별점의
별·검색어 칩의 ×) 히트 반쪽 폭을 `min(22px, 피치/2)` 로 잘라 서로 덮지 않게 하고, 그래도 44 를
못 채우면 `12_design_spec.md` 충돌 표에 올린다 — 추측으로 그림을 키우지 않는다. 히트 영역이
인접 텍스트·라벨 위로 올라타는 것은 재현 실패가 아니라 **겹침 결함**이다(moviepedia2 실측 2건:
`Stars` 히트, 칩 × 가 라벨 위로 10px).

**문장 흐름 안의 인라인 텍스트 링크는 44 확장의 대상이 아니다** (이슈 #53 — WCAG 2.5.8 의
인라인 예외와 같은 축). 약관 동의 줄의 '이용약관' 어절처럼 문장 중간에 흐르는 링크는 히트
영역을 넓히는 순간 앞뒤 텍스트·인접 컨트롤 위로 올라타 위 겹침 결함이 된다 — 3단계가 순환하는
부류다. 그림·히트 모두 그대로 두고, 링크 텍스트가 한두 글자로 좁으면 어절 단위로 넓힌다
(터치 면적은 글자 수가 만든다). 자기 상자를 가진 컨트롤(버튼·칩·별)만 위 3단계의 대상이다.

**`target="_blank"` 링크는 `rel="noopener noreferrer"` 를 함께 단다** (이슈 #53) —
없으면 새 탭 문서가 `window.opener` 로 원래 탭을 잡아 피싱 리다이렉트(tabnabbing)가
가능하고, 리퍼러로 내부 URL 이 샌다.

### 좌표는 옮기지 않는다 — 프레임은 결과의 스냅샷이다 (ADR 0036)

Figma 프레임의 **높이·y좌표를 레이아웃 좌표로 이식하지 않는다.** 프레임(375×740)은
그 크기에서의 시각적 **결과**이지 구현 좌표가 아니다. `top-[438px]` 절대배치·
`h-[740px]` 고정은 프레임 크기 밖 viewport 에서 정의상 깨진다(이슈 #14 실측: 실기기에서
하단 CTA 가 잘렸는데, 프레임 크기 viewport 로만 대조하는 render-shot 은 이것을 못 본다).
figma-design-to-code 류가 절대배치 참조 코드를 내도 **그대로 받아 적지 않는다**:

- 하단 고정 블록 → flex `mt-auto` 또는 `sticky bottom-0`
- 전면 배경·오버레이 → `inset-0`
- 화면 높이 → `min-h-dvh` 부류 (고정 `h-[740px]` 아님)

`fe-check` 가 화면 파일의 `top-[200px 이상]`·`h-[600px 이상]` 을 FAIL 로 잡는다.
스크롤 없는 고정 아트보드처럼 **의도한** 고정은 `LAYOUT-OK: 사유` 마커로 면제한다 —
사유 없는 마커는 면제가 아니다(`SECURITY-OK` 와 같은 문법).

**하단 바(CTA·탭바)의 스크롤 동작은 Figma 로 판정하지 않는다.** 정적 프레임은 '스크롤
시 이 바가 어디 있는가'를 표현하지 못한다 — 프레임에서 그리드 다음의 형제 블록으로
보여도 의도는 sticky 고정일 수 있다(이슈 #14 두 번째 실측). 이것은 **기능·동작 축**이다
(위 구현 근거 절): 스펙·프로토타입에 없으면 추측하지 않고 요청자에게 묻는다.

### 하지 않는 것 — 창의적 해석 금지

다음을 임의로 하지 않는다: spacing 개선 · typography 개선 · 색상 변경 · component 재배치 ·
container 폭 변경 · responsive layout 추측 · icon 교체 · 디자인 단순화 · 디자인 현대화.
이 작업의 목표는 디자인 개선이 아니라 **Figma 재현**이다. 개선이 필요해 보이면 하지 말고
보고에 적는다 — 결정은 디자인 쪽이다. 반응형은 Figma 에 있는 breakpoint 프레임만 구현한다;
없는 폭의 동작은 추측하지 않고 "디자인 없음"으로 남긴다.

### 기존 컴포넌트

Figma 컴포넌트가 기존 코드의 디자인 시스템 컴포넌트와 **연결돼 있으면** 반드시 그 컴포넌트를
쓴다. 같은 UI 컴포넌트를 새로 구현하지 않는다. 기존 컴포넌트로 Figma 와 동일한 결과를 만들 수
없으면 **그 이유를 확인하고** 필요한 style·variant 를 그 컴포넌트에 **추가**한다 — 우회해 새로
만들지 않는다 (컴포넌트 구현 축).

**연결의 실체는 Code Connect 매핑 파일이다 (ADR 0028)** — 코드 컴포넌트 옆의 `<basename>.figma.ts`
(parserless 템플릿), 헤더 3줄이 SSOT:

```ts
// url=https://www.figma.com/design/<KEY>/<name>?node-id=12-34
// source=components/common/button.tsx
// component=Button
```

| 규칙 | 내용 |
|---|---|
| 찾기 | 컴포넌트를 놓기 전에 `**/*.figma.ts` 를 검색한다 — 헤더의 `component=` 가 답이다. `project.md` `### 공통 컴포넌트 ↔ 노드` 표는 그 위치(포인터)고, MCP `get_code_connect_map` 은 Figma 쪽 발행 상태다 |
| 만들기 | `/link-component <노드-URL> <소스>` — 골격·`tsconfig` `exclude`(`**/*.figma.ts` — 템플릿은 Figma 가 실행한다, 앱 tsc 밖)·표 등록까지 스크립트가, **속성 ↔ props 본문**은 Figma 속성 목록(MCP `get_context_for_code_connect` 또는 `12_design_spec.md` 의 속성 표)으로 채운다. VARIANT 는 **모든 값**, 코드 Props 에 없는 속성은 지어내지 않고 뺀다 |
| 언제 | 공통 컴포넌트(`components/common/`·`packages/ui`)를 **새로 만들고** 대응하는 Figma 컴포넌트가 있으면 `.figma.ts` 를 함께 만든다 — 다음 화면이 같은 대응을 다시 적지 않게. 라우트 로컬 컴포넌트는 대상이 아니다 |
| 형식 | parserless 한 가지 — `.figma.tsx`/`figma.connect()` 는 쓰지 않는다 (발행 통로가 다르다) |
| 판정 | `code-connect-check` — 헤더·source 실존·export·`figma.code`·`id` 유일·TODO 잔존·등록·`.figma.tsx` 부재. 골격(TODO)은 매핑이 아니다 |
| 발행 | Figma 에 쓰는 것(`send_code_connect_mappings`)은 **사람이 요청할 때만** — 발행 전에도 저장소 안 매핑은 구현 근거다 |

### 구현 완료의 판정 — 대조 없이 완료라 하지 않는다

구현이 끝났다고 판단하기 **전에** 반드시:

1. 실제 앱을 실행하고 해당 화면을 브라우저에서 렌더링한다 (dev 서버 또는 `e2e-check --keep`)
2. **Figma 프레임과 같은 viewport** 로 스크린샷을 만든다 — viewport 는 `12_design_spec.md` 의
   프레임 크기다. 기본값을 두지 않는다:
   ```bash
   bash .claude/skills/e2e-check/scripts/render-shot.sh . --route=<경로>@<WxH>   # → _workspace/render/{슬러그}@{WxH}.png
   ```
3. 렌더 스크린샷과 Figma 참조(`_workspace/design-ref/{슬러그}.png`, 오케스트레이터가 1-0b 에서
   고정한다)를 **나란히 읽어** 비교한다. 참조가 그 자리에 있으면 `render-shot.sh` 가 둘을 원본 크기로
   붙인 `{슬러그}@{WxH}.compare.png` 와 **크기 일치 여부**를 함께 낸다. 그 한 장이 라운드 판단과
   사람의 최종 육안이 보는 같은 그림이다. 프레임이 화면보다 길면 `--screen-height=<화면 높이>` 로 찍는다: 프레임
   높이를 viewport 로 쓰면 `100dvh` 요소가 함께 늘어난다. 폭이 같고 높이 차이가 64px 이하면 차이 위치 힌트 `{슬러그}@{WxH}.hints/`(영역 좌표
   `regions.json` + 참조 위·렌더 아래의 원본 배율 크롭)도 나온다. 긴 프레임의 비교 이미지는 읽을 때 축소되므로
   간격·글자 크기는 크롭으로 본다 (스펙 0035). 높이가 다르면 구역별 세로 오프셋을 맞춘 뒤 계산하고 리사이즈하지 않는다. 좌표는 참조 기준이다. 힌트는 읽을 곳을 고르는 재료다: 오탐이 섞이고 얇은 선은 빠질 수
   있으며, 0건은 일치가 아니다. 참조가 없으면 "참조 없음"이 출력에 남는다 — 그때는
   대조가 아니라 "대조 미실행 + 사유"다
4. 차이가 있으면 다음 순서로 고친다 — 큰 것부터. 뒤 단계를 먼저 만지면 앞 단계가 바뀔 때 다시
   틀어진다: ① 전체 layout → ② container size → ③ component position → ④ spacing → ⑤ typography
   → ⑥ color / border / shadow → ⑦ icon / image → ⑧ 세부 pixel alignment
5. 충분히 일치할 때까지 **구현 → 실행 → screenshot → 비교 → 수정**을 반복한다

비교 없이 작업을 완료했다고 판단하지 않는다. 라운드마다 무엇이 달랐고 무엇을 고쳤는지
구현 보고 `## Figma 대조` 절에 남긴다 (라운드 수·viewport·두 이미지 경로·남은 차이는 아래 양식의 결함 항목으로). 참조
이미지나 Playwright 배선이 없어 대조를 못 했으면 "완료"가 아니라 **"대조 미실행 + 사유"**
(배선만 없으면 사람이 같은 viewport 로 열어 보는 "수동 대조")다 — 없는 도구를 지시하지
않지만(ADR 0015) 못 한 것을 한 것으로 적지도 않는다. 같은 차이가 두 라운드 연속 줄지
않으면 혼자 돌지 말고 올린다.

**최종 판정은 사람이다** (ADR 0016) — 이 루프는 사람에게 올리기 전의 의무이지 사람 판정의
대체가 아니다. 픽셀 diff 기계화는 미확정이다 (ADR 0027). overlay · difference 이미지는 사람과 `design-comparer` 가 보는 재료이고 일치율을 내지 않는다 (ADR 0070).

**이 규칙은 경로를 가리지 않는다.** `front-dev-team` 팀 경로(6-3)든, `frontend-implementer` 단독
호출이든, 메인 세션이 파일 하나를 직접 고쳤든 — **UI 가 바뀌었으면 끝은 Figma↔스크린샷 대조**다.
팀이 없을 때 참조 이미지를 고정하고 `render-shot.sh` 를 돌린 뒤 재료 목록을 넘겨 **`design-comparer` 를 부르는
것은 호출자(Figma MCP 를 가진 메인 세션)의 몫**이다. "소소한 수정이라 대조는 생략"은 없다 — radius 하나가 바뀐
것도 UI 변경이다.

**"디자인 비교해줘"처럼 대조만 요청받아도 순서는 같다.** 참조 고정 → `render-shot.sh` → `design-comparer` →
`design-check` 다. 메인 세션이 이미지를 직접 읽고 끝내거나 재료만 보는 `design-check` 로 끝내지 않는다.

**대조 결과 페이지는 사람이 요청할 때만 만든다.** "결함을 페이지로 만들어줘"처럼 요청받으면 페이지 발행 도구를
가진 메인 세션·오케스트레이터가 `13_design_compare.md` 의 결함과 근거 크롭을 묶어 비공개 페이지로 발행한다.

- **자동으로 만들지 않는다.** 시안과 화면 이미지가 외부 서비스에 올라가므로, 대조를 돌렸다는 이유로 발행하지 않는다
- 공유 범위는 사람이 정한다. 비공개로 발행하고 링크만 전한다
- 페이지는 사본이다. 원본은 `13_design_compare.md` 이고, 페이지에 대조한 커밋과 시각을 적어 낡은 사본을 가려낸다
- 판정을 더하지 않는다. 결함 수·심각도는 파일 그대로 옮기고 "일치"나 통과를 적지 않는다
- 발행 도구가 없는 환경이면 지어내지 않고 파일과 크롭 경로를 안내한다

### 대조 결과 양식

`design-comparer` 의 `13_design_compare.md` 와 구현 보고 `## Figma 대조` 가 같은 양식을 쓴다 (스펙 0035).
본문은 여기 한 곳에만 있다. 화면마다 네 가지를 적는다.

1. **재료**: 라우트 · viewport · 참조/렌더/비교 이미지 경로 · 힌트 경로와 영역 수 · 비교 이미지의 표시 축소 여부
2. **8축 점검**: layout · container · position · spacing · typography · color/border/shadow · icon/image · pixel 마다
   `결함` / `이상 없음` / `확인 못 함`. 원본 배율로 보지 못한 축은 `확인 못 함` 이다
3. **요소 대조**: 참조에만 있는 요소와 렌더에만 있는 요소. 없으면 `없음`
4. **결함 목록**: 결함마다 위치(요소 이름과 좌표) · 현재 · 기대 · 심각도 · 근거 이미지 경로

| 심각도 | 기준 | 처리 |
|---|---|---|
| 치명 | 구역 · 동작 요소 누락 · 구조 깨짐 · 잘못된 컴포넌트 | 재작업. 남으면 완료로 보고하지 않는다 |
| 주요 | 위치 · 간격 3px 이상 · 글자 크기 · 굵기 · 줄높이 · 색 · 테두리 · radius · 아이콘이나 장식 요소의 누락 · 교체 | 재작업. 남으면 완료로 보고하지 않는다 |
| 경미 | 1~2px 위치 어긋남 · 글자 렌더링 차이 | 고치지 않고 남은 차이로 적어 사람에게 올린다 |

**결과는 통과 선언이 아니다.** 결함 0건도 "찾지 못했다"이고 최종 판정은 사람이다 (ADR 0016).
데이터 차이(시안의 임시 값과 실제 값)와 시안의 주석 표식은 결함이 아니라 비고다.

### 반응형 대조

"반응형 디자인 비교해줘" 는 `e2e-check/scripts/responsive-check.sh` 로 푼다 (스펙 0037 · ADR 0070). 기존 PC 대조 경로는 그대로 둔다. 순서는 다음과 같다.

1. **viewport 를 정한다.** 명시 지정(`--frame`) > 등록 프레임(`화면 ↔ 노드` 의 PC · `T` · `M`) > `harness.yaml` 의 `design_compare.responsive.viewports` > 브레이크포인트로 조정한 기본 프로파일(375x812 · 768x1024 · 1440x900) 순이다. 같은 크기는 합친다. `--boundary` 는 경계의 -1 · 기준 · +1 을 더한다.
2. **참조를 고정한다.** 호출자가 Figma MCP 로 폭별 프레임을 받아 `__tablet` · `__mobile` 이름으로 `design-ref/` 에 두고 `--record-ref=<참조명>=<노드>` 로 남긴다. 캐시가 맞으면 다시 받지 않는다. 메타데이터는 `design-ref/.figma-cache/*.xml` 에 두어 재사용한다. MCP 가 실패하면 `--record-figma-failure=<사유>` 로 남긴다. 다른 폭의 시안을 줄여 쓰지 않는다. 크기·이름으로 찾은 후보는 보고서에만 나오고, 사람이 `--frame` 으로 승인해야 쓴다.
3. **실행기를 돌린다.** `render-shot.sh` 를 viewport 마다 독립으로 돌려 렌더 · `.layout.json` · `.scrolled.png` · `.compare.png` · `.overlay.png` · `.diff.png` 를 만든다. 동적 요소는 `--mask` 로 가리고 그 영역은 보고서에 남는다.
4. **`design-comparer` 를 부른다.** 재료가 준비된 폭마다 첫 판단을 하고, 그 뒤 원인 후보를 적어 `{슬러그}@{WxH}.findings.json` 을 쓴다.
5. **`--report-only` 로 판정표와 보고서를 만든다.** 이어서 `design-check` 를 돌린다.

`findings.json` 형식은 다음과 같다. `cause.status` 는 `확인됨` · `추정` · `미확인` 이다.

```json
{ "status": "done", "axesUnverified": ["pixel"], "issues": [{ "severity": "HIGH", "location": "요소 이름과 좌표", "component": "ListingCard", "current": "…", "expected": "…", "evidence": "크롭 경로", "cause": { "status": "확인됨", "text": "…", "evidence": "파일:줄" }, "recommendation": "…" }] }
```

| 판정 | 디자인 비교 | 레이아웃 검증 |
|---|---|---|
| PASS | 재료가 온전하고 대조 결과가 있으며 CRITICAL · HIGH · MEDIUM 0건에 `pixel` 밖의 `확인 못 함` 축이 없다 | 측정했고 LOW 말고는 결함이 없다 |
| FAIL | CRITICAL · HIGH · MEDIUM 이 있다 | 측정치에 LOW 가 아닌 결함이 있다 |
| NOT_VERIFIABLE | 참조 없음 · 매핑 오류 · 캐시 무효 · 대조 결과 없음 · `pixel` 밖의 `확인 못 함` 축 | 측정 실패 · 다른 화면으로 이동 · 검사 끔 |

`pixel` 축만 남은 디자인 PASS 는 `미세 차이(pixel 축) 미확인` 을 함께 적는다. 터치 영역 44x44 미달은 LOW 경고로 세어 레이아웃 FAIL 을 만들지 않고, 건수를 판정표에 함께 적는다.

**재대조.** 코드가 바뀐 뒤 다시 대조할 때는 `--out` 을 새 디렉토리로 두고 `--previous=<직전 --out>` 으로 합친다. `design-comparer` 는 첫 판단을 끝낸 뒤 직전 `findings.json` 을 읽어 아래 필드를 더한다. `새로 발견` 은 이번에 처음 적혔다는 뜻이고 회귀가 아니다. 다시 확인하지 못한 직전 결함은 `unconfirmed` 이며 해소로 세지 않는다.

```json
{ "issues": [{ "previous": "여전함" }, { "previous": "새로 발견" }], "resolved": [{ "location": "…", "current": "지금 렌더 상태", "expected": "…", "evidence": "지금 재료로 만든 크롭" }], "unconfirmed": ["위치"] }
```

**표의 PASS 는 통과 선언이 아니다.** 이 검증에서 찾지 못했다는 뜻이고 최종 판정은 사람이다. NOT_VERIFIABLE 은 통과로 세지 않는다. Safe Area 는 헤드리스 크롬에서 재현되지 않아 늘 NOT_VERIFIABLE 이다.

심각도는 반응형 보고서에서 네 단계로 적는다. 효력은 위 표와 같다.

| 보고서 | 양식 | 기준 |
|---|---|---|
| CRITICAL | 치명 | 주요 기능을 이용하기 어렵다 |
| HIGH | 주요 | 심각한 레이아웃 깨짐, 주요 디자인 누락 |
| MEDIUM | 주요 | 크기 · 정렬 · 간격의 명확한 불일치 |
| LOW | 경미 | 미세한 시각 차이 |

## 디자인 규격 — 소스를 등록하고 참조한다 (ADR 0021)

화면을 만들기 전에 **디자인 규격을 확정한다.** 서버 계약을 먼저 확정하는 것과 같은 급의
선행 조건이다. 확정 없이 시작하면 간격·색·상태 변형이 화면마다 갈리고, 그 어긋남은
tsc·`fe-check`·`e2e-check` 가 전부 통과한 채로 남는다.

| 항목 | 규칙 |
|---|---|
| 소스 | `project.md` 의 `## 디자인 소스` 절이 SSOT 다. 등록은 `/link-design` — 없으면 등록하고 시작한다 |
| 추출 | 피그마 MCP 가 있으면 `get_design_context`(레이아웃·컴포넌트)·`get_variable_defs`(토큰). 없으면 사람이 규격을 붙여넣는다 — **도구 유무로 흐름이 끊기지 않는다** |
| 하달 | **확정 텍스트로 내려보낸다.** 로스터 서브에이전트는 도구 목록이 고정이라 MCP 를 못 부른다 — "피그마 보고 만들어라"는 이행 불가한 지시다 |
| 복제 | 규격을 파일로 **복제하지 않는다.** 추출본은 원본이 바뀌면 조용히 낡는다 (인벤토리를 복제하지 않고 참조하는 규칙과 같다) |
| 에셋 | `public/design/` 에 **바이트로 고정한다.** 피그마 에셋 URL 은 만료된다(실측 7일) — 원격 URL 을 코드에 박지 않는다 |
| 판정 | 디자인 일치는 **사람이 판정한다.** `e2e-check` 경계는 "죽지 않고 그려진다"까지다 (ADR 0016) |

**모르는 규격을 추측하지 않는다.** 디자인에 없는 화면·상태를 만들 때는 디자인 토큰 안에서
정하고(구현 근거 절의 UI 외형 축 2순위) "디자인 없음 — 임의 결정(토큰 안에서)"을 명시해
넘긴다. 추측한 간격·색, 토큰 밖의 값은 지어낸 메뉴 ID 와 같은 부류다.

## SVG 아이콘 — React 컴포넌트로

SVG 파일(피그마 에셋 등)을 발견했다고 바로 구현하지 않는다 — **먼저 이 프로젝트의
기존 사용 패턴을 검색한다.** 아이콘 처리 방식이 한 프로젝트에 둘 이상이면 같은
아이콘이 서로 다른 방식으로 들어오고, 색·크기 제어가 화면마다 갈린다.

검색할 것 셋:

1. 기존 SVG 컴포넌트 import 방식 — `import { XIcon } from '@/components/…'` 인가,
   `import X from './x.svg'`(로더 변환) 인가
2. `icons/`·`assets/` 디렉터리 구조 — 이미 모여 있는 자리가 있는가
3. SVGR 등 SVG loader 설정 — `next.config` 의 webpack/turbopack 규칙, `*.svg` 모듈 선언

**같은 패턴이 있으면 반드시 그것을 재사용한다** — 방식을 새로 들여오지 않는다.
기존 패턴이 없을 때의 기본형이 아래다:

| 규칙 | 내용 |
|---|---|
| 방식 | **UI 아이콘은 SVG React 컴포넌트로** 만든다 — SVG 마크업을 `.tsx` 로 직접 옮긴다. SVGR 로더를 새로 까는 것은 화면 작업이 아니라 별도 결정이다 (`next.config` 를 건드리는 앱 차원 자산 — 없는 도구를 지시하지 않는다) |
| 금지 | **UI 아이콘에 `<img src="*.svg">` 를 쓰지 않는다** — `<img>` 안의 SVG 에는 CSS 가 닿지 않아 색(`currentColor`)·상태(hover/active) 제어가 불가능하고, 그 결함은 다크 모드나 상태 색이 필요해질 때야 드러난다 |
| 위치·이름 | `components/common/icons/{이름}-icon.tsx`, 컴포넌트는 `{Name}Icon` — 직접 만든 공통의 자리다 (모듈 경계 표의 `components/common/`) |
| 색 | 원본의 고정 `fill`/`stroke` 를 **`currentColor` 로 바꾼다** — 색은 부모의 `color`(Tailwind `text-*`)가 정한다. 다색 고정(브랜드 로고 등)은 원색을 유지하고 사유를 주석에 남긴다 |
| props | `SVGProps<SVGSVGElement>` 를 spread — 크기·클래스는 호출부가 정한다. `viewBox` 는 원본 그대로 유지한다 |
| 접근성 | 장식 아이콘은 `aria-hidden="true"`, 의미를 전달하면 `role="img"` + `aria-label` |
| 라이브러리 | 아이콘 라이브러리가 설치돼 있으면(shadcn 옵트인의 lucide-react 등) **범용 아이콘은 라이브러리부터** 찾는다 — 직접 만드는 것은 디자인 시스템 고유(피그마 커스텀) 아이콘만이다 |
| 경계 | 이 절의 대상은 **UI 아이콘**이다 — 일러스트·사진 같은 콘텐츠 이미지는 `public/` + `next/image` 그대로다 (피그마 에셋을 `public/design/` 에 바이트 고정하는 관례 포함) |

```tsx
// components/common/icons/search-icon.tsx
import type { SVGProps } from 'react';

/** 피그마 원본의 stroke 를 currentColor 로 바꿨다 — 색은 부모의 text-* 가 정한다. */
export function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
```

## 스토리 — 스토리북이 설치된 프로젝트만 (back-office 실측)

`package.json` 에 storybook 이 없으면 이 절은 해당 없음이다 — `.stories.tsx` 를 만들지
않는다 (없는 도구를 지시하지 않는다, ADR 0015). 설치된 프로젝트(back-office)에서는
**뷰를 만들면 스토리를 옆에 만든다.**

| 규칙 | 내용 |
|---|---|
| 대상 | **뷰만** — 순수 UI 라 props 만으로 세울 수 있다. content·page 는 만들지 않는다 (스토어·쿼리에 묶여 못 세우고, 세우려고 목킹을 쌓으면 그게 결함 신호다) |
| 위치·이름 | 뷰 옆 co-located — `{화면}-view.stories.tsx`, 공통 컴포넌트는 `{이름}.stories.tsx` |
| 형식 | CSF3 — `Meta`/`StoryObj` + `tags: ['autodocs']` |
| `title` 네임스페이스 | 화면 뷰 `Views/{화면}` (`Views/Admins`) / 공통 컴포넌트 `Components/{이름}` (`Components/Button`) |
| 표본 데이터 | **`services/{domain}`·`shared/api` 의 실제 타입으로 선언한다** (`const sampleList: AdminAccountItem[]`). 인라인 임의 객체로 만들면 계약이 바뀌어도 스토리가 조용히 낡는다 — 타입을 물면 tsc 가 함께 잡는다 |
| 스토리 인자 | 컴포넌트 props 전부가 아니라 **조작할 것만** 별도 타입(`{화면}StoryArgs`)으로 좁히고 `render` 에서 조립한다. 핸들러는 `noop`, 폼 뷰는 `render` 안에서 `useForm` 으로 실제 form 을 만들어 주입 |
| 스토리 수 | 의미 있는 **상태 변형**을 남긴다 — 권한 유무(`WithCreate`/`WithoutCreate`), 제출 중(`Default`/`Submitting`), 비활성 등. 기본 하나만 두고 끝내지 않는다 |
| 상태 고르기·이름 | 컴포넌트가 **실제로 지원하는 상태만** 만든다(기본·로딩·빈 목록·오류·비활성·선택·모바일 중에서). 모든 컴포넌트에 같은 상태를 채우지 않는다. 이름은 상태가 드러나게 짓는다(`Loading`·`Empty`·`ErrorState`) — 개발 산출물이 이름으로 상태를 분류한다 (스펙 0058) |
| 표본 값 | 실제 서비스 값처럼 보이는 휴대폰 번호·비밀번호·토큰을 쓰지 않는다. 개발 산출물 판정기가 위치를 올린다 |
| 뷰를 감싸는 레이아웃 | 실제 화면에서 뷰를 감싸는 **가장 가까운 라우트 그룹 `layout.tsx` 를 decorator 로 그대로 쓴다** (`(account)/layout.tsx` → `decorators: [(Story) => <AccountLayout><Story /></AccountLayout>]`). 고정 폭 `div` 로 감싸지 않는다. 고정 폭으로 감싸면 모바일 폭에서 화면에 없는 가로 넘침이 생긴다. 세션·권한 가드와 내비게이션을 그리는 상위 레이아웃은 넣지 않는다. 그 조각은 각자 스토리가 있다 (스펙 0062) |
| 로딩 상태 | 뷰 props(`isPending` 등)로 **실제 화면이 그리는 모습 그대로** 둔다. 화면에 로딩 표시가 없으면 스토리에도 만들지 않는다 |
| 조작(play) | 뷰가 스스로 하는 조작(칸을 벗어날 때의 검사 문구·탭 선택·글자 수 상한·제출 콜백)은 `Interactive` 스토리의 `play` 로 남긴다. 상태는 `render` 안 `useState`, 콜백은 `fn()` 인자로 받아 `expect(args.onSubmit).toHaveBeenCalled…` 로 본다. 서버 판정·팝업·화면 이동은 컨테이너와 e2e 몫이라 넣지 않는다. 필수 칸은 라벨에 표식이 붙으므로 `getByLabelText(라벨, { exact: false })` 로 찾는다 |
| 화면 폭 | `.storybook/preview` 의 `parameters.viewport.options` 를 프로젝트 `--breakpoint-*` 토큰 폭으로 둔다. Storybook 9 이후 코어 기능이라 애드온을 설치하지 않는다. 앱 차원 설정이라 스토리북을 들일 때 한 번만 둔다 |

```tsx
// {화면}-view.stories.tsx — back-office 골격
const sampleList: AdminAccountItem[] = [ /* services 타입으로 */ ];
type AdminsStoryArgs = { canCreate: boolean };
const noop = () => undefined;

const meta: Meta<AdminsStoryArgs> = {
  title: 'Views/Admins',
  tags: ['autodocs'],
  args: { canCreate: true },
  render: (args) => (
    <AdminsView canCreate={args.canCreate}>
      <AdminsListView list={sampleList} pagination={samplePagination}
        perPage={10} onPageChange={noop} onPerPageChange={noop} />
    </AdminsView>
  ),
};
export default meta;
type Story = StoryObj<AdminsStoryArgs>;
export const WithCreate: Story = {};
export const WithoutCreate: Story = { args: { canCreate: false } };
```

`.storybook/` 설정(main·preview·decorators·mocks)은 앱 차원 자산이다 — 화면 작업에서
건드리지 않고, 없는 프로젝트에 새로 까는 것은 화면 추가가 아니라 별도 결정이다.
신규 프로젝트는 `/new-fe-project` 가 스토리북 포함 여부를 묻는다 (옵트인 — 포함해도
배선만 생기고 스토리는 첫 뷰부터 만든다).

**스토리를 만들거나 고쳤으면 `/story-check` 로 실기동 판정한다.** `tsc` 도
`storybook build` 도 **스토리를 실행하지 않아** 죽은 스토리가 그대로 통과한다.
실측(2026-09-23): CSF3 `meta` 에 `component` 도 `render` 도 없던 7건이 열자마자 에러
화면이었는데 한 슬라이스 내내 아무도 몰랐다. 타입 인자(`Meta<typeof View>`)는 타입일 뿐
렌더 대상이 아니므로 **`component` 나 `render` 중 하나는 반드시 둔다.**

그 게이트는 **네트워크 404·5xx 를 결함으로 세지 않는다** — 실패 분기를 보여 주려고
서버를 일부러 안 물린 스토리가 정당하게 존재하기 때문이다. 그런 스토리를 쓸 때는
**의도를 파일 주석에 남긴다**(읽는 사람이 결함으로 오인해 되돌리지 않게).

`play` 는 따로 돌리는 도구가 없어도 검증된다. story-check 가 스토리를 브라우저로 열 때 `play` 가
함께 돌고, 단언이 깨지면 콘솔 오류로 렌더 실패가 된다 (2026-11-10 M&ALIST 실측).

## 모달·시트 — 접근성은 라이브러리가 하게 한다 (이슈 #45)

`aria-modal` 을 다는 컴포넌트(다이얼로그·바텀시트·드로어)는 셋이 한 벌이다 —
**포커스 트랩**(Tab 이 모달 밖으로 안 나간다), **배경 스크롤 잠금**, **ESC/외부 클릭
닫기**. `aria-modal="true"` 만 달고 트랩이 없으면 스크린리더에는 "여기가 전부"라고
말해 놓고 포커스는 배경을 도는 거짓 선언이 된다.

기본 경로는 **헤드리스 라이브러리**다 — shadcn(Radix) `Dialog`/`Sheet` 부류가 셋을
기본 제공하므로 그것을 쓰면 이 절은 끝이다. 수제 모달을 만들 때만 셋을 직접 구현하고,
셋 중 하나라도 뺐으면 사유를 구현 보고에 적는다 — "규칙 없음"으로 조용히 미구현하는
자리가 아니다.

## E2E — Playwright 가 설치된 프로젝트만 (ADR 0016)

`package.json` 에 `@playwright/test` 가 없으면 이 절은 해당 없음이다 — `e2e/*.spec.ts` 를
만들지 않는다 (없는 도구를 지시하지 않는다, ADR 0015 의 선). 배선(devDep·
`playwright.config.ts`·`e2e/`·`test:e2e`)은 신규 프로젝트면 `/new-fe-project` 의 E2E
옵트인이, 기존 프로젝트면 그 옵트인이 만드는 것과 같은 한 벌을 손으로 얹는다.

**전 정적 라우트의 스모크(HTTP 상태·JS/콘솔 오류·빈 렌더)는 시나리오 없이도
`e2e-check` 가 판정한다** — 여기서 만드는 것은 그 스모크가 못 보는 부류다:
동적 라우트(`[id]`)와 사용자 여정(입력→이동→확인).

| 규칙 | 내용 |
|---|---|
| 대상 | **여정 단위** — 화면 하나의 표시 변형은 스토리 몫이고(위 절), E2E 는 라우트를 건너는 흐름(검색→상세, 폼 제출→목록 반영)과 동적 라우트를 세운다 |
| 위치·이름 | `e2e/{여정}.spec.ts` — 라우트 폴더가 아니라 `e2e/` 한 곳 (여정은 라우트 여럿에 걸친다) |
| 경로 | `page.goto('/movies')` 처럼 **상대경로만** — 서버 위치는 `playwright.config.ts` 의 `baseURL`(`E2E_BASE_URL` 환경변수 > dev webServer)이 정한다. URL 을 박으면 게이트 실행에서 죽는다 |
| 백엔드 의존 | 파일 상단에 `test.skip(process.env.E2E_BACKEND !== 'live', '페어 백엔드 필요');` — 목 서버·목 응답을 세우지 않는다 (목은 검증 수단이 아니라 표본이다). 백엔드 없이도 성립하는 판정(클라이언트 검증 문구, 라우팅)은 skip 없이 쓴다 |
| 실패 경로 주입 | **실서버로 만들 수 없는 실패(5xx·타임아웃·네트워크 단절)에 한해** `page.route()` 주입을 허용한다 (이슈 #45) — 그 상태의 화면(에러 표시·재시도)은 주입 없이는 영구 미판정으로 남는다. 축은 위 목 금지와 다르다: 금지는 **정상 경로를 목으로 대체**하는 것이고, 여기는 **실서버가 못 주는 표본을 만드는** 것이다. 주입 범위는 그 실패 시나리오의 해당 요청 하나로 좁힌다 — 같은 spec 의 정상 경로 판정에 주입이 새면 그 판정은 실물을 안 본 것이다. 404 는 실서버가 줄 수 있으면(없는 id) 실물로 만든다 |
| 표본 데이터 | 실서버의 실제 데이터를 전제한다 — 표본이 없어 판정 불가면 그 테스트가 skip 사유를 적는다. 지어낸 id 로 goto 하지 않는다 |
| 헬퍼 모듈 | 가입·로그인 같은 준비 절차는 **`e2e/helpers/{이름}.ts`** 에 두고 spec 이 import 한다 — spec 파일끼리는 import 하지 않는다(`test()` 등록이 딸려 온다). 승격 임계는 **세 번째 사본**(컴포넌트의 "화면 둘 이상" 과 같은 선). `testMatch` 밖이라 러너가 수집하지 않는다 |
| 하이드레이션 | 폼 제출을 클릭하는 헬퍼는 **하이드레이션을 기다린 뒤** 누른다 — 병렬 워커·`next start` 콜드에서 하이드레이션 전 클릭은 네이티브 GET 제출(`/signup?`)로 새 페이지를 열어 플레이크가 된다(실측 2건). 제출 버튼이 활성화되는 상태 변화(입력 후 `toBeEnabled`)나 클라이언트가 붙인 속성을 대기 신호로 쓴다 |
| 기존 spec 영향 | href·URL·선택자·접근성 이름을 바꾸면 **`e2e/` 전체를 grep 해 기존 spec 의 단언을 함께 갱신한다** — 상세 링크에 `?from=` 을 붙였을 때 세 spec 의 `toHaveURL(/\/movies\/\d+$/)` 가 확정 실패로 남았다(감사 치명 실측). **카피(표시 문자열)도 같다** — 버튼·제목 문구를 바꾸면 그 문자열로 고르는 `getByRole({ name })`·`getByText` 가 spec 과 `e2e/helpers/` 에 걸쳐 있다. **갱신 범위는 지시가 아니라 grep 결과다** — 지시가 "1건만"이라 해도 grep 이 더 찾으면 전부 고치고 지시와의 차이를 보고에 적는다(0018 실측: 지시 1건, grep 이 헬퍼 1행을 더 찾았다) |
| 공허 단언 방지 | 부정 단언("사라졌다"·"없다")은 같은 테스트에서 **선행 양성 확인**(그 요소가 먼저 있었다·값이 도착했다) 뒤에만 쓴다 — 값 미도착으로 통과하는 공허 단언이 네 번 실측됐다(스펙 0016·이슈 #57: 부정 단언·뷰포트 못 채운 스크롤 단언·400 인 줄 모른 프로브). 스크롤 단언은 표본이 임계를 넘는지 먼저 확인하고, 변이 요청은 응답 status 를 먼저 단언한 뒤 화면을 판정한다. 기계 판정은 보류다 — 감사가 본다 |
| 스펙 수단 | 스펙 §3 이 검증 수단으로 `e2e/{여정}.spec.ts` 를 이름 붙였으면 **그 파일은 그 슬라이스의 구현 범위**다 — 화면이 떠도 파일이 없으면 수용 기준은 미판정이고 스펙은 `구현됨` 에 오르지 못한다(`spec-check` 가 `확정` 에서 미작성 수단을 note 로 센다). 못 만들면 사유를 보고에 적는다 — 조용히 다음 슬라이스로 넘기지 않는다(moviepedia2 MVP 실측: 10 슬라이스 "완주"에 수단 파일 2/10) |
| skip 사유 | `test.skip(cond, 사유)` 의 사유는 **사실이어야 한다** — 정규식이 안 맞아 0건인 것을 "표본 없음"으로 적으면 수용 기준이 거짓 사유로 영구 skip 된다(실측). 표본 사정으로 일부만 미판정이면 `test.info().annotations` 로 그 블록만 표시하고 나머지는 판정한다 |
| 판정 | `e2e-check` 가 실행·집계한다 (`/e2e-check` — 스모크와 시나리오를 한 번에). 사람이 돌릴 때는 `npm run test:e2e` (webServer 가 dev 서버를 띄운다) |

```ts
// e2e/movie-search.spec.ts — 골격
import { test, expect } from '@playwright/test';

test.skip(process.env.E2E_BACKEND !== 'live', '페어 백엔드 필요');

test('검색어 입력 → 결과 목록 → 상세 진입', async ({ page }) => {
  await page.goto('/movies');
  await page.getByRole('searchbox').fill('inception');
  await expect(page.getByRole('list')).toBeVisible();
  await page.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/movies\/\d+/);
});
```

`playwright.config.ts` 는 앱 차원 자산이다 — 화면 작업에서 건드리지 않는다.
E2E 게이트의 판정 경계는 **"죽지 않고 그려진다"** 까지다 — 디자인 일치는 게이트가 판정하지
않는다: 구현자·오케스트레이터가 `render-shot.sh` 스크린샷으로 Figma 참조와 대조하는 루프를
돌고(위 Figma 재현 규칙 절, ADR 0027) 최종 판정은 사람이다. `e2e-check --keep` 이 그 서버를 남긴다.

## 상태를 어디에 둘 것인가

| 성격 | 둘 곳 |
|---|---|
| 서버에서 온 것 | **TanStack Query** — 캐시가 SSOT |
| 화면 전용 (모달 열림, 선택된 행, 필터 입력값) | Zustand 또는 컴포넌트 로컬 |
| 목록 상태 (페이지·페이지 크기·정렬·필터) | **컴포넌트 로컬 `useState`** (ADR 0002) |

**서버 데이터를 Zustand 에 복사하지 않는다.** 복사하는 순간 무효화 시점이 두 개가 되고, 둘이 어긋나면 화면이 낡은 값을 보여준다. 예외가 필요하면 `decisions/` 에 ADR 을 남긴다.

**목록 상태를 URL 에 올리지 않는다** (ADR 0002). 공유·뒤로가기 복원이 요구사항으로 들어오면 그 화면만 올리고 ADR 을 다시 연다 — 로컬→URL 은 화면 단위로 이행되지만, 반대는 이미 공유된 링크를 깨뜨린다.

## 편집 폼 — 서버 값 반영 (ADR 0058)

react-hook-form 이 설치된 프로젝트의 규칙이다. 조회한 서버 값을 편집 폼에 넣고, 편집 중 재조회와
저장 성공 뒤를 반영하는 방식을 한 가지로 정한다. 정하지 않으면 화면마다 정책이 갈리고, 아래 실측처럼
tsc·빌드·fe-check 를 모두 통과한 채 브라우저에서만 값이 비는 결함이 난다 (이슈 #145).

| 자리 | 규칙 |
|---|---|
| 서버 값 주입 | **데이터가 도착한 뒤 폼 컴포넌트를 마운트하고, 서버 값은 `useForm({ defaultValues })` 로만 넣는다.** content 가 `useSuspenseQuery` 로 받은 값을 폼 컴포넌트에 props 로 넘긴다. `useQuery` 폴백이면 `isPending` 동안 폼을 그리지 않는다. 선택지 목록처럼 폼이 첫 값을 고르는 데 필요한 쿼리도 마운트 전에 도착시킨다 |
| `values` prop | 서버 값을 `useForm({ values })` 로 연결하지 않는다. 재조회 때마다 폼이 따라가 아래 재조회 규칙이 깨진다 |
| 편집 중 재조회 | **폼을 덮지 않는다.** 편집 화면에 들어온 시점의 값이 폼의 기준이다. `defaultValues` 는 마운트 때 한 번만 읽히므로 창 포커스·무효화로 재조회가 일어나도 폼 값은 그대로다. 그사이 다른 사용자가 바꾼 값과의 충돌은 저장 요청에서 서버가 판정한다 |
| effect 안의 reset | **`useEffect` 안에서 `form.reset` 을 부르지 않는다.** React Compiler 를 켰는지와 상관없이 금지한다. "한 번만 reset" 하려고 ref 로 막는 방식도 같다. `reset` 은 이벤트 핸들러와 mutation 콜백 안에서만 부른다 |
| 저장 성공 뒤 | **목록이나 상세로 이동해 폼을 언마운트하는 것이 기본이다.** 화면에 머무르는 폼은 mutation 의 `onSuccess`(훅의 무효화와 별개로 `mutate` 의 두 번째 인자로 준다)에서 저장한 값으로 `form.reset(저장한 값)` 을 한 번 불러 dirty 를 비운다. 칸마다 `resetField` 를 불러 정리하지 않는다 |

**effect reset 을 금지하는 이유(실측, 이슈 #145):** `reactCompiler: true` 프로덕션 빌드에서 effect 안의
`form.reset` 은 실행되지만 입력의 재등록이 일어나지 않아 값이 화면에 들어가지 않았다. 개발 서버와
tsc·빌드는 통과했고 e2e 시나리오 12건만 실패했다. 지금 React Compiler 를 끈 프로젝트도 나중에 켜는
순간 같은 결함이 다시 나므로 조건부로 허용하지 않는다.

**마운트 뒤 값을 바꾸지 않는 이유(실측):** Radix Select 는 마운트 직후 값이 바뀌면 `onValueChange("")` 를
불러 빈 값으로 덮었다. 첫 렌더부터 `defaultValues` 에 값이 들어 있으면 생기지 않는다.

```tsx
// ✅ content — 도착한 값으로 폼을 마운트한다
const { data } = useBanner(bannerId);
return <BannerEditForm initial={toBannerForm(data)} />;

// ✅ 폼 — 서버 값은 defaultValues 로만
const form = useForm<BannerForm>({ resolver: zodResolver(bannerSchema), defaultValues: initial });
const { mutate } = useUpdateBanner();
const onSubmit = (values: BannerForm) =>
  mutate({ id: bannerId, payload: toBannerUpdateRequest(values) }, {
    onSuccess: () => form.reset(values),   // 화면에 머무르는 폼만. 기본은 목록으로 이동한다
  });

// ❌ effect 안의 reset — Compiler 빌드에서 값이 비고, 재조회 때마다 편집 중인 값을 덮는다
useEffect(() => { if (data) form.reset(toBannerForm(data)); }, [data]);
```

## 인증 경계 — 쿠키 세션의 401 과 세션 종료 (ADR 0034)

HttpOnly 쿠키로 세션을 드는 제품(리프레시 쿠키 + 액세스 토큰)의 인증 경계다.
아래 '권한 경계' 절과는 **별개 축**이다 — 그 절은 "로그인한 사용자가 이 화면을 볼 수
있는가"(관리자 권한 맵)고, 이 절은 "세션이 살아 있는가"다. 경계는 세 겹이고 겹마다
판정 재료가 다르다:

| 겹 | 재료 | 규칙 |
|---|---|---|
| `middleware.ts` 1차 판정 | 쿠키 **유무**만 (엣지 — 서버 확인 불가) | 게스트↔보호 라우트 리다이렉트까지. **최종 판정이 아니다** — 죽은 쿠키도 통과시킨다. 최종은 서버 401 이다 |
| 세션 게이트 (`GET /me` 류) | 서버 응답 | 401 → 리프레시 1회 → 다시 401 이면 아래 **세션 종료 절차** |
| 개별 API 401 | 서버 응답 | 리프레시는 **뮤텍스로 1회만** — 동시 401 N 건이 리프레시 N 번을 부르면 회전 정책에서 나머지 N-1 이 전부 죽는다 |

**세션 종료 절차 (ADR 0034 · 쿠키 만료 주체는 ADR 0043 이 대체) — 순서가 곧 루프 방지다:**

1. **쿠키 만료는 BE 가 한다** — 로그아웃·리프레시 실패 **응답**이 인증 쿠키 전부
   (세션 마커 포함)를 Set-Cookie `maxAge: 0` 으로 덮는다 (`add-auth-feature.md` §F 2).
   FE 는 그 API 를 호출할 뿐 쿠키를 직접 만료시키지 않는다 — HttpOnly 라
   JS(`document.cookie`)로는 못 지우고, Route Handler 는 전면 금지다 (ADR 0043 이
   0034 1항을 대체했다).
2. **이동은 소프트 내비게이션** — 만료 응답을 받은 **뒤** `router.replace(랜딩)`.
   하드 리로드(`location.replace`/`location.href`)는 middleware 1차 판정과 다시 만나고,
   쿠키가 남아 있으면 보호 라우트 재리다이렉트 → 401 → 종료 → … **무한 새로고침
   루프**가 된다 (demo01 실측: 8초에 전체 페이지 이동 87회 — 이슈 #4).

**만료 후 재진입 (ADR 0042) — 쿠키 표를 그대로 구현하면 생기는 공백:**

액세스 쿠키(수명 짧음·`path=/`)와 리프레시 쿠키(수명 김·path 좁음)만 두면, 액세스
만료 뒤의 전체 내비게이션(새로고침·새 탭·북마크)에는 middleware 가 볼 쿠키가 하나도
안 실린다. 그래서 리프레시가 14일 살아 있어도 사실상 액세스 수명짜리 세션이 된다
(demo01 실측: 30분 idle 후 새로고침하면 랜딩으로 튕겼다, 이슈 #21). 해소는 **세션 마커
쿠키**다: 토큰이 아닌 값 없는 표식(httpOnly · `path=/` · 수명은 리프레시 쿠키와 같게)을
로그인 때 함께 발급하고, middleware 1차 판정의 재료는 이 마커의 **유무**다. 리프레시
실패(위 종료 절차)와 로그아웃에서 다른 인증 쿠키와 **함께** 지운다 — 마커만 남으면
그게 곧 죽은 쿠키 상태다. 발급 쪽 절차는 `playbooks/add-auth-feature.md` §F.

**인증·세션을 바꾸는 스펙은 만료 3경로를 수용 기준으로 둔다** (셋 다 e2e 로 판정 가능 —
demo01-web `e2e/auth.spec.ts` 실증). 기존 인증을 쓰기만 하는 화면·API 스펙은 3경로를 새 기준으로
두지 않고 기존 만료 여정을 회귀로 돌린다. 새 보호 라우트를 열면 그 라우트의 ② 만 기준으로 더한다
(`specs/_TEMPLATE.md` §3 · ADR 0075):

1. **머문 화면** — 만료 후 refetch/mutation 이 401 → 리프레시 1회(뮤텍스) → 복구
2. **전체 내비게이션** — 만료 후 새로고침·새 탭·북마크 진입이 로그인 상태로 복구
   (마커로 middleware 통과 → 서버 401 → 리프레시)
3. **리프레시 사망** — 루프 없이 비로그인(랜딩)으로 수렴 (위 종료 절차)

죽은 쿠키(리프레시 만료·서버 세션 소실)는 tsc·빌드·fe-check 전부가 통과한 채로
드러나는 부류다. `e2e-check` 의 **죽은 쿠키 스모크**가 이 상태를 기계로 판정한다
(middleware 실물이 읽는 쿠키명에 스테일 값을 심고 랜딩을 열어 이동 횟수를 센다.
쿠키명을 지어내지 않는다). Playwright 프로젝트는 '세션 만료 후 재진입' 여정을
`e2e/` 시나리오로도 세운다 (위 E2E 절 · 만료 3경로가 표준형이다).

## 권한 경계 — 등록하지 않으면 열린다

관리자 프론트의 `PermissionGuard` 는 **경로 → 메뉴 ID 를 못 찾으면 그냥 통과시킨다**:

```ts
const menuId = resolveRouteMenuId(pathname);          // 미등록이면 null
if (menuId !== null && !hasPermission(perm, menuId, READ)) return <Forbidden/>;
```

즉 **fail-open** 이다. 라우트를 만들고 `features/auth/route-permission.ts` 에 등록하지 않으면 그 화면은 권한 검사를 아예 받지 않는다.

**새 화면을 만들면 세 곳에 함께 등록한다.** 셋 다 빠뜨려도 화면은 정상 동작하고, 빌드·타입체크·생성기 어느 것도 잡지 않는다.

| 등록할 곳 | 빠뜨리면 |
|---|---|
| `constants/routes.ts` (`ROUTES`) | 경로 문자열이 화면에 흩어진다 — 파일이 없으면 만든다(기존 라우트도 함께 등재) |
| 사이드바 메뉴 | 화면은 있는데 들어갈 길이 없다 — 네비게이션이 아직 없는 프로젝트는 생길 때 소급 등록한다 |
| `features/auth/route-permission.ts` | **권한 검사 없이 열린다** ← 유일하게 보안 문제다 |

메뉴 ID(`ADMIN_MENU_ID`)는 **서버가 내려주는 권한 맵의 키**다. 모르면 지어내지 않는다 — 틀린 번호는 그 화면만 조용히 403 이 되거나, 반대로 검사를 통과시킨다.

권한 등록의 세 상태는 이렇게 가른다 (ADR 0007):

| 상태 | 표현 | fe-check |
|---|---|---|
| 권한 걸림 | `menuId: ADMIN_MENU_ID.{화면}` | 통과 |
| **의도한 공개** | `menuId: PUBLIC` — "검사 없이 연다"를 **결정하고 선언**한 것 | 통과 |
| 미결 (ID 미상) | **등록하지 않는다** — FAIL 을 남긴 채 담당에게 넘긴다 | FAIL — **정상 상태다.** 지우는 게 아니라 해소한다(ID 수령 또는 공개 결정). 임의 ID·주석 등록으로 지우는 것이 결함이다 |

`fe-check.sh` 가 마지막 행을 기계로 대조한다(가드된 서브트리의 모든 라우트 ↔ 규칙 — 주석 규칙은 세지 않고, 규칙 파일이 깨지면 FAIL 이다). 앞의 두 행은 "빠뜨리면 눈에 보이므로" 검사하지 않는다.

## 계약 경계 — 여기가 조용히 깨진다

백엔드가 응답 필드명을 바꾸면 **프론트는 예외 없이 `undefined` 를 받는다.** 타입은 컴파일 시점에만 있고 런타임에는 없다.

이 저장소에서 계약이 박히는 곳은 둘뿐이다:

| 무엇 | 어디 |
|---|---|
| 엔드포인트 경로 | `services/*/constants.ts` 의 `{도메인}_API` |
| 응답/요청 필드명 | `services/*/types.ts` |

**둘 다 도메인당 한 파일이라 전수 확인이 가능하다.** 백엔드 변경 통지를 받으면 이 두 곳만 보면 된다. 소비 사실은 `contracts.md` "소비하는 계약" 표에 등록한다 — 등록하지 않으면 제공 측이 바꿀 때 아무도 우리에게 알리지 않는다.

**서버가 응답에 내려준 URL(`imageUrl` 등)을 `<img src>` 같은 자리에 그대로 넣어 여는 경로도 소비다.** 이 경우에는 `constants.ts` 에 경로를 두지 않고, 소비 표에 행을 등록하되 비고 칸을 `[간접 소비]` 로 시작한다. 판정을 통과시키려고 쓰지 않는 상수를 두거나, 행을 소비 표 밖으로 옮기지 않는다. `fe-check` 는 이 행을 '표가 낡았다' 대조에서만 빼고, 앱 코드가 같은 경로를 직접 쓰기 시작하면 표식이 낡았다고 FAIL 한다 (ADR h0108 · 이슈 #405).

### BFF 는 없다 — 경로는 백엔드 경로 하나다 (ADR 0043 · 종전 이슈 #15 절 폐지)

Route Handler 전면 금지(위 Route Handler·BFF 절)로 브라우저 경로와 백엔드 경로의
이중화 자체가 없다. `services/*/constants.ts` 에는 백엔드 공개 경로(`/v1/...`)만
적고, 그것이 곧 소비 등록의 출처다. `/api/v1/*` 브라우저 경로 리터럴과 `app/api/**`
파일은 어디에 있든 결함이며 `fe-check` 가 잡는다 (전자는 경로 리터럴 판정, 후자는
존재 판정). `fe-check` 계약 대조의 `/api` 접두 정규화(이슈 #6)는 금지 이전 저장소의
장부를 읽는 호환으로만 남는다.

## 네이밍

`glossary.md` 가 SSOT다. 스택이 달라도 **같은 것은 같은 이름**이어야 한다 — 백엔드가 `registerDtm` 이면 프론트도 `registerDtm` 이다. 서버 응답 필드는 임의로 개명하지 않는다.

| 대상 | 규칙 |
|---|---|
| 파일 | kebab-case (`use-admins-queries.ts`, `query-key-factory.ts`) |
| 컴포넌트 | PascalCase |
| 훅 | `use` 접두 (`useCreateAdminAccount`) |
| 쿼리 옵션 | `{domain}QueryOptions` / `{domain}{Detail}QueryOptions` |
| 상수 객체 | SCREAMING_SNAKE (`ADMINS_API`, `ADMIN_ACCOUNT_STATUS`) |
| **화면 라우트 경로** | 리소스 **복수형** (back-office 실측, ADR 0015 — `/admins`, 등록 `/admins/new`, 상세 `/admins/[adminId]`, 수정 `/admins/[adminId]/edit`). 동적 세그먼트는 계약 필드명 그대로(`[adminId]` — `[id]` 아님). **기존 단수 라우트는 소급하지 않는다** — 이미 공유된 URL 을 깨뜨린다. 경로 문자열은 `constants/routes.ts` 의 `ROUTES` 에만 쓰며 동적 경로는 함수 항목(`ADMINS_DETAIL: (adminId) => …`)이다 |
| 화면 파일 | `{화면}-content.tsx` / `{화면}-view.tsx` / `{화면}-list-content.tsx` / `{화면}-list-view.tsx` — 화면 계층 절의 4단 구조 그대로 |
| 아이콘 컴포넌트 | `{Name}Icon` / 파일 `{이름}-icon.tsx` — `components/common/icons/` (SVG 아이콘 절. 단, 기존 패턴이 있는 프로젝트는 그 패턴이 우선이다) |

## 검증

기계 판정이 셋이고 서로를 대신하지 못한다: 정적 규약(`fe-check`) · 계약 실측
(`contract-check`) · 화면 실기동(`e2e-check`, Playwright 설치 프로젝트만 해당, ADR 0016).
그 바닥이 빌드와 타입체크다.

**빌드 명령은 lockfile 이 정한다** — `yarn.lock` 이면 `yarn`, `package-lock.json` 이면
`npm run`. lint 는 `package.json` 에 스크립트가 있을 때만 (없는 명령을 지시하지 않는다).

```bash
yarn typecheck   # 또는 npm run typecheck — 타입 오류가 여기서 잡힌다(스크립트가 없으면 build)
yarn build       # NEXT_PUBLIC_API_BASE_URL 이 있어야 한다(스캐폴드는 비면 멈춘다, ADR 0078). 구현자는 돌리지 않고 판정기(e2e-check)가 그 값을 주고 돈다
yarn lint        # lint 스크립트가 있는 프로젝트만
```

**lint 통로는 기본이 아니다.** 스캐폴드(`/new-fe-project`)는 ESLint 를 두지 않는다 — 이 저장소의
검증 통로는 **typecheck · build · `fe-check` · `e2e-check`** 넷이고 규약 판정은 `fe-check` 가 한다.
그래서 **ESLint 설정(`eslint.config.*`·`.eslintrc*`)이 없는 저장소에 `eslint-disable` 주석을 쓰지
않는다** — 아무것도 끄지 않는 죽은 주석이고 "lint 가 있다"는 거짓 신호다(`fe-check` 가 잡는다.
moviepedia2 실측: 세 슬라이스 연속 같은 부재가 보고되고 매번 다음 슬라이스로 넘어갔다). ESLint 를
들이는 것은 프로젝트 결정이다 — 들이면 설정 + `lint` 스크립트를 함께 얹고, 그때부터 그 판정은
lint 몫이다(`fe-check` 는 설정이 보이면 이 판정을 SKIP 한다).

**빌드 경고의 허용선.** `build` 는 오류로 판정하고 경고로 막지 않는다 — 그러나 경고를 무시하지도
않는다. **우리 코드에서 나는 경고**(미사용 import·타입 완화·의존성 배열)는 그 슬라이스에서 없앤다.
**프레임워크 deprecation 경고**(예: Next 16 `middleware → proxy`)는 마이그레이션이 별도 결정이라
슬라이스에서 손대지 않되, **처음 나타난 실행이 `context.md` Open questions 에 마이그레이션 항목으로
등록**한다 — 등록된 경고는 감사가 반복 보고하지 않고, 등록 없이 반복되는 경고는 규칙 부재가 아니라
미등록이다.

**타입체크를 통과했다고 계약이 맞는 것은 아니다.** `types.ts` 는 우리가 손으로 쓴 선언이라, 서버가 실제로 그 모양을 주는지는 검증하지 않는다. 그건 실호출로만 확인된다.

```bash
bash .claude/skills/contract-check/scripts/contract-check.sh .   # 선언 ↔ 실서버 응답
```

백엔드를 띄울 수 있으면 그 실호출을 손으로 치지 않는다 — 위 검사기가 `services/*/` 의
선언과 실제 응답을 대조한다 (필드·원시 타입·봉투 모양). 서버 위치는 `project.md`
`페어 백엔드` 절에서 온다. 띄울 수 없으면 미실행(2)이고, **미실행은 통과가 아니다** —
그 상태로 진행했다면 무엇이 미확인인지 남긴다.

**빌드·계약이 맞아도 화면이 그려지는 것은 아니다.** 하이드레이션 오류·클라이언트
예외·빈 렌더는 브라우저에서만 드러난다 — Playwright 가 설치된 프로젝트는 화면
실기동까지 판정한다 (위 E2E 절, ADR 0016):

```bash
bash .claude/skills/e2e-check/scripts/e2e-check.sh .   # 라우트 스모크 + e2e/*.spec.ts
```

**그려져도 Figma 와 같은 것은 아니다.** 화면 작업은 Figma 프레임 viewport 의 스크린샷을 참조와
대조하는 루프를 돌고 나서야 완료다 (Figma 재현 규칙 절, ADR 0027). 스크립트는 떠 있는 서버에
붙는다 — `e2e-check --keep` 이나 dev 서버를 먼저 띄운다:

```bash
bash .claude/skills/e2e-check/scripts/render-shot.sh . --route=/movies@1440x900   # → _workspace/render/
```
