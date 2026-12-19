---
description: 프론트를 띄워 브라우저로 판정 — 전 정적 라우트 스모크(HTTP·JS 오류·빈 렌더) + e2e/*.spec.ts 시나리오 (e2e-check.sh)
argument-hint: [<프로젝트>] [--app=<앱>] [--base=<BE URL>] [--port=3311] [--no-build] [--keep] [--json=<파일>]
disable-model-invocation: true
---

`e2e-check` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 실행** — 대상 프론트 프로젝트는 현재 작업 디렉토리다.

```bash
bash .claude/skills/e2e-check/scripts/e2e-check.sh . [--base=<BE URL>] [--port=<포트>] [--no-build] [--keep] \
  [--spec=<이름,…>] [--grep=<패턴>] [--no-smoke] [--json=<파일>]
```

바뀐 화면만 다시 볼 때는 `--spec`·`--grep`·`--no-smoke` 로 좁힌다. Playwright 를 직접 부르지
않는다. 좁힌 실행은 `일부 실행` 으로 보고한다 (SKILL.md `### 범위를 좁힌 실행`).

백엔드 위치는 `--base` > 페어 등록(`/link-backend` 가 쓴 project.md 절) 순이다.
둘 다 없거나 서버가 내려가 있어도 **미실행이 아니다**. 렌더·JS 오류는 판정되고
API 의존 판정만 SKIP 으로 남는다. 포트를 추측해서 넣지 않는다.

**2. 보고** — 종료 코드를 그대로 읽는다. `0` 통과 / `1` 결함(항목을 그대로 옮긴다) /
`2` 미실행(사유를 명시하고, 배선 없음이면 `--e2e` 옵트인·배선 한 벌, 브라우저 없음이면
`npx playwright install chromium` 까지 적는다).

**3. 결함 후속** — JS/콘솔 오류·빈 렌더는 `_workspace/e2e/` 의 로그(route-smoke.txt·
next.log·playwright.err)로 원인을 좁힌 뒤 수정하고 재실행으로 0 을 확인한다.

## 주의

- 생성된 프로젝트 안에서 쓴다 (프론트 스택에 배포된다). 정적 규약은 `/fe-check`,
  계약 실측은 `/contract-check` 다. 이 셋은 서로를 대신하지 못한다.
- 여기서 잡는 것은 전부 **빌드가 통과한 채로 브라우저에서만 드러나는** 부류다
  (하이드레이션 오류·클라이언트 예외·빈 렌더).
- 판정은 "죽지 않고 그려진다"까지다. 디자인 일치(피그마 대조)는 사람 몫이고,
  `--keep` 으로 남긴 서버가 그 육안 확인의 입구다.
- 동적 라우트(`[id]`)는 SKIP 이다. 표본 id 를 지어내지 않는다. 그 화면은
  `e2e/*.spec.ts` 시나리오로 판정한다.
