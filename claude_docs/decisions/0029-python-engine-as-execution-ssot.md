# 0029. 실행 로직의 SSOT 는 Python 엔진 — `.sh`·`.cmd` 는 얇은 호환 런처로 수렴한다 (소유자·단계·경계)

| | |
|---|---|
| 상태 | 수용 (2026-08-29 요청자 승인 — 1~3단계. 1단계 스펙 0003 · 2단계 스펙 0004 · 3단계 스펙 0005(`add-api`)·0006(`add-service`+`render-dockerfile`)·0007(mutator 5종)·0008(`smoke`)·0009(`scaffold`) 구현·검증됨 2026-08-30 — **3단계 완료**). 4단계(프론트·양 스택 도구)의 전제였던 ADR 0006 은 **2026-08-31 ADR 0033 이 대체했다** — 프론트에도 엔진을 배포하기로 확정됐고, 4단계는 이관 순서(0033 결정 3)를 따라 슬라이스마다 스펙으로 간다 |
| 날짜 | 2026-08-29 |
| 관련 | ADR 0003(엔진 배포 — "셸의 런처화는 다음 Phase" 라고 미룬 자리), ADR 0006(fe-check 셸 종착 — **유지**), ADR 0011(노드 계약), ADR 0012·0013(그래프·실행기), ADR 0019(ci-gate), 스펙 0003, `.harness/README.md`, `harness_docs/10-CURRENT-STATE.md` 4-7 |

## 맥락

하네스의 실행 로직이 두 언어에 나뉘어 있다. 2026-08-29 실측(파일 기준):

| 층 | 규모 | 배포 |
|---|---|---|
| 셸 스크립트 35종 + `lib/graph-parse.sh` + 런처 `harness` | 16,440줄 | 스킬 번들로 스택별 배포 (`install.sh` 목록) |
| Python 엔진 `.harness/` (커맨드 7 · core · context · runners · validators) | 4,178줄 (+ 테스트 2,277줄) | **백엔드 설치에만** (ADR 0003). 프론트에는 가지 않는다 (ADR 0006) |
| 런처 `harness`(bash) · `harness.cmd`(Windows) | 12줄 · 24줄 | 엔진과 함께 백엔드에만 |

같은 일을 하는 층이 둘인 자리가 실재한다 (10-CURRENT-STATE 4-7 은 하나만 적었는데, 이번 인벤토리에서 넷이 더 나왔다):

| 중복 | 셸 | Python | 상태 |
|---|---|---|---|
| ① verify 9항목 | `verify.sh` | `validators/harness_verify.py` | **해소됨** (2026-08-12, P1-4) — 셸은 이미 34줄 래퍼. 이 ADR 의 1단계가 그 모양을 `selftest` 로 넓힌다 |
| ② `new-api` 입력 검증 (예약어 테이블·타입 맵·필드 명세·`Dtm` 접미어) | `add-api.sh:70-121` | `commands/new_api.py:24-60` ("add-api.sh 에서 이식") | **두 사본** — 한쪽만 고치면 어긋난다 (4-7) |
| ③ 코드베이스 판단 (스택 판정·모듈 탐색·`server.port`·제외 목록) | `scan.sh` | `core/project.py`·`context/selectors.py` (주석 5곳 "scan.sh 와 같은 판단") | **두 사본** — 판단 규칙이 문장으로만 묶여 있다 |
| ④ Python 실행 파일 탐색 | `harness`(python3→python→LOCALAPPDATA) · `verify.sh`(python→python3→`py -3`) · `selftest.sh`(python3→python→LOCALAPPDATA) | `harness.cmd`(python→`py -3`→LOCALAPPDATA) | **네 벌, 순서가 다 다르다** — 스토어 스텁 회피 로직도 각자 |
| ⑤ 스택 판정 | `ci-gate.sh`·`graph-check.sh`(BE 스킬 디렉토리 or `settings.gradle`) · `install.sh`(`--stack` 인자) · `scan.sh` | `core/project.py detect_stack`(`settings.gradle` → `package.json`) | 기준이 셋 |
| ⑥ 셸 판정기의 `--json` 작성기 (`jesc`/`jadd`/`write_json`) | spec-check·fe-check·smoke·contract-check·e2e-check·code-connect-check·graph-check·graph-run 8곳 | — | 셸 안의 사본 8벌 (ADR 0011 이 "보고서 모양" 을 정했지만 작성기는 각자) |
| ⑦ `install.sh` 의 목록(`BACKEND_DOC` 등)을 정규식으로 읽는 Python | — | `harness_verify.py` ⑪ · `doctor.py` ② | 셸 변수가 데이터 SSOT 라 Python 이 셸 텍스트를 파싱한다 |

계약 차이도 있다 — 셸 노드와 엔진 노드가 같은 규약(0/1/2)을 말하지만 모양이 다르다:

| 항목 | 셸 노드 | Python 엔진 | 소비자에게 보이는 차이 |
|---|---|---|---|
| `--json` | `--json=<파일>` — 파일에 쓰고 사람 출력은 불변 | `--json` — **stdout 으로** JSON, 사람 출력 대체 | `ci-gate.sh` 가 엔진만 특수 분기(`> $REPORT_DIR/$ID.json`), `graph-run.sh` 는 엔진 노드에 `--json` 을 주입하지 않아 지표의 pass/fail 이 **null** |
| 보고서 모양 | `{tool,target,pass,fail,checks[],exit}` | `check`: `report.json` 19키 (`success,steps,mutation,…`) · `validate --json`: `{ran,findings,failures}` | 세 모양. ADR 0011 이 "통합은 백엔드 엔진 쪽 작업" 으로 미뤘다 |
| 미실행(2)에 보고서 | 안 쓴다 | `check` 는 `write_report` 를 **항상** 부른다 — 변경 0건이어도 `report.json` 이 생긴다 (ADR 0019 가 "공허 통과" 로 지적한 그 경로) | 규칙 1(ADR 0011)의 예외가 엔진에 있다 |
| 생성기의 exit 2 | **쓰지 않는다** (ADR 0011 — `graph-check` 가 문자열로 강제) | `new-api`·`new-service` 는 `UsageError`/`EnvError` 로 **2 를 낸다** | `graph-run` 은 mutator 의 2 를 이미 "미실행" 으로 처리한다 — 실행기는 관용, 검사기는 금지 |
| 계약 검사 | `graph-check` 가 `--json`·`exit 2` 문자열 유무를 본다 | `runtime: engine` 노드는 **SKIP** ("Python 회귀가 지킨다") | 엔진 노드가 늘면 검사되지 않는 노드가 는다 |
| Windows 진입 | Git Bash 필수 (`install.sh:4` 명시) | `harness.cmd` 가 유일한 네이티브 진입점 | 프론트 설치본은 Windows 네이티브 진입점이 **0개**. **추기 (2026-08-30 실측):** 그 유일한 진입점이 종료 코드를 잃고 있었다 — 괄호 블록 안 `%ERRORLEVEL%` 파싱 시점 전개로 모든 명령이 0. 1단계 PR 이 교정 + 회귀 고정 |

선택지를 좁힌 제약:

- **프론트 설치본에는 Python 이 없다** (ADR 0003·0006). 프론트에 배포되는 스크립트 9종(2,861줄)과 양 스택 공통 10종(2,008줄)은 Python 이 소유하는 순간 프론트에서 돌지 않는다. ADR 0006 은 "fe-check 규칙의 Python 사본이 생기는 순간" 을 재검토 조건으로 못 박았다 — 사본을 만들지 않는 한 그 조건은 열리지 않는다.
- **배포된 스크립트 경로는 공개 계약이다.** `graph.yaml` 의 `script:` 를 `ci-gate.sh`·`graph-run.sh` 가 `bash "$SCRIPT"` 로 부르고, 대상 프로젝트의 워크플로가 `ci-gate.sh` 한 줄을 부른다 (ADR 0019). 경로를 바꾸면 전 대상이 깨진다.
- **회귀망은 출력 텍스트다.** `selftest` 133 케이스 대부분이 스크립트의 stdout 문자열을 판정한다. verify 이관(P1-4)이 무사했던 이유가 "출력 계약 불변" 이었다 (ADR 0011 결정 2 와 같은 선).
- **이 저장소에는 CI 가 없다** (`.github/` 없음 — ADR 0005 옵트인 그대로). Windows/POSIX 동등성은 사람이 두 환경에서 돌려 요약 줄을 대조하는 것이 유일한 수단이다.
- 요청자 지시: 장기 목표는 Python 을 실행 로직의 SSOT 로, `.sh`·`.cmd` 는 얇은 호환 런처로. 첫 구현은 `verify.sh`·`selftest.sh` 의 Python 단일 진입점화.

## 결정

**1. 소유자를 셋으로 가르고, 기능마다 최종 소유자를 정한다.** 아래 전환표가 SSOT 다 (`.harness/README.md` "기존 셸 하네스와의 관계" 절이 이 표를 가리킨다).

| 최종 소유자 | 뜻 |
|---|---|
| **Python 실행 로직** | 판정·생성·집계 로직이 `.harness/` 에만 있다. 회귀는 `.harness/tests` 가 지킨다 |
| **Bash 호환 런처** | 파일은 남지만 로직이 없다 — `exec bash "$ROOT/harness" <cmd> "$@"` 한 줄 (+ 엔진 부재 시 exit 2). 인자·종료 코드·출력이 종전과 같다. **해석기를 명시한다** — Windows 에서 설치한 대상은 런처에 실행 비트가 없어 권한이 살아 있는 Linux 러너에서 exit 126 으로 죽는다 (이슈 #90, 2026-09-15) |
| **Windows CMD 런처** | `harness.cmd` **하나**다. 스크립트별 `.cmd` 는 만들지 않는다 — Bash 소유 스크립트의 `.cmd` 는 결국 Git Bash 를 부르는 것이라 얻는 것이 없고, Python 소유 커맨드는 `harness.cmd <cmd>` 로 이미 닿는다 |

| 현재 명령 | 현재 구현체 (줄) | 배포 | graph.yaml | 최종 소유자 | 단계 |
|---|---|---|---|---|---|
| `verify.sh` | Bash 34 → `validate --report=verify` (Python `harness_verify` 425) | REPO_ONLY | ignore | **Python** (`harness verify`) — 셸은 런처 그대로 | 1 |
| `selftest.sh` | Bash 3,307 (케이스 133 + 구간 오케스트레이션 + unittest 호출) | REPO_ONLY | ignore | **Python 오케스트레이션** (`harness selftest`). 케이스 본문은 `selftest-harness.sh` 로 분리해 Bash 잔류 — 각 스크립트가 이관될 때 그 케이스가 Python 테스트로 옮겨간다 | 1 |
| `selftest-commands.sh` | Bash 1,347 (커맨드 케이스 94) | REPO_ONLY | ignore | Python 오케스트레이션이 부른다. 케이스는 3단계와 함께 이동 | 1 (호출) · 3 (케이스) |
| `rebind.sh` | Bash 101 | REPO_ONLY | ignore | **Python** (`harness rebind`) | 2 |
| `scan.sh` | Bash 696 — `selectors.py`·`project.py` 와 판단 중복 ③ | REPO_ONLY | ignore | **Python** (`harness scan`) — 중복 ③ 해소 | 2 |
| `install.sh` | Bash 572 — 배포 목록(REPO_ONLY·STACK·PRESERVE·DOC)의 SSOT | REPO_ONLY | ignore | **Python** (`harness install`) — 목록이 Python 데이터가 되어 중복 ⑦ 해소 | 2 (마지막) |
| `add-api.sh` | Bash 496 — `new_api.py` 와 검증 규칙 중복 ② | BE | `new-api` mutator | **Python** (결정적 템플릿 렌더 경로를 엔진에 신설, `new_api.py` 의 검증 규칙을 공유) | 3 (첫 대상) |
| `add-service.sh` + `render-dockerfile.sh` | Bash 508 + 41 | BE | `new-service` mutator · ignore | **Python** | 3 |
| `add-gateway.sh` · `add-batch-job.sh` · `add-external-client.sh` · `add-internal-client.sh` · `remove-service.sh` | Bash 221 · 364 · 347 · 356 · 275 | BE | mutator 5 | **Python** | 3 |
| `smoke.sh` | Bash 889 (curl·gradle 기동·live) | BE | `smoke` verifier | **Python** (`harness smoke`, 스펙 0008 — 출력·`--json` 문자 단위 동일, HTTP 는 curl 대신 표준 라이브러리) — 셸은 런처 | 3 |
| `scaffold.sh` | Bash 905 (BE 골격, `install.sh`·`add-service.sh` 호출) | REPO_ONLY | ignore | **Python** (`harness scaffold`, 스펙 0009 — install·render-dockerfile 은 함수 호출, ci-setup.sh 만 프로세스; §8·§9 본문은 템플릿 파일) — 셸은 런처 | 3 |
| `harness check/context/info/doctor/validate/new-api/new-service` | Python | BE | `check` verifier(engine) | **Python** (그대로) | — |
| `harness` | Bash 런처 12 | BE | ignore | **Bash 호환 런처** (그대로 — Python 탐색의 단일 소유자, 중복 ④ 해소 지점) | 1 |
| `harness.cmd` | CMD 런처 24 | BE | — | **Windows CMD 런처** (그대로) | 1 |
| `graph-parse.sh`(lib) · `graph-check.sh` · `graph-run.sh` · `ci-gate.sh` · `ci-setup.sh` · `spec-check.sh` · `metrics-log.sh` · `metrics-report.sh` · `benchmark-report.sh` · `flow-report.sh` | Bash 2,008 | **양 스택** | verifier 2 · mutator 1 · ignore 7 | **Bash 잔류** — 프론트에 Python 이 없다 (ADR 0003·0006). 4단계 조건부 | (4) |
| `fe-check.sh` · `contract-check.sh` · `e2e-check.sh` · `render-shot.sh` · `add-fe-domain.sh` · `link-backend.sh` · `link-design.sh` · `link-component.sh` · `code-connect-check.sh` | Bash 2,861 | **FE** | verifier 4 · mutator 4 · ignore 1 | **Bash 잔류** — ADR 0006 이 종착으로 확정. 4단계 조건부 | (4) |
| `scaffold-fe.sh` | Bash 1,100 (FE 골격 — `add-fe-domain.sh`·`fe-check.sh` 호출) | REPO_ONLY | ignore | **Bash 잔류** — 부르는 것이 전부 FE 셸 도구라 혼자 옮기면 층만 는다 | (4) |

합계: 현행 ADR 아래서 Python 이 소유하게 되는 것은 **11,559줄 / 16,440줄 (70%)** — REPO_ONLY 8,062 + 백엔드 배포 3,497. 나머지 30%(4,869줄)는 프론트에 Python 이 가기 전에는 Bash 다. **"전부 Python" 은 ADR 0006 을 뒤집는 결정이며, 이 ADR 은 그것을 정하지 않는다** (아래 확정하지 않은 것).

**2. 단계는 넷이고, 순서는 "회귀망이 먼저 → 저장소 전용 → 배포 생성기 → (조건부) 프론트" 다.** 각 단계의 완료 조건이 다음 단계의 시작 조건이다.

| 단계 | 대상 | 완료 조건 |
|---|---|---|
| **1. 검증 진입점** (스펙 0003) | `harness verify` · `harness selftest` 신설, `verify.sh`·`selftest.sh` 런처화, 케이스 본문 `selftest-harness.sh` 분리 | 세 구간 케이스 수가 줄지 않는다(셸 133 · 커맨드 94 · Python 183 + 신설분) · Windows(`harness.cmd selftest`) 와 POSIX(`./harness selftest`) 요약 줄이 같다 · bash 부재 시 exit 2 + JSON 미기록 · 런처 2종에 판정 로직 문자열 0 · `verify.sh .` exit 0 · `graph-check` 통과 |
| **2. 저장소 전용 설치 도구** | `rebind` → `scan` → `install` 순 (작은 것부터. `install` 은 목록 SSOT 라 마지막) | 각 스크립트마다: 셸 런처 경유로 기존 selftest 케이스 전부 통과 · 옮긴 로직의 Python 테스트가 **변이 확인** 을 거쳐 추가 · 중복 ③(scan)·⑦(install 목록)이 사라져 `harness_verify` ⑪·`doctor` ② 가 셸 텍스트를 파싱하지 않는다 · FLEET 대상 하나에 `install` 갱신 실측 |
| **3. 백엔드 배포 생성기·판정기** | `add-api`(중복 ② 해소) → `add-service`+`render-dockerfile` → 나머지 mutator 5 → `smoke` → `scaffold` | 각 노드마다: `graph.yaml` `script:` 경로 불변(런처) · 셸 노드 계약 그대로(`--json=<파일>`·0/1/2·미실행 보고서 없음) · `selftest-commands` 케이스가 런처 경유로 통과한 뒤 Python 테스트로 이동 · `graph-check` 가 런처 노드의 계약을 **Python 쪽에서** 검사한다(현재 engine SKIP 의 공백 해소) · 대상 하나에서 `graph-run <노드>` 실측 |
| **4. 양 스택·프론트 도구 (조건부)** | 위 표의 "Bash 잔류" 19종 | **시작 조건이 ADR 0006 재검토 조건이다**: 프론트에서 도는 엔진 커맨드의 실수요가 여럿 생기거나, fe-check 규칙의 Python 사본이 어디든 생길 때. 그 전에는 착수하지 않는다 |

**3. 노드 계약은 옮기면서 바꾸지 않는다** (ADR 0011 그대로). 런처화된 노드는 셸 소비자가 보는 모양을 유지한다:

- 종료 코드 `0/1/2`, `2 = 미실행`. 미실행·`--plan` 에는 보고서를 쓰지 않는다 — Python 쪽은 판정을 끝낸 경로에서만 `write` 한다 (`check` 의 "항상 쓴다" 는 이 ADR 이 손대지 않는다 — 기존 소비자가 있다).
- `--json=<파일>` 은 파일에 쓰고 사람 출력은 불변. 이관된 Python 커맨드는 `--json[=<파일>]` 을 받는다 — 경로가 있으면 셸 계약(파일), 없으면 엔진 관례(stdout). `check`·`validate` 의 기존 `--json`(stdout) 은 그대로다.
- 보고서 모양 `{tool,target,pass,fail,checks[],exit}` 유지. 세 모양의 통합은 ADR 0011 미확정 그대로 — 이 ADR 의 범위 밖.
- `graph.yaml` 의 `script:` 는 그대로 `.sh` 경로다. `runtime:` 은 `shell` 로 둔다 — 런처가 셸 계약을 지키므로 `ci-gate`·`graph-run` 은 아무것도 몰라도 된다. (`runtime: engine` 은 예외로 남고, 엔진 노드의 서브커맨드는 ADR h0145 이후 `command:` 가 정한다.)

**4. 호환·폐기 정책.**

- **런처는 지우지 않는다.** 배포되는 `.sh` 는 `graph.yaml`·워크플로·커맨드 문서가 가리키는 공개 경로라 무기한 유지한다. REPO_ONLY 런처(`verify.sh`·`selftest.sh`)도 문서(`AGENTS.md`·`README.md`·`harness-install/SKILL.md`)가 가리키는 동안 유지한다 — 문서가 `./harness verify`·`./harness selftest` 로 바뀐 뒤 **최소 2단계 완료 시점까지** 남긴다.
- **런처는 조용하다.** 폐기 경고를 찍지 않는다 — 사람 출력이 회귀망이다 (ADR 0011 결정 2). 어느 쪽이 진입점인지는 문서가 말한다.
- **런처는 얇다.** Python 탐색·인자 해석·판정 로직을 갖지 않는다. 판정: 런처에 `exec [bash] … harness` 호출 1회, `PASS|FAIL|write_json|python3?` 문자열 0 (selftest 케이스로 고정 — 스펙 0003 A6).
- `harness.cmd` 외 `.cmd` 를 신설하지 않는다. 프론트 설치본의 Windows 네이티브 진입점 부재는 4단계 결정과 함께 다룬다.
- `install.sh` 의 배포 목록·`AGENTS.md` 번들 표·`graph.yaml` ignore 는 파일이 늘 때마다 같은 PR 에서 갱신한다 (`graph-check` 커버리지·`verify` ⑩ 이 잡는다).

**5. 검증 전략 — Windows 와 POSIX 양쪽.** CI 가 없으므로 사람이 두 환경에서 돌린다.

| 환경 | 명령 | 판정 |
|---|---|---|
| POSIX(Linux/macOS) 또는 Git Bash | `./harness selftest` · 런처 `selftest.sh`(harness-install 번들 — 경로를 여기 적지 않는다: 이 ADR 은 양 스택에 배포되는데 그 스크립트는 REPO_ONLY 라 설치본에서 끊긴 참조가 된다, selftest ②-2 실측) | 두 명령의 요약 3줄이 같다 (런처 경유 = 직접 호출) |
| Windows cmd / PowerShell | `harness.cmd selftest` · `harness.cmd verify .` | 요약 줄이 POSIX 와 같다. Python 이 Git for Windows 의 `bash.exe` 를 찾는다 (`System32\bash.exe` = WSL 스텁 제외) |
| Windows, bash 없음 (PATH 에서 Git 제거) | `harness.cmd selftest` | exit 2 · 셸 구간 SKIP 명시 · Python 구간은 돈다 · `--json` 파일 미생성 |
| 대상 설치본 (FLEET 하나) | `install.sh` 갱신 → `./harness doctor` → `graph-check` | 런처 경로 그대로 동작, 배포 목록에 새 파일 누락 없음 |

**6. 위험과 롤백.** 단계마다 PR 하나·`git revert` 하나다. 런처가 경로를 보존하므로 되돌려도 소비자(대상 워크플로·graph.yaml)는 수정이 없다 — 배포된 단계(2·3)는 되돌린 뒤 대상에 `install` 갱신 한 번이 더 든다.

| 위험 | 어디서 드러나나 | 롤백 조건 |
|---|---|---|
| Windows bash 탐색 오판 (WSL `bash.exe` 를 잡아 다른 파일 시스템에서 돈다) | 1단계 Windows 실측 | `harness.cmd selftest` 요약이 POSIX 와 다르거나 구간 1·2 가 잘못된 bash 에서 돌면 되돌린다 |
| 경로 변환 (Python 이 넘긴 `D:\…` 를 bash 케이스가 `/d/…` 로 기대) | 1단계 케이스 실패 | 케이스 수 감소 또는 FAIL 이 1단계 PR 로 새로 생기면 되돌린다 |
| 출력 계약 이탈 (요약 줄·PASS/FAIL 문구가 바뀌어 회귀망이 무력) | selftest 자기 판정 · CLAUDE.md 이력 수치 | 세 구간 수치를 산출하지 못하면 되돌린다 |
| 런처가 두꺼워진다 (탐색·판정이 다시 셸에 쌓임) | A6 케이스 | 케이스가 FAIL 하면 그 PR 은 머지하지 않는다 |
| 생성기 이관(3단계)이 대상 코드를 다르게 만든다 | `selftest-commands` 94 케이스 · 대상 실측 diff | 런처 경유 케이스가 하나라도 FAIL 이면 그 노드만 되돌린다 (노드 단위 PR) |
| 이관 중 두 사본이 공존하는 기간 | 2·3단계 각 PR | **사본 공존을 허용하지 않는다** — 한 PR 안에서 로직 이동과 셸 런처화를 함께 끝낸다. 절반 상태로 머지하지 않는다 |
| 성능 (Python 오케스트레이션 + subprocess 로 셸 구간 호출) | 1단계 실측 | 기준선 실측(2026-08-30 순차): Git Bash 1978s · `harness.cmd` 1874s. 허용선은 추이가 쌓이면 |

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| **selftest 133 케이스를 1단계에서 Python 으로 전부 이식** | 케이스의 판정 대상이 **셸 스크립트의 출력**이다 — 스크립트가 셸인 동안 그 케이스는 셸에 있어야 변이 확인이 성립한다. 3,307줄 재작성은 회귀망을 갈아끼우면서 회귀망으로 검증하는 순환이다. 로직이 옮겨갈 때 케이스도 따라간다 |
| **순서를 배포 생성기(3단계)부터** — 4-7 중복이 거기 있다 | 회귀망(selftest)이 셸 오케스트레이션인 채로 생성기를 옮기면 이관 PR 을 판정할 진입점이 이관 대상과 같은 층이다. 진입점을 먼저 Python 으로 올려야 이후 단계가 그 위에서 판정된다 (요청자가 첫 단계를 그렇게 지정했다) |
| **전부 Python — 프론트에도 엔진 배포** | ~~ADR 0006 이 검토하고 기각했다~~ — **2026-08-31 ADR 0033 이 이 대안을 채택했다.** 기각 사유였던 "React 저장소에서 Java 스캐폴딩 광고" 는 `deploy.py` 의 스택별 커맨드 prune 으로 해소되고, Python 전제 신설은 요청자가 수용했다. 재검토 조건 ①(프론트에서 도는 실수요가 여럿) 충족 — 셸 도구 21종 |
| **양 스택 도구를 Node 로 재작성** (프론트 네이티브) | 층이 셋이 된다 (Bash·Python·Node). ADR 0006 이 "언어 취향이지 결함 수리가 아니다" 로 기각한 것과 같다 |
| **스크립트별 `.cmd` 런처** (`verify.cmd` 등) | Bash 소유 스크립트의 `.cmd` 는 Git Bash 를 부를 뿐이고, Python 소유는 `harness.cmd <cmd>` 로 닿는다. 파일 수만 는다 |
| **런처를 없애고 문서만 `./harness …` 로** | `graph.yaml`·`ci-gate`·대상 워크플로가 `.sh` 경로를 부른다 — 공개 계약이다 (ADR 0019 되돌리는 비용 표). REPO_ONLY 도 문서·스킬이 가리킨다 |
| **런처에 폐기 경고 출력** | 사람 출력이 회귀망이다 (ADR 0011 결정 2). 경고 한 줄이 케이스를 깬다 |
| **이관과 함께 JSON 세 모양 통합** | ADR 0011 이 "실사례가 나오면" 으로 미룬 것을 근거 없이 당기는 셈이다. 이관 PR 이 계약까지 바꾸면 회귀 실패의 원인을 가를 수 없다 |
| **`runtime: engine` 을 이관 노드마다 표시** | `ci-gate`·`graph-run` 이 engine 분기를 `check` 전용으로 짜놨다 (인자 `check --strict` 하드코딩). 런처가 셸 계약을 지키면 실행기는 몰라도 된다 — 표시하면 두 실행기를 함께 고쳐야 한다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (제안 — 코드 0) | 이 문서·스펙 0003 폐기 + `context.md` 항목 제거 |
| 1단계 후 | `selftest-harness.sh` 를 `selftest.sh` 로 되돌리고 커맨드 2개·테스트 삭제. 배포본 영향 0 (REPO_ONLY) |
| 2단계 후 | 셸 원본 복원 + Python 커맨드 삭제. 대상 영향 0 (REPO_ONLY) — 단 `harness_verify` ⑪·`doctor` ② 가 셸 텍스트 파싱으로 돌아간다 |
| 3단계 후 (대상에 배포된 뒤) | 노드별 revert + 대상 `install` 갱신. `graph.yaml` 경로가 불변이라 워크플로 수정은 없다 |

## 결과

- 반영할 문서: `.harness/README.md`("셸 스크립트 16종" 은 낡은 수치 — 실측 35종 + lib. "기존 셸 하네스와의 관계" 절이 이 표를 가리키게), `AGENTS.md` HARNESS_ONLY 블록(검증 진입점 두 줄 → `./harness verify .` · `./harness selftest`), `README.md` 검증 절, `harness-install/SKILL.md` 표, `harness_docs/02·04·09·10`(09 §"확장 후보" 표의 "`validators/` 가 자리만 잡고 비어 있다 | 큼" 행은 2026-08-12 에 해소된 낡은 행 — 삭제), `graph.yaml` ignore(`selftest-harness.sh`), `CLAUDE.md` 이력. 전부 **1단계 PR 에서** 한다 — 문서가 코드보다 늦으면 이 저장소가 반복해 잡은 "없는 경로를 가리키는 문서" 가 된다
- 이 결정 때문에 **할 수 없게 된 것**: 셸과 Python 에 같은 로직을 나란히 두는 것 (사본 공존 금지 — 한 PR 에서 이동과 런처화를 함께 끝낸다). 런처에 로직을 다시 쌓는 것 (A6 케이스가 막는다). 배포된 `.sh` 경로를 바꾸는 것
- 이 결정이 **미루는 것**: 4단계(프론트·양 스택) — ADR 0006 재검토 조건. JSON 세 모양 통합(ADR 0011 미확정). `check` 의 "항상 report.json" 정리(소비자가 있다). 생성기 exit 2 허용 여부(아래)

## 확정하지 않은 것

- ~~**프론트·양 스택 도구의 최종 소유자**~~ **해소 (2026-08-31 — ADR 0033)**: 엔진 전체 배포 + 스택별 커맨드 prune 으로 확정했다(부분집합 배포는 재기각). 남은 것은 이관 슬라이스의 실행이며, 순서는 0033 결정 3 — ①`spec-check` ②`graph-check`·`graph-run` ③`metrics`·`harness-report`·`ci-setup` ④FE 전용 4종(**착수 미확정** — 언어 이득이 없어 1~3 뒤에 재판단)
- ~~**생성기의 exit 2**~~ **확정 (2026-08-30, 스펙 0005): 쓰지 않는다 — ADR 0011 그대로.** 이관된 생성기 커맨드(`add-api`)는 엔진의 `UsageError`(2)를 잡아 사유를 찍고 1(거부)로 낸다. 런처도 엔진 부재를 1 로 낸다 — `graph-check` 가 mutator 스크립트에서 `exit 2` 문자열을 금지하므로 런처에 2 가 있으면 정의 대조가 FAIL 한다. AI 파이프라인 `new-api`(그래프 노드가 아니다)의 2 는 그대로다
- ~~**selftest 케이스의 이식 기준**~~ **확정 (2026-08-30, 스펙 0004):** 셸 케이스는 **옮기지 않는다** — 런처가 셸 계약을 지키는 한 케이스는 셸에 남아 CLI 블랙박스 회귀망으로 산다(삭제 조건은 그 `.sh` 가 사라질 때뿐이고 런처는 무기한). 옮긴 로직의 Python 테스트는 **추가**하고 변이 확인한다. 셸에서 심을 수 없게 된 판정(예: 배포 목록의 DUP — 데이터가 Python 으로 갔다)만 Python 단위로 이사한다
- ~~**`ci-gate`·`graph-run` 의 engine 분기 일반화**~~ **해소 (2026-12-11 — ADR h0145, 이슈 #442)**: 엔진 노드의 서브커맨드를 `graph.yaml` 의 `command:` 로 올렸다. 커맨드마다 다른 인자는 `graph-parse.sh` 의 `graph_engine_exec` 한 곳이 가른다. 인자 규약 전체를 데이터로 올리는 안은 기각했다
- **성능 허용선** — 기준선은 실측됐다 (2026-08-30 순차: Git Bash 1978s · `harness.cmd` 1874s, 스펙 0003 §4). 허용선(몇 배까지)은 추이가 쌓이면 정한다. 동시 실행은 픽스처 포트 충돌로 판정이 오염되므로 기준선은 순차 실측만 인정한다
