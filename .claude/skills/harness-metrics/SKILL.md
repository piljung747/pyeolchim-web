---
name: harness-metrics
description: "게이트 실행 지표·벤치마크 케이스·실행 흐름 trace 를 적재·채점·표시하는 스킬. '지표 보여줘', '게이트 통과율', '대시보드 만들어줘', '하네스 효과 측정', '판정 추이', '실패가 몰리는 게이트', '벤치마크 케이스', '채점해줘', 'Score 채워줘', 'Run 비교', '케이스 승격', '벤치마크 이전', '팀원 Run 취합', '에이전트 분석', '실행 흐름 보여줘', 'Retry 몇 번', '게이트 왜 실패' 요청 시 사용할 것. 판정 자체는 각 판정기가 한다."
---

# harness-metrics — 게이트 실행 지표

판정기의 결과는 실행이 끝나는 순간 사라졌다 — 통과율도, 실패가 몰리는 게이트도, 조용히 쌓이는 미실행(exit 2)도 아무도 세지 않았다. 이 스킬은 **실행기(`graph-run`)가 남기는 기록**과 **그 기록을 읽는 대시보드**를 담당한다 (ADR 0022).

## 구조 — 누가 무엇을 소유하는가

| 자리 | 소유 | 하는 일 |
|---|---|---|
| 적재 형식 | `graph-check/lib/gate-ledger.sh` (셸) · `.harness/core/gate_ledger.py` (엔진) | 실행 한 건 = JSONL 한 줄. 적재기는 이 둘이고, 둘이 같은 줄을 내는지는 `.harness/tests/test_gate_self_record.py` 가 대조한다 (ADR h0140) |
| 적재 호출 | 판정기 자신 | 판정기는 어떻게 불리든 끝날 때 스스로 적재한다. bash 판정기는 셸 라이브러리의 `EXIT` trap 으로, 엔진 판정기는 `main()` 에서 한다. **적재 실패는 판정에 영향을 주지 않는다** — 지표는 게이트가 아니다 |
| 생성기 적재 | `graph-run.sh` → `scripts/metrics-log.sh` | 생성기 노드는 스스로 적재하지 않는다. `graph-run` 으로 돌린 생성기 실행만 실행기가 `metrics-log.sh` 로 적재한다 |
| 기록 | `_workspace/metrics/gate-runs.jsonl` | 커밋되지 않는다 (머신 로컬). 한 줄: `{ts, node, kind, runner, exit, duration_ms, pass, fail, skip, target}`. Claude Code 세션 안에서 돈 실행은 끝에 선택 키 `session` 이 붙는다 (ADR h0141). 실패한 항목이 있는 판정기 실행은 그 뒤에 `fail_items`(항목 이름 20개까지)와 `fail_items_more`(싣지 못한 수)가 붙는다 (ADR h0143) |
| 대시보드 | `scripts/metrics-report.sh` | 적재분 → 자기완결 HTML 스냅샷. 판정하지 않는다 (렌더 0 / 오류 1) |

## 적재 통로 — 경계를 지어내지 않는다

**판정기 실행은 호출 경로와 무관하게 적재된다** (ADR h0140 · 스펙 0169). `/graph-run <노드>` 로 돌리면 줄의 `runner` 가 `graph-run` 이고, 판정기를 직접 부르면(`bash …/fe-check.sh .`) `manual` 이다. 파이프 뒤에서 돌려도 장부의 `exit` 는 판정기 자신의 종료 코드다. `--help`·`--plan`·`spec-check --next` 처럼 판정하지 않는 호출은 적재되지 않는다. 생성기 실행은 `graph-run` 경유일 때만 적재된다. **팀 오케스트레이터의 기계 게이트 호출은 graph-run 경유가 기본이다** (ADR 0038). 체인이 첫 실패에서 멈추는 동작은 그 경유에서만 얻는다.

pass/fail/skip 수치는 판정기가 센 값이다. `--json` 을 주지 않은 실행에도 실린다. 수치를 세지 않는 판정기(`check`·`integrity-check`), 미실행(2)으로 끝난 실행, 생성기 실행은 null 이다. **없는 수치를 지어내지 않는다** — null 과 0 은 다르다(전자는 수치가 없는 실행, 후자는 판정했는데 0).

## 절차 — 대시보드 요청 시

**1. 적재 확인**

```bash
wc -l _workspace/metrics/gate-runs.jsonl 2>/dev/null
```

없거나 비어 있으면 그렇게 보고한다 — 적재는 판정기 실행이 쌓는다. 지어내지 않는다.

**2. 렌더**

```bash
bash .claude/skills/harness-metrics/scripts/metrics-report.sh . [--out=<파일>]
```

기본 출력은 `_workspace/metrics/dashboard.html` 이다. 적재분이 0건이어도 빈 상태 페이지를 렌더한다(적재 통로 안내 포함).

**3. 노출** — 브라우저로 열거나, 공유가 필요하면 사람이 노출 수단(Artifact·정적 호스팅)을 고른다. **갱신은 재생성이다** — 적재가 쌓인 뒤 다시 돌려 같은 자리에 덮는다.

## 벤치마크 케이스 — 커밋 장부·별도 페이지 (ADR 0023·0059)

운영 지표(자동 적재·시간축)와 달리 벤치마크는 **평가 기록(수기·케이스 축)**이다. 장부는 **커밋되는** 디렉토리라 팀원의 Run 이 git 으로 모인다 — 대상 저장소는 `claude_docs/benchmarks/`, 하네스 원본은 과제 은행 `benchmarks/cases/` 다(원본의 `claude_docs/` 는 대상에 배포되는 자리라 쓰지 않는다). 저장소마다 한 곳이다.

```
claude_docs/benchmarks/
  <YYYYMMDD>-<작성자>-<작업슬러그>/     케이스 하나 = 디렉토리 하나 (일련번호를 쓰지 않는다 — 팀원끼리 겹친다)
    case.json                           케이스 메타: id·request·created·notes (runs 를 두지 않는다)
    runs/<YYYYMMDDTHHMMSS>-<작성자>.json Run 하나 = 파일 하나. 같은 이름이 있으면 -2, -3
```

작성자는 `git config user.email` 의 `@` 앞을 `[a-z0-9._-]` 로 줄인 값이고, 없으면 `unknown` 이다. **Run 기록은 자기 Run 파일 하나만 만든다** — 다른 Run 파일을 고치지 않으므로 두 팀원이 같은 케이스를 돌려도 머지 충돌이 나지 않는다. 예외는 escaped defects 소급(결함을 만든 그 Run 파일)과 채점기의 `overall_score`·`judged_gates` 갱신뿐이다. Run 순번은 파일 이름 순서에서 파생한다. 하네스 갱신(`harness install`/`update`)은 이 디렉토리에 파일을 배포하지 않으므로 장부를 덮지도 지우지도 않는다(`deploy.py` `TARGET_OWNED_DIRS`).

| 자리 | 소유 | 하는 일 |
|---|---|---|
| 형식 | `assets/benchmark-case.template.json`(케이스 메타) · `assets/benchmark-run.template.json`(Run) | 스키마의 SSOT — 손으로 복사하지 않고 `benchmark-ledger.sh new` 가 복사해 id·created·ts·author 를 채운다. 항목: 요청 원문·작성자·실행 Mode·사용 Model·시작 Commit·하네스 rev·Overall Score·실행 시간·토큰·사람 개입·변경 파일 수·게이트 6종(build/test/contract/convention/regression/machine gate)·실패 원인 + 케이스 단위 **비고(`notes`)** + run 별 **`escaped_defects`**(게이트가 못 본 결함의 사후 소급 기록 — 결함을 만든 run 에 `{issue, desc, found}` 원소, 수집은 오케스트레이터 Phase 3 이슈 초안 자리. **Score 에는 반영하지 않는다** — 결정론 파생(ADR 0037) 유지, 렌더러가 별도 열로 보인다. 스펙 0016·이슈 #57) |
| 자리 | `scripts/benchmark-ledger.sh` (ADR 0059) | `new . --slug=<작업슬러그>` 는 새 케이스와 첫 Run 파일을, `new . --case=<케이스id>` 는 기존 케이스에 새 Run 파일을 만들고 `case=`·`run=` 두 줄을 낸다. `migrate .` 는 옛 자리 `_workspace/metrics/benchmarks/*.json`(한 파일에 `runs[]`)을 케이스 디렉토리로 나눠 옮기고 원본을 지운다 — id 는 `<created>-<이전한 사람>-<옛 id 에서 NNNN- 을 뗀 슬러그>`, Run 작성자는 이전한 사람이다. 옮길 자리가 이미 있으면 그 케이스는 옮기지 않는다(exit 1). 판정하지 않는다 |
| 기록 | 사람 또는 실행을 감독한 에이전트 — **오케스트레이터(backend/front/fullstack-dev-team)가 매 팀 실행마다 Phase 3 에서 trace 와 같은 자리에서 쓴다** (2026-09-02 추기로 상시화 — '벤치마크' 문구 조건 폐기). 같은 요청의 재실행은 기존 케이스에 Run 파일 추가 | 게이트 결과는 판정기 실행에서 옮겨 적고, 토큰·개입처럼 **기계 통로가 없는 값은 아는 주체가** 적는다. **모르는 값은 null** — 렌더러가 `–` 로 표시한다 |
| 채점 | `scripts/benchmark-score.sh` (ADR 0037) | 채점 단위는 Run 파일 하나다. `overall_score` 는 채점기가 게이트 사실에서 결정론 파생한다 — `round(100 × pass / (pass + fail))`, unrun 은 분모 제외, 판정된 게이트 0개면 null 유지. 수기 값도 공식 값으로 덮는다(Score 의 SSOT 는 공식이다). 판정된 게이트 수(pass + fail)를 `judged_gates` 로 함께 적는다. 렌더러는 Score 를 `100 (4/6)` 처럼 보여 게이트를 덜 돌린 Run 이 드러나게 한다(스펙 0211). 가중치는 없다 — 미확정 |
| 대시보드 | `scripts/benchmark-report.sh` | 케이스 목록 + 선택 상세 + Run별 비교(하네스 rev 표시 — **비교는 동일 조건에서만 성립**, 판정은 사람). 기본은 `claude_docs/benchmarks` + `benchmarks/cases` 병합(한 저장소에는 둘 중 하나만 있다). 판정하지 않는다(렌더 0/오류 1). 깨진 JSON 은 페이지를 죽이지 않고 **건너뜀으로 표시**한다. 옛 자리 `_workspace/metrics/benchmarks` 는 읽지 않고 남은 건수를 경고한다(채점기도 같다) |

**절차:** ①케이스 확인(`ls claude_docs/benchmarks/*/case.json benchmarks/cases/*/case.json`) — 없으면 없다고 보고하고 `benchmark-ledger.sh new` 를 안내한다. 옛 자리에 케이스가 남아 있으면 `benchmark-ledger.sh migrate .` 를 안내한다(실행은 사람이 고른다) ②채점(`bash .claude/skills/harness-metrics/scripts/benchmark-score.sh .`) ③렌더(`bash .claude/skills/harness-metrics/scripts/benchmark-report.sh .`) ④노출은 사람 몫 — 갱신은 재생성이다.

**과제 은행·승격 (ADR 0037·0059, 하네스 저장소 전용):** 과제는 실사례에서 승격해 하네스 저장소 `benchmarks/tasks/` 에 등재한다(형식 `benchmarks/_TEMPLATE.md`, 규칙 `benchmarks/README.md`). 승격은 대상 장부의 케이스 디렉토리를 **사람이** 하네스 저장소 `benchmarks/cases/` 로 **복사**해 커밋하는 것이다 — 대상 원본은 지우지 않는다. 팀 공유는 이제 대상 장부가 커밋되는 것으로 이루어지고, 승격은 과제 은행으로 올리는 일만 뜻한다. 저장소마다 케이스는 한 곳에만 있다.

## 실행 흐름 trace — 세션 기록에서 만드는 실행 축 (ADR 0024·h0180)

게이트 지표(게이트 **단건**의 자동 사실)로는 **한 실행 안의 순서·인과**(어느 시도 뒤에 어느 게이트가 왜 실패했고 누가 재작업했는가)가 안 보인다. 그 흐름은 Claude Code 세션 기록에 남는다. 오케스트레이터가 기억으로 적던 때는 지적 없이 끝난 단계가 빠졌다 (이슈 #467).

| 자리 | 소유 | 하는 일 |
|---|---|---|
| 형식 | `assets/flow-trace.template.json` | trace 스키마의 SSOT. 실행 하나 = `_workspace/metrics/flows/<id>.json`, 스텝(orchestrator/agent/gate) = `steps[]` 한 원소. **Retry 는 같은 name 의 attempt 증가**다 — 별도 장부를 만들지 않는다 |
| 기록 | `scripts/flow-trace.sh` → `harness flow-trace` (ADR h0180) | 오케스트레이터가 Phase 3 에서 부른다. 세션 기록(`<설정 폴더>/projects/<폴더>/<세션>.jsonl` 과 `subagents/`)에서 마지막 오케스트레이터 호출 뒤의 에이전트·게이트를 뽑는다. 에이전트 이름은 agentType, SendMessage 로 이어 부른 재작업·재판정 차례는 attempt 증가다. 게이트는 graph.yaml 의 verifier 명령이고 종료 코드 0·2·그 밖이 success·unrun·fail 이다. 게이트의 Retry 는 앞선 같은 게이트가 fail 일 때만이다. 권한 거부로 돌지 않은 명령은 싣지 않는다. Cursor 에는 세션 기록이 없어 손으로 쓴다 |
| 대시보드 | `scripts/flow-report.sh` | 실행 목록 + 흐름도(Orchestrator→Agent→Gate→Retry→…→최종) + 에이전트·게이트별 집계(실행 시간·Token·성공/실패·Retry·Gate Failure 원인). 판정하지 않는다 · 깨진 JSON 은 건너뜀 표시 |

단독 에이전트 호출·수동 게이트 실행은 trace 대상이 아니다. 오케스트레이터가 부르지 않으므로 trace 가 생기지 않는다.

## 하지 않는 것

| 안 한다 | 이유 |
|---|---|
| 판정기마다 줄 형식을 따로 쓰기 | 같은 형식이 18곳에 산개한다 — 형식은 적재기 둘(셸 라이브러리·엔진 모듈)이 갖고, 판정기는 그것을 걸기만 한다 (ADR h0140) |
| 적재분 커밋 | 실행마다 커밋이 생기거나 사람 커밋에 지표가 섞인다 — ADR 0004 의 검토 경계를 흐린다 |
| 지표 기준 게이트 (통과율 몇 % 미만이면 실패) | 기준의 근거가 없다 — 지어낸 규칙을 넣지 않는다. 지표는 사람이 읽는 재료다 |
| CI 실행분 적재 | CI 러너는 휘발이다 — 아티팩트 업로드·수집 정책이 팀 결정으로 서면 그때 배선한다 (ADR 0022 미확정) |
| 여러 머신 합산 | 지금은 머신 로컬이다. 합산 위치가 정해지면 JSONL 을 그대로 모은다 |

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

게이트 실행 지표·벤치마크 케이스·실행 흐름 trace 의 적재·채점·대시보드 스킬. /graph-run 경유 실행은 gate-runs.jsonl 로 자동 적재(추이 대시보드 metrics-report.sh), 벤치마크 케이스 장부(커밋되는 claude_docs/benchmarks/<케이스id>/ 에 case.json + Run 파일 하나씩, 요청·Mode·Model·Score·토큰·게이트별·Run별)는 benchmark-ledger.sh 가 자리를 만들고 benchmark-report.sh 가 렌더하며 overall_score 는 채점기 benchmark-score.sh 가 게이트 사실에서 결정론 파생한다(ADR 0037·0059. 과제 은행은 하네스 저장소 benchmarks/), 오케스트레이터가 남기는 실행 흐름 trace(flows/*.json: 에이전트·게이트 스텝·Retry·실패 원인)는 flow-report.sh 가 흐름도+집계로 렌더한다. '지표 보여줘', '게이트 통과율', '대시보드 만들어줘', '하네스 효과 측정', '판정 추이', '실패가 몰리는 게이트', '벤치마크 케이스', '채점해줘', 'Score 채워줘', 'Run 비교', '케이스 승격', '벤치마크 이전', '팀원 Run 취합', '에이전트 분석', '실행 흐름 보여줘', 'Retry 몇 번', '게이트 왜 실패' 요청 시 사용할 것. 보고서 재생성·기간 확인 요청에도 사용. 판정 자체를 하는 것은 각 판정기고, 이 스킬은 기록·채점·표시다 (ADR 0022·0023·0024·0037·0059).
