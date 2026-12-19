---
description: 프론트 types.ts 선언을 실서버 GET 응답과 기계 대조 — 필드·타입·봉투 판정 (페어 백엔드 또는 --base, contract-check.sh)
argument-hint: [--base=<URL>] [--token=<JWT>] [--domain=<이름>] [--sample=<도메인>:<값>] [--sample=<도메인>.<키>:?<쿼리>] [--plan] [--json=<파일>]
disable-model-invocation: true
---

`contract-check` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 실행** — 대상 프론트 프로젝트는 현재 작업 디렉토리다.

```bash
bash .claude/skills/contract-check/scripts/contract-check.sh . [--base=<URL>] [--token=<JWT>] [--domain=<이름>] [--sample=<도메인>:<값>] [--sample=<도메인>.<키>:?<쿼리>] [--plan] [--json=<파일>]
```

서버 위치는 `--base` > 페어 등록(`/link-backend` 가 쓴 project.md 절) 순이다.
둘 다 없으면 스크립트가 미실행(2)으로 끝난다. 그때 사용자에게 백엔드 위치를 묻고
`/link-backend` 등록을 권한다. **포트를 추측해서 넣지 않는다.**

**2. 보고** — 종료 코드를 그대로 읽는다. `0` 통과 / `1` 계약 불일치(항목을 그대로
옮긴다) / `2` 미실행(사유를 명시하고, 서버 다운이면 페어 경로에서 기동하는 수단까지 적는다).

**3. 불일치 후속** — types.ts 를 실측에 맞추고 contracts.md 소비 행을 갱신한 뒤
재실행으로 0 을 확인한다.

## 주의

- tsc·빌드·`/fe-check` 통과는 이 판정을 대신하지 못한다. 여기서 잡는 것이 정확히
  "전부 통과인데 틀린" 부류이기 때문이다 (크로스 스택 E2E 실측 3필드 어긋남).
- GET 만 호출하므로 서버 상태를 바꾸지 않는다. 표본 0건이면 데이터를 만든 뒤 재실행한다.
- 인증 401/403 은 결함이 아니라 SKIP 이다. 이때는 `--token` 또는 서비스 포트 직결로 재실행한다.
