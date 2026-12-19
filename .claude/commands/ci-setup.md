---
description: CI 게이트·릴리스 워크플로 렌더 — 스택 감지 후 harness-gate.yml 생성(게이트 구성은 graph.yaml SSOT — ADR 0019), --release 면 release-please 시멘틱 릴리즈 한 벌(ADR 0020), --add-review 면 기존 게이트에 컨벤션 리뷰 잡만 덧붙임(조언 — ADR 0047), --no-review 면 리뷰 잡을 렌더하지 않음(이슈 #106)
argument-hint: [<대상>] [--stack=backend|frontend] [--release] [--add-review] [--no-review]
disable-model-invocation: true
---

`ci-setup` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 대상 확인**

첫 위치 인자가 없으면 현재 작업 디렉토리를 대상으로 본다.
스택은 스크립트가 실물에서 감지한다. 감지하지 못하면 거부하고 `--stack=` 을 안내한다.

**2. 실행**

```bash
bash .claude/skills/ci-setup/scripts/ci-setup.sh <대상> [--stack=backend|frontend] [--release] [--add-review] [--no-review]
```

'시멘틱 릴리즈'·'버전 관리'·'릴리스 자동화' 가 걸린 요청이면 `--release` 를 쓴다.
그러면 release-please 한 벌(워크플로·설정·매니페스트)이 함께 렌더된다 (ADR 0020).

'PR 자동 리뷰'·'리뷰 잡 켜줘'·'리뷰 트리거 갱신' 이 걸린 요청이면 `--add-review` 를 쓴다.
이미 있는 게이트에 리뷰 잡을 덧붙이고, 잡이 이미 있으면 트리거만 갱신한다. 어느 경우든 `ready_for_review`
추가와, base 변경을 받는 `harness-gate-base-change.yml` 파생이 함께 일어난다 (ADR 0047 · 스펙 0019 · 이슈 #127).

'리뷰는 빼줘'·'PR 리뷰 안 쓴다'·'컨벤션 리뷰 끄고 렌더' 가 걸린 요청이면 `--no-review` 를
쓴다. 리뷰 잡이 아예 들어가지 않으므로 체크도 미실행 코멘트도 생기지 않는다 (이슈 #106).
**게이트가 이미 있으면 이 옵션으로 리뷰 잡을 뺄 수 없다**. 그 경우는 거부되므로, 사람이
`harness-gate.yml` 에서 `review` 잡을 지우도록 안내한다.

**3. 검증** — `graph-check` 로 워크플로가 부를 정의를 대조한다.

**4. 보고** — 종료 코드를 그대로 읽는다.

| 종료 코드 | 의미 | 보고 |
|---|---|---|
| `0` | 적용 | 생성 파일과 **사람 몫**(러너·버전 확인, 커밋, Tier 2 옵트인 / 릴리스면 매니페스트 버전 맞춤·릴리스 PR 머지·PAT 결정)을 함께 보고 |
| `1` | 거부 | 사유를 그대로 옮긴다 — 기존 워크플로가 있으면 덮지 않는 것이 정상이다 |

## 주의

- CI 도입 여부는 대상 팀 결정이다 (ADR 0005). 이 커맨드는 표준 모양을 놓을 뿐이다.
- 릴리스 확정은 **release-please 가 만든 릴리스 PR 을 사람이 머지**하는 것뿐이다.
  태그를 손으로 만들거나 자동 머지를 얹지 않는다 (ADR 0020).
- 워크플로에 판정기 목록을 손으로 추가하지 않는다. 목록의 SSOT 는 `graph.yaml`
  이고 `ci-gate.sh` 가 읽는다. 워크플로에 적는 순간 하네스 갱신과 어긋난다.
- 커밋·푸시는 사람이 한다 (ADR 0004).
