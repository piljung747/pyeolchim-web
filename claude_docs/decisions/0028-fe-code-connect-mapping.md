# 0028. Figma 컴포넌트 ↔ 코드 컴포넌트 연결은 Code Connect 매핑 파일(`*.figma.ts`, parserless)로 — 헤더가 SSOT, 등록은 `/link-component`, 판정은 `code-connect-check`, 발행은 사람이 요청할 때만

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-08-29 |
| 관련 | ADR 0026(컴포넌트 구현 축 — 기존 디자인 시스템 > 신규), ADR 0027("Code Connect 로 연결된 컴포넌트는 반드시 그것" + 미확정 "매핑의 등록 자리"를 이 ADR 이 해소), ADR 0021(디자인 소스 절 — `### 공통 컴포넌트 ↔ 노드` 소절의 자리), ADR 0004(외부 쓰기는 사람 — 발행 규칙의 출처), ADR 0015(없는 도구를 지시하지 않는다), ADR 0011(판정기 계약 0/1/2·--json), `conventions/frontend.md` Figma 재현 규칙 절 |

## 맥락

ADR 0026 이 "컴포넌트는 기존 디자인 시스템 > 신규"를, ADR 0027 이 "Figma 컴포넌트가 코드
컴포넌트와 **연결돼 있으면** 반드시 그것을 쓴다"를 규칙으로 올렸다. 그런데 **연결의 실체가
없었다**:

- `12_design_spec.md` 의 컴포넌트 매핑 표는 오케스트레이터가 화면마다 **손으로 다시** 적는
  휘발 산출물이다(`_workspace/`). 같은 `Button` 을 화면 셋이 쓰면 세 번 적고, 셋이 다르게 적을
  수 있다. moviepedia2 는 `project.md` 에 `### 공통 컴포넌트 ↔ 노드` 소절을 손으로 만들어 버텼다
  (Stars·ResultRow·SearchBar·SortTab·TabBar) — 노드 id 는 있지만 **코드 쪽 파일·이름**은 없다.
- Figma 에는 그 연결을 저장하는 통로가 있다 — **Code Connect**. 컴포넌트에 코드 스니펫을 붙여
  Dev Mode 와 MCP(`get_code_connect_map`)가 "이 노드는 이 코드"라고 답하게 한다. 요청자가 이것을
  쓰게 해달라고 했다.
- Code Connect 는 형식이 둘이다: **parser 형식**(`*.figma.tsx` + `figma.connect()`, npm
  `@figma/code-connect` CLI 로 발행)과 **parserless 템플릿**(`*.figma.ts` + `` figma.code`…` ``,
  MCP `send_code_connect_mappings` 로 발행). 이 환경의 피그마 플러그인 스킬(`figma:figma-code-connect`)은
  parserless 만 쓰고 `.figma.tsx` 를 명시적으로 거부한다.

제약 셋이 선택지를 좁혔다. ① 서브에이전트는 MCP 를 못 부른다 — 매핑은 **파일**이어야 구현자가
읽는다. ② Figma 에 쓰는 것은 외부 행위고 플랜(Org/Enterprise)·published 여부에 묶인다 — 기본
절차에 넣으면 못 하는 환경에서 흐름이 끊긴다. ③ 템플릿은 Figma 런타임이 실행하는 파일이라 앱
`tsc` 가 보면 `import figma from 'figma'` 에서 죽는다 — 배선 없이 파일만 놓으면 빌드가 깨진다.

## 결정

**Figma 컴포넌트 ↔ 코드 컴포넌트의 연결은 코드 컴포넌트 옆의 `*.figma.ts`(parserless 템플릿)
파일이고, 그 헤더 3줄(`// url=` · `// source=` · `// component=`)이 매핑의 SSOT 다.** 다섯을 정한다.

1. **형식은 parserless 한 가지다.** `.figma.tsx`/`figma.connect()` 는 쓰지 않는다 — 둘이 섞이면
   발행 통로가 갈리고 어느 쪽이 살아 있는지 모른다. 플러그인 스킬·MCP 통로와 같은 형식이라 템플릿
   본문 작성은 그 스킬(있으면)에 맡기고, 하네스는 **골격·등록·판정·절차**를 맡는다.
2. **등록은 `/link-component` (결정적 스크립트).** 노드 URL 파싱(파일 키·node-id — 없으면 거부),
   소스 실존·export 실존(없으면 거부, 여러 개면 `--component` 요구), `<basename>.figma.ts` 골격
   생성(있으면 헤더 url 만 갱신·본문 보존, 다른 컴포넌트에 매핑돼 있으면 거부), `tsconfig.json`
   `exclude` 에 `**/*.figma.ts`, `project.md` `### 공통 컴포넌트 ↔ 노드` 행 upsert(컴포넌트 기준,
   손으로 쓴 비고 보존 — link-design 이 그 소절을 보존하는 것과 짝). **속성 ↔ props 본문은
   스크립트가 쓰지 않는다** — Figma 속성 목록이 필요하고 그것은 MCP(`get_context_for_code_connect`)
   또는 사람에게서 온다. 골격은 `TODO(link-component)` 를 남기고, 그 잔존은 판정기가 잡는다.
3. **판정은 `code-connect-check` (판정기, 0/1/2, `--json`).** 헤더 3줄 · source 실존·export ·
   `figma.code`·`id` · TODO 잔존 · id 유일 · project.md 등록 · `.figma.tsx` 부재. 매핑 파일이 없으면
   미실행(2). Figma 쪽(발행 여부·published)은 판정하지 않는다 — 네트워크·플랜에 묶인다.
   `link-component` 의 gate 이고 화면 작업의 기계 게이트(6번)에 fe-check 와 나란히 선다.
4. **발행은 사람이 요청할 때만.** Figma 에 쓰는 것(`send_code_connect_mappings`·`add_code_connect_map`)은
   커밋·푸시와 같은 급의 외부 행위다(ADR 0004). 요청받으면 메인 세션이 MCP 로 헤더의 nodeId·
   source·componentName·label(React)과 본문을 보낸다. 발행 전에도 저장소 안 매핑은 **구현 근거로
   유효**하다 — 구현자는 파일로 컴포넌트를 찾는다(MCP 가 아니라).
5. **소비 자리 셋.** ① `front-dev-team` 1-0b — `*.figma.ts` 헤더(+ MCP `get_code_connect_map`)로
   컴포넌트 매핑 표를 `12_design_spec.md` 에 하달하고, 신규 공통 컴포넌트 후보가 Figma 컴포넌트에
   대응하면 그 **속성 표**도 함께 적는다(구현자가 본문을 채울 재료). ② `frontend-implementer` —
   컴포넌트를 놓기 전 `**/*.figma.ts` 를 검색해 매핑된 것을 쓰고, 공통 컴포넌트를 새로 만들고
   Figma 컴포넌트가 있으면 `.figma.ts` 를 **함께** 만든다. ③ 감사 F10 — 매핑이 있는데 다른 것을
   썼다 / 신규 공통인데 대응 Figma 컴포넌트가 있고 매핑이 없다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| parser 형식(`*.figma.tsx` + `figma.connect()`, npm CLI 발행) | 이 환경의 플러그인 스킬·MCP 발행 통로가 parserless 다 — 하네스만 다른 형식을 쓰면 스킬이 만든 파일과 하네스가 만든 파일이 한 저장소에 공존한다. CLI 발행은 토큰(`FIGMA_ACCESS_TOKEN`)·devDep 설치가 전제라 "없는 도구" 경계도 더 넓다 |
| 매핑을 `project.md` 표에만 적기 (파일 없음) | 표는 사람용 인벤토리지 Figma 가 읽는 것이 아니다 — Dev Mode·MCP 가 "이 노드는 이 코드"라고 답하려면 템플릿이 있어야 한다. 표는 위치(포인터)로 남긴다 |
| 자동 발행 (등록 = 발행) | Figma 쓰기는 외부 행위 + Org/Enterprise 플랜·published 전제 — 못 하는 환경에서 등록 자체가 실패한다. 저장소 안 연결과 Figma 쪽 발행을 분리하면 전자는 항상 되고 후자는 요청 시 |
| 스크립트가 템플릿 본문까지 생성 (props 인터페이스를 파싱해 매핑 추정) | Figma 속성 이름·VARIANT 값은 코드에 없다 — 추정하면 빠진 값이 undefined 로 조용히 깨진다(플러그인 스킬의 "exhaustive variant" 규칙). 속성 목록 없이는 골격까지가 정직하다 |
| `tsconfig` `types` 에 `@figma/code-connect/figma-types` 자동 추가 | `types` 를 지정하면 전역 타입 포함 범위가 그 목록으로 좁혀진다(다른 `@types/*` 전역이 빠진다) + 패키지 설치가 전제. `exclude` 는 부작용 없이 빌드만 지킨다 — 편집기 타입은 사람 옵트인 |
| 새 스킬 없이 `link-design --map` 에 컴포넌트를 함께 | link-design 은 화면(라우트)↔노드 등록이고 파일을 만들지 않는다. 컴포넌트는 소스 실존·export·tsconfig·매핑 파일이 걸려 검증 축이 다르다 — 섞으면 거부 규칙이 두 벌이 된다 |
| 판정을 fe-check 에 흡수 | fe-check 는 화면 규약(계층·계약·권한)이고 매핑 파일이 없는 프로젝트가 대부분이다 — 흡수하면 fe-check 가 매번 SKIP 을 찍는다. 별도 판정기가 미실행(2)으로 정직하다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 | 스킬 1(스크립트 2)·커맨드 2·ADR·규약 절·오케스트레이터 1-0b/6·구현자·플레이북·F10/11·graph.yaml 노드 2·install 목록·AGENTS 표·회귀 1 |
| 매핑 파일이 쌓인 뒤 | 파일은 코드 컴포넌트 옆이라 지우면 끝이다(앱 빌드 밖). Figma 에 발행된 것은 `unpublish` 가 따로 필요하다 — 발행을 요청 시로 둔 이유 |

## 결과

- 반영: `.claude/skills/link-component/`(SKILL + `link-component.sh` + `code-connect-check.sh`),
  `commands/link-component.md`·`code-connect-check.md`, `conventions/frontend.md`(Figma 재현 규칙
  절 "기존 컴포넌트" → Code Connect), `playbooks/fe-add-screen.md`(3번), `frontend-implementer`,
  `front-dev-team` 1-0b·6, `fullstack-dev-team` Phase 5, `convention-audit` F10 + `convention-auditor`
  11, `link-design` SKILL(소절 소유 이관), `graph.yaml`(mutator + verifier), `install.sh`
  FRONTEND_SKILL/CMD, `AGENTS.md`, `selftest.sh` 회귀 1건, ADR 0027 미확정 해소, `context.md`
- 이 결정 때문에 **할 수 없게 된 것**: 매핑을 `12_design_spec.md` 에만 적고 넘기는 것. `.figma.tsx`
  를 만드는 것. 등록이 Figma 발행을 함의한다고 보는 것. 골격(TODO)을 매핑으로 세는 것
- 이 결정이 **미루는 것**: 발행 상태의 기계 판정, 템플릿 실행 검증, 스토리북 라벨 등 React 외 label

## 확정하지 않은 것

- **발행 상태의 판정** — `get_code_connect_map`(MCP) 결과와 저장소 `*.figma.ts` 를 대조하는 검사.
  MCP 는 메인 세션에만 있어 판정기(스크립트)로는 못 만든다 / 발행이 실제로 반복되면 오케스트레이터
  절차로
- **템플릿 실행 검증** — 템플릿이 만드는 코드가 실제 컴파일되는지. Figma 런타임 밖에서 돌릴 통로가
  없다 / 플러그인 스킬이 로컬 실행기를 노출하면
- **편집기 타입 배선** — `@figma/code-connect` devDep + `types` 를 스캐폴딩 옵트인(`--code-connect`)으로
  둘지. 지금은 사람 결정 / 매핑 파일을 쓰는 프로젝트가 둘 이상 되면
- **라벨** — 지금은 React 하나. 스토리북·Web Components 라벨을 쓰는 프로젝트가 나오면 `--label`