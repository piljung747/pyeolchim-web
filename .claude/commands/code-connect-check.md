---
description: Code Connect 매핑 파일(*.figma.ts) 판정 — 헤더·소스 실존·export·id 유일·TODO 잔존·project.md 등록·parser 형식 부재 (code-connect-check.sh, 0/1/2)
argument-hint: [<프로젝트>] [--json=<파일>]
disable-model-invocation: true
---

`link-component` 스킬의 판정기를 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 실행** — 대상 프론트 프로젝트는 현재 작업 디렉토리다.

```bash
bash .claude/skills/link-component/scripts/code-connect-check.sh . [--json=<파일>]
```

**2. 보고** — 출력을 그대로 옮긴다. 종료 코드를 가른다:

| 코드 | 뜻 | 보고 |
|---|---|---|
| `0` | 판정한 매핑이 전부 실물과 맞는다 | 통과. 단 **Figma 발행 여부·published 여부는 판정 밖**임을 함께 적는다 |
| `1` | 결함 — 헤더 누락·source 없음·export 불일치·TODO 잔존·id 중복·미등록·`.figma.tsx` | 항목별로 그대로 |
| `2` | 매핑 파일이 없다 | **미실행**. 통과로 적지 않는다 — 연결은 `/link-component` |

## 주의

- 저장소 안의 판정이다. Figma 쪽 상태는 MCP `get_code_connect_map` 이나 사람이 본다 (ADR 0028).
- `--json` 은 0/1 에서만 쓰인다. 미실행에는 보고서가 없다 (ADR 0011).
