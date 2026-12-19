---
name: link-component
description: "Figma 컴포넌트와 코드 컴포넌트를 Code Connect 매핑 파일(*.figma.ts)로 연결·등록하는 스킬. 노드 URL·소스·export 를 검증해 골격을 만들고 project.md 공통 컴포넌트 표를 함께 갱신한다. 'Code Connect 연결', '피그마 컴포넌트를 코드에 연결', '이 버튼은 우리 Button 이야', '컴포넌트 매핑 등록', '매핑 파일 만들어줘' 요청 시 사용할 것. 디자인 소스 등록은 link-design 이다."
---

# link-component — Figma 컴포넌트 ↔ 코드 컴포넌트 연결 (Code Connect)

구현 근거 규칙은 "Figma 컴포넌트가 코드 컴포넌트와 **연결돼 있으면** 반드시 그것을 쓴다"였다
(ADR 0026·0027). 그런데 **연결의 실체**가 없었다 — 구현자는 `12_design_spec.md` 의 손으로 적은
매핑 표에, 오케스트레이터는 기억에 의존했고, 화면마다 같은 대응을 다시 적었다. 이 스킬은 그
연결을 **저장소 안의 파일**로 만든다: `*.figma.ts` — 헤더 3줄(url·source·component)이 매핑의
SSOT 고, 본문(parserless 템플릿)이 Figma 속성을 코드 props 로 옮기는 규칙이다 (ADR 0028).

## 형식 — parserless 템플릿 한 가지만

```ts
// url=https://www.figma.com/design/<KEY>/<name>?node-id=12-34
// source=components/common/button.tsx
// component=Button
import figma from 'figma'
const instance = figma.selectedInstance

const label = instance.getString('Label')
const variant = instance.getEnum('Variant', { 'Primary': 'primary', 'Secondary': 'secondary' })

export default {
  example: figma.code`<Button variant="${variant}">${label}</Button>`,
  imports: ['import { Button } from "@/components/common/button"'],
  id: 'button',
  metadata: { nestable: true },
}
```

| 규칙 | 내용 |
|---|---|
| 파일 | 코드 컴포넌트 **옆**, `<basename>.figma.ts` (`button.tsx` → `button.figma.ts`). `.figma.tsx` + `figma.connect()`(parser 형식)는 쓰지 않는다 — 발행 통로가 다르고 둘이 섞이면 어느 쪽이 살아 있는지 모른다 |
| 헤더 | `// url=`(node-id 필수) · `// source=` · `// component=` — 이 셋이 SSOT. 스크립트와 판정기가 파싱한다 |
| 속성 | Figma 속성마다 대응하는 코드 prop 으로: TEXT→`getString`, VARIANT→`getEnum`(**모든 값**을 적는다 — 빠진 값은 undefined 로 조용히 깨진다), BOOLEAN→`getBoolean`, INSTANCE_SWAP→`getInstanceSwap`+`executeTemplate`, SLOT→`getSlot`. **코드 Props 에 없는 속성은 지어내지 않고 뺀다** |
| tsc | 템플릿은 Figma 런타임이 실행한다 — 앱 `tsconfig.json` `exclude` 에 `**/*.figma.ts` (스크립트가 넣는다). `import figma from 'figma'` 가 앱 빌드에 보이면 "모듈 없음"으로 죽는다 |
| 편집기 타입 | `@figma/code-connect` 를 설치하고 `types` 에 `@figma/code-connect/figma-types` 를 넣으면 자동완성이 된다 — **선택**이고 사람 결정(설치는 네트워크, `types` 는 전역 타입 범위를 바꾼다) |

플러그인 스킬 `figma:figma-code-connect` 가 설치돼 있으면 **템플릿 본문은 그 절차를 따른다** — 같은
parserless 형식이다. 없으면 위 표와 `references/` 없이도 이 문서의 규칙으로 쓴다.

## 절차

**1. 전제** — `project.md` 에 `## 디자인 소스` 절이 있어야 한다 (없으면 `/link-design` 먼저). 컴포넌트 노드
URL(`?node-id=` 포함)과 코드 컴포넌트 경로가 필요하다. **어느 쪽도 추측하지 않는다** — 노드 URL 은 사용자·
피그마 MCP(`get_code_connect_suggestions` 가 unmapped 컴포넌트의 `mainComponentNodeId` 를 준다)에서,
코드 경로는 저장소 검색(`packages/ui` → `components/ui/` → `components/common/`)으로 찾고 **사용자에게 확인**한다.

**2. 등록 (스크립트 — 결정적)**

```bash
bash .claude/skills/link-component/scripts/link-component.sh <프론트-프로젝트> <피그마-노드-URL> <코드-컴포넌트-경로> \
  [--component=Button] [--id=button] [--dry-run]
```

검증·생성: URL 파일 키·node-id 파싱(없으면 거부) · 소스 실존·export 실존(없으면 거부, 여러 개면 `--component`
요구) · `*.figma.ts` 골격 생성(있으면 헤더 url 만 갱신, 본문 보존; 다른 컴포넌트에 매핑돼 있으면 거부) ·
`tsconfig.json` exclude · `project.md` `### 공통 컴포넌트 ↔ 노드` 행 upsert(컴포넌트 기준, 손으로 쓴 비고 보존).

**3. 본문 채우기 (LLM — 속성 목록이 필요하다)**

| 상황 | 속성 목록의 출처 |
|---|---|
| 피그마 MCP 가 있다 (메인 세션) | `get_context_for_code_connect`(fileKey, nodeId) — 속성 이름·타입·VARIANT 값 전부 |
| 서브에이전트(구현자)가 채운다 | 오케스트레이터가 1-0b 에서 `12_design_spec.md` **"Figma 컴포넌트 속성"** 표에 적어 하달한 것 |
| MCP 가 없다 | 사람이 Figma 의 속성 패널을 붙여넣는다 — 도구 유무로 흐름이 끊기지 않는다 (ADR 0015) |

골격의 `TODO(link-component)` 주석을 지우고 `example` 을 실제 매핑으로 바꾼다. 남겨 두면 판정기가 잡는다 —
골격 그대로는 매핑이 아니라 매핑의 약속이다.

**4. 판정**

```bash
bash .claude/skills/link-component/scripts/code-connect-check.sh <프론트-프로젝트> [--json=<파일>]
```

헤더 3줄 · source 실존·export · `figma.code`·`id` · TODO 잔존 · id 유일 · project.md 등록 · `.figma.tsx` 부재.
`0` 통과 / `1` 결함 / `2` 매핑 파일 없음(미실행). 화면 작업의 기계 게이트(fe-check)와 나란히 돈다.

**5. 발행 — 사람이 요청할 때만.** Figma 에 쓰는 외부 행위라 기본 절차에 넣지 않는다 (커밋·푸시가 사람인
것과 같은 선, ADR 0004). 요청받으면 메인 세션에서 MCP `send_code_connect_mappings`(또는 건별
`add_code_connect_map`)에 헤더의 nodeId·source·componentName·label(React)과 템플릿 본문을 실어 보낸다.
전제: Org/Enterprise 플랜, 컴포넌트가 팀 라이브러리에 **published**. 안 되면 사유를 적고 멈춘다 — 발행 전에도
저장소 안 매핑은 구현 근거로 유효하다(구현자는 파일로 컴포넌트를 찾는다).

## 누가 읽는가

- `front-dev-team` 1-0b — `*.figma.ts` 헤더(+ MCP `get_code_connect_map`)로 **컴포넌트 매핑 표**를 만들어
  `12_design_spec.md` 에 하달한다. 신규 공통 컴포넌트가 Figma 컴포넌트에 대응하면 그 속성 목록도 함께
- `frontend-implementer` — 매핑된 컴포넌트는 반드시 그것을 쓴다(ADR 0027). 공통 컴포넌트를 새로 만들고 Figma
  컴포넌트가 있으면 `.figma.ts` 를 **함께** 만든다 (`/link-component` + 속성 표로 본문)
- `convention-auditor` F10 — 매핑이 있는데 다른 컴포넌트를 썼다 / 신규 공통 컴포넌트인데 매핑이 없다

## 하지 않는 것

| 안 한다 | 이유 |
|---|---|
| 노드·컴포넌트 추측 | 틀린 매핑은 미매핑보다 나쁘다 — Figma 에서 존재하지 않는 코드를 가리킨다 |
| `.figma.tsx` / `figma.connect()` | parser 형식 — 발행 통로가 다르다. 한 형식만 |
| `@figma/code-connect` 설치·`types` 추가 | 네트워크·전역 타입 범위 — 사람 결정. 스크립트는 `exclude` 만 |
| 자동 발행 | Figma 쓰기는 외부 행위 — 요청 시에만, MCP 로 |
| `figma.config.json` 생성 | CLI(parser) 발행용이다. parserless + MCP 통로에는 필요 없다 — 쓰는 팀이 손으로 |

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

Figma 컴포넌트와 코드 컴포넌트를 Code Connect 매핑 파일(*.figma.ts, parserless 템플릿)로 연결·등록하는 스킬. 노드 URL·소스 실존·export 를 검증해 골격을 만들고 tsconfig exclude·project.md 공통 컴포넌트 표를 함께 처리하며, 속성↔props 매핑은 Figma 속성 목록(MCP 또는 사람)으로 채운다. 'Code Connect 연결', '피그마 컴포넌트를 코드에 연결', '이 버튼은 우리 Button 이야', '컴포넌트 매핑 등록', '매핑 파일 만들어줘' 요청 시 사용할 것. 매핑 판정은 같은 번들의 code-connect-check, Figma 발행은 사람이 요청할 때만 MCP 로. 디자인 소스 등록은 link-design 이다.
