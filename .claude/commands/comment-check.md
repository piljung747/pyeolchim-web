---
description: 주석 규약 기계 판정 — 추적 없는 TODO/FIXME·죽은 코드 주석은 FAIL, 단계 번호·JSX 라벨·빈 @param·긴 블록은 경고 (comment-check.sh)
argument-hint: [--base=<git ref>|--all] [--json=<파일>]
disable-model-invocation: true
---

`comment-check` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 실행** — 대상 프로젝트는 현재 작업 디렉토리다.

```bash
bash .claude/skills/comment-check/scripts/comment-check.sh . [--base=<git ref>|--all] [--json=<파일>]
```

**2. 보고** — 종료 코드를 그대로 읽는다. `0` 통과 / `1` 결함(항목을 그대로 옮긴다) /
`2` 미실행(판정할 소스 없음. 사유를 명시한다. **통과로 적지 않는다**).

**3. 결함 후속** — 주석-전용 수정(TODO 식별자 보강·죽은 코드 주석 삭제)은 그 자리에서 고치고
재실행으로 0 을 확인한다. 경고 축은 리팩터링 후보다. 규칙은 `claude_docs/conventions/comment.md` 에 있다.

## 주의

- 통과는 "형태 축 깨끗"이지 "주석 규약 전부 준수"가 아니다. 의미 판정(재진술·Why 부재)은
  `comment-guardian`·감사(교차비교 22번)의 몫이다 (ADR 0048).
- 기본은 **미커밋 변경분**이다(ADR 0019 와 같은 선). `--base=origin/master` 는 그 ref 대비 커밋된 변경분, `--all` 은 전체 스캔(실측 183초, 변경분은 2초).
- `--json=<파일>` 은 외부 오케스트레이터용이다. 미실행(2)에는 쓰지 않는다.
