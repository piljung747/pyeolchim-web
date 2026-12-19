---
description: Figma 컴포넌트 ↔ 코드 컴포넌트 Code Connect 연결 — *.figma.ts 골격 생성·tsconfig exclude·project.md 공통 컴포넌트 표 upsert (link-component.sh)
argument-hint: <피그마-노드-URL> <코드-컴포넌트-경로> [--component=이름] [--id=슬러그] [--dry-run]
disable-model-invocation: true
---

`link-component` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 인자 해석**

| 위치 | 값 | 없으면 |
|---|---|---|
| 1번째 | 피그마 **컴포넌트 노드** URL (`?node-id=` 포함) | **묻는다.** 파일 URL 만으로는 어느 컴포넌트인지 알 수 없다 — 추측하지 않는다 |
| 2번째 | 코드 컴포넌트 경로 (`components/common/button.tsx` 등) | 저장소를 검색해 후보를 보이고 **확인받는다** |
| `--component=` | 소스가 여러 컴포넌트를 export 할 때 하나 | 하나뿐이면 자동 |
| `--id=` | Code Connect id | 컴포넌트 이름의 kebab-case |
| `--dry-run` | 만들 파일·행만 출력 | - |

대상 프론트 프로젝트는 현재 작업 디렉토리다. `project.md` 에 `## 디자인 소스` 절이 없으면 `/link-design` 이 먼저다.

**2. 실행**

```bash
bash .claude/skills/link-component/scripts/link-component.sh . <피그마-노드-URL> <코드-컴포넌트-경로> [--component=…]
```

**3. 본문 채우기** — 골격의 `TODO(link-component)` 를 Figma 속성 ↔ props 매핑으로 바꾼다. 속성 목록은 피그마 MCP
`get_context_for_code_connect`(있으면) 또는 사용자가 붙여넣은 것을 쓴다. 플러그인 스킬 `figma:figma-code-connect` 가 있으면
그 절차를 따른다. **코드 Props 에 없는 속성은 지어내지 않는다.**

**4. 판정·보고** — `bash .claude/skills/link-component/scripts/code-connect-check.sh .` 를 돌리고 출력을 그대로 옮긴다.

## 주의

- **발행은 하지 않는다.** Figma 에 쓰는 것(`send_code_connect_mappings`)은 사용자가 따로 요청할 때만 한다. 이 커맨드는 저장소 안의 연결까지만 맡는다 (ADR 0028).
- `.figma.tsx`(parser 형식)는 만들지 않는다. 한 형식만 쓴다.
- `@figma/code-connect` 설치와 `tsconfig` `types` 는 사람이 결정한다. 스크립트는 `exclude` 만 넣는다.
