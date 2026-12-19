# h0145. 엔진 노드는 graph.yaml 의 command 필드로 서브커맨드를 밝히고, 커맨드별 인자는 공유 헬퍼 한 곳이 정한다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. 엠대시로 인과·부연·대조를
     뭉뚱그리지 말고 접속사나 콜론으로 풀어 쓴다. 표 셀과 절 제목은 대상이 아니다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-12-11 |
| 관련 | 이슈 #442, ADR 0038(결정 4 와 확정하지 않은 것의 후속), ADR 0029(확정하지 않은 것 "engine 분기 일반화"의 후속), ADR 0012(정의는 공개 계약), ADR 0013(파서는 한 벌), ADR 0019·0051(ci-gate 와 `--base`), 스펙 0144(`rn-design`), ADR 0088(`link-dev`), ADR 0096(`link-planning`), 이슈 #50·#224 |

## 맥락

`graph.yaml` 에서 `script: harness`, `runtime: engine` 으로 적힌 노드를 엔진 노드라고 부른다. 엔진 노드는 셸
스크립트가 아니라 Python 엔진의 서브커맨드를 부른다. 그런데 노드 정의에는 어느 서브커맨드인지 적는 필드가 없고,
실행기는 노드 id 와 상관없이 `check` 를 고정으로 붙인다. 고정한 자리는 세 곳이다.

| 자리 | 실행하는 것 |
|---|---|
| `graph-run.sh` 노드 실행 (225행) | `bash harness check --strict <패스스루>` |
| `graph-run.sh` 게이트 실행 (259행) | `bash harness check --strict` |
| `ci-gate.sh` 엔진 분기 (76~77행) | `bash harness check --strict [--base <ref>] [--json]` |

이 고정은 엔진 노드가 `check` 하나뿐이던 때의 가정이다. ADR 0038 결정 4 는 그 가정을 알고 하드코딩을 유지하면서
"엔진 직접 호출 노드가 둘 이상 되면 graph.yaml 데이터로 옮긴다"고 적었고, ADR 0029 의 확정하지 않은 것도 같은
조건을 걸었다. 지금 엔진 노드는 `check`, `rn-design`, `link-dev`, `link-planning` 네 개라 조건이 이미 충족됐다.
그 사이 고정이 남긴 결과는 다음과 같다.

- `rn-design` 노드를 실행하면 시안 대조가 아니라 `check --strict` 가 돈다. 하네스 원본처럼 `check` 가 등재된
  저장소에서는 엉뚱한 판정이 통과해 거짓 PASS 가 나온다. `check` 가 배포되지 않는 모바일 설치본에서는 등재되지 않은
  커맨드라 항상 FAIL 이 나온다.
- 생성기인 `link-dev`·`link-planning` 도 같은 경로를 타서, 등록 대신 `check` 가 돈다. `link-dev` 가 배포되는 기획
  설치본에는 `check` 가 없으므로 이 노드는 실행할 수 없다.
- `graph-check.sh` 는 엔진 노드를 만나면 셸 계약 검사를 건너뛰고 skip 으로 끝낸다(169~172행). 그래서 정의와 실행의
  어긋남을 잡는 검사기가 이 결함을 한 번도 보지 못했다.

## 결정

**엔진 노드는 `graph.yaml` 의 `command:` 필드로 서브커맨드를 밝힌다. 커맨드마다 다른 인자는 `graph-parse.sh` 의
공유 헬퍼 한 곳에서 정하고, `graph-check` 는 그 커맨드가 설치본에 실제로 있는지 대조한다.**

1. **`runtime: engine` 노드는 `command:` 를 반드시 가진다.** 값은 엔진 서브커맨드 이름 하나다. 지금 네 노드의 값은
   `check`, `rn-design`, `link-dev`, `link-planning` 이다. `runtime: shell` 노드는 이 필드를 갖지 않는다.
   필드가 없는 엔진 노드는 정의 결함이므로, 실행기는 `check` 로 대신 채우지 않고 실패로 끝낸다. 비어 있을 때 `check`
   로 채우는 동작이 바로 이슈 #442 의 원인이기 때문이다.
2. **커맨드에만 맞는 인자는 `graph.yaml` 에 적지 않는다.** `check` 의 `--strict`, `ci-gate` 가 넘기는 `--base <ref>`,
   기계 판독 출력의 형태(`check` 는 stdout 으로 내는 `--json` 플래그이고 `rn-design` 은 `--json <파일>` 경로 인자다)는
   `graph-parse.sh` 에 두는 공유 헬퍼 하나가 커맨드별로 분기해 만든다. `graph-run.sh` 의 두 자리와 `ci-gate.sh` 의
   엔진 분기는 이 헬퍼 하나로 `harness` 를 부른다. 헬퍼의 이름은 `graph_engine_exec` 이다. `check` 만 전용 인자
   (`--strict`·`--base`)와 stdout `--json` 을 받고, 그 밖의 커맨드는 `--json <파일>` 만 받는 일반 형태로 부른다.
   새 엔진 노드가 다른 인자를 요구하면 그때 헬퍼에 분기를 더한다.
3. **`graph-check` 는 이 스택에 배포되는 엔진 노드마다 커맨드 실존을 대조한다.** 대조는 두 단계다.
   - 정의에 `command:` 가 있는지 본다. 없으면 FAIL 이다.
   - `./harness --help` 의 커맨드 목록을 **한 번만** 읽고, 그 목록에 `command:` 값이 있는지 대조한다. 없으면 이
     설치본에 등재되지 않은 커맨드라 FAIL 이다. 노드마다 `--help` 를 따로 부르지 않는 이유는 `graph-run` 이 실행마다
     `graph-check` 를 먼저 부르기 때문이다. Windows 에서는 Python 기동 비용이 엔진 노드 수만큼 모든 노드 실행에
     붙는다. 런처가 없거나 Python 을 찾지 못해 목록이 비면 통과로 세지 않고 미실행(skip)으로 적는다.
   - `runtime: shell` 노드가 `command:` 를 가지면 FAIL 이다. 이 필드는 엔진 노드의 것이다.

   셸 문자열 계약 검사(`--json`·`exit 2`)를 엔진 노드에 적용하지 않는 기존 skip 은 그대로 둔다. 그 계약은 여전히
   `.harness/tests` 회귀가 지킨다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 노드 id 를 서브커맨드 이름으로 보는 암묵 규칙 | 노드 id 와 필드명은 외부 오케스트레이터가 소비하는 공개 계약이다(ADR 0012 되돌리는 비용 표). id 를 커맨드로 겸하면 id 를 바꿀 때 실행 커맨드까지 함께 깨진다. 또 id 와 커맨드 이름이 다른 노드를 정의할 수 없게 된다 |
| `graph.yaml` 에 `args:` 필드를 두어 인자 전체를 데이터로 적는다 | 파서는 한 줄짜리 `키: 값` 만 읽는 평면 awk 다. 목록·인용을 쓸 수 없고 값에 `#` 도 쓸 수 없다. 또 `--base` 의 ref 와 json 보고서 경로는 실행 시점에 정해지므로 자리 표시 문법과 치환 규칙을 새로 만들어야 한다. 그 문법은 실행기 셋과 외부 소비자가 모두 같은 뜻으로 해석해야 하는 새 계약이 된다 |
| 하드코딩을 두고 실행기마다 노드 id 로 `case` 분기를 더한다 | 같은 분기가 `graph-run.sh` 두 자리와 `ci-gate.sh` 에 세 벌 생긴다. ADR 0013 결정 4(파서는 한 벌)가 막으려던 사본 분기이고, ADR 0038 결정 4 가 적은 전환 조건(엔진 노드 둘 이상)도 이미 넘었다 |
| 엔진 커맨드마다 `.sh` 런처를 만들어 `runtime: shell` 노드로 바꾼다 | 런처 경로는 배포된 뒤 지우지 않는 공개 경로가 된다(ADR 0029 결정 4). 커맨드가 늘 때마다 배포 목록과 런처 파일이 함께 는다. 그리고 `check` 의 `--base`·stdout `--json` 은 셸 판정기 계약과 모양이 달라서, 이렇게 해도 `ci-gate.sh` 의 엔진 분기는 사라지지 않는다 |
| `graph-run`·`ci-gate` 를 엔진으로 옮기는 이관과 함께 고친다 | 이관 순서는 ADR 0033 결정 3 이 정했고 슬라이스마다 스펙이 필요하다. 거짓 PASS 를 내는 결함의 수정을 이관 일정에 묶으면 결함이 그만큼 오래 남는다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (구현 전) | 이 문서만 지우면 된다 |
| 구현 후, 대상 배포 전 | 낮다. `graph.yaml` 네 노드의 `command:` 행, `graph-parse.sh` 의 컬럼과 헬퍼, 읽는 쪽 세 스크립트, `graph-check` 의 대조, 추가한 selftest 케이스를 한 PR 로 되돌린다. 다만 되돌리면 이슈 #442 의 거짓 PASS 가 다시 생긴다 |
| 대상에 배포된 뒤 | 중간이다. 되돌린 하네스를 대상마다 `harness update` 로 다시 받아야 한다. `graph.yaml` 은 하네스 소유라 갱신이 덮으므로 대상이 손으로 고칠 곳은 없다 |
| 외부 오케스트레이터가 `command:` 를 읽기 시작한 뒤 | 높다. 필드 이름과 값이 공개 계약이 되어, 필드를 지우거나 이름을 바꾸면 그 소비자가 엔진 노드를 실행하지 못한다 |

## 결과

### graph-parse.sh 의 TSV 컬럼

`graph_parse` 가 내는 TSV 에 10번째 컬럼 `command` 를 **기존 9개 컬럼 뒤에** 덧붙인다. 순서는
`id, kind, stack, script, json, gate, runtime, live, base, command` 가 된다. 값이 없으면 다른 컬럼처럼 `-` 로
낸다. 앞 컬럼의 위치가 그대로이므로 `cut -f<번호>` 로 읽는 자리는 고치지 않아도 된다.

다만 `IFS=$'\t' read -r` 로 아홉 변수를 받는 자리는 반드시 함께 고친다. `read` 는 남은 필드를 마지막 변수에
몰아 넣기 때문에, 변수를 늘리지 않으면 `BASEV` 에 `-<탭>-` 같은 값이 들어간다. 그러면 `graph-check` 는 모든
노드의 `base` 를 규약 밖으로 보고 FAIL 을 낸다.

| 읽는 쪽 | 자리 | 읽는 방식 | 이 결정으로 할 일 |
|---|---|---|---|
| `graph-check.sh` | 108행 노드별 계약 루프 | `read -r` 9변수 | 10번째 변수를 더하고, 결정 3 의 대조를 169~172행 엔진 분기에 넣는다. `runtime: shell` 노드가 `command` 를 가지면 FAIL 로 잡는다 |
| `graph-check.sh` | 210행 gate 참조 루프 | `read -r` 9변수 | 10번째 변수만 더한다 |
| `graph-check.sh` | 94·209·234행 | `cut -f1`·`-f1,2`·`-f4` | 고치지 않는다 |
| `graph-run.sh` | 131~134행 노드 행 | `cut -f2,3,4,6` | 위치는 그대로다. `cut -f10` 으로 커맨드를 더 읽고 225행을 헬퍼 호출로 바꾼다 |
| `graph-run.sh` | 172~173·247~250행 게이트 행 | `cut -f3,4` | 위치는 그대로다. 게이트의 커맨드를 더 읽고 259행을 헬퍼 호출로 바꾼다 |
| `ci-gate.sh` | 60행 판정기 루프 | `read -r` 9변수 | 10번째 변수를 더하고 76~77행을 헬퍼 호출로 바꾼다 |
| `.harness/core/project.py` | 45행 주석·`INSTALLED_STACK_PROBES` | TSV 를 읽지 않는다 | 고치지 않는다. `graph-parse.sh` 와 공유하는 것은 스택 판정(`graph_stack`)의 기준뿐이다 |
| `.harness/tests/test_integrity_check_cmd.py` | 386~391행 | `graph_stack` 함수 본문을 대조한다 | 고치지 않는다. TSV 를 읽지 않는다 |
| `.harness/tests/test_gate_self_record.py` | 328~332행 | `graph-parse.sh` 를 픽스처로 복사해 실행한다 | 고치지 않는다. 픽스처 정의(`GRAPH`)에 엔진 노드가 없다 |

`.harness/` 의 Python 코드에는 TSV 를 직접 읽는 곳이 없다(2026-12-11 검색). 셸 회귀 `selftest-harness.sh` 의
이슈 #224 케이스(4187~4212행)는 `check` 노드의 인자가 `check --strict` 로 시작하는지 본다. 이 결정 뒤에도
`check` 의 인자는 같으므로 그 케이스는 그대로 통과해야 한다. `rn-design`·`link-dev`·`link-planning` 이 자기
커맨드로 불리는지 보는 케이스는 새로 더한다.

### 외부 오케스트레이터

외부 오케스트레이터는 TSV 가 아니라 `graph.yaml` 을 직접 읽는다. 새 필드는 기존 키를 바꾸지 않고 하나를 더할
뿐이므로 `version: 1` 은 그대로 둔다. `command:` 를 모르는 소비자가 어떻게 동작하는지는 그 소비자가 엔진 노드를
어떻게 불러 왔는지에 따라 갈린다.

- 모르는 키를 무시하고 `check` 를 고정으로 붙여 왔다면 동작이 지금과 같다. `check` 노드는 맞게 돌고, 나머지 세
  노드는 이슈 #442 와 같은 오동작을 계속한다. 그 소비자가 `command:` 를 읽어야 고쳐진다.
- 모르는 키를 무시하고 `harness` 를 서브커맨드 없이 불러 왔다면, 엔진이 usage 를 내고 2(미실행)로 끝난다. 통과로
  세지 않으므로 거짓 PASS 는 생기지 않는다.
- 모르는 키를 오류로 다루는 엄격한 파서라면 정의를 읽지 못한다. `contracts.md` 에 `graph.yaml` 의 소비자가 등록돼
  있지 않아 실제로 그런 소비자가 있는지는 [확인 필요]다.

### 할 수 없게 된 것과 미루는 것

- 이 결정 때문에 **할 수 없게 된 것**: `command:` 없이 엔진 노드를 정의하는 일이다. `graph-check` 가 FAIL 하고,
  실행기는 `check` 로 대신 채우지 않는다.
- 이 결정이 **미루는 것**: 엔진 노드의 기계 판독 출력을 셸 판정기 계약 하나로 맞추는 일이다. 형태의 차이는 헬퍼가
  흡수할 뿐이고 계약을 바꾸지 않는다(ADR 0029 결정 3).

## 확정하지 않은 것

- **`graph.yaml` 의 `version` 을 올릴지**: 위에서는 하위 호환이라 1 로 두었다. 엄격한 파서를 쓰는 외부 소비자가
  확인되면 다시 정한다.

## 구현에서 확정한 것

- **원본 저장소의 대조 공백**: `graph_stack` 은 하네스 원본을 `backend` 로 판정하므로, 원본의 `graph-check` 는
  `stack: mobile` 인 `rn-design` 과 `stack: planning` 인 `link-dev` 를 대조하지 않는다. 그 자리를 데이터로 메우는
  Python 회귀 `.harness/tests/test_graph_engine_command.py` 를 더했다. 엔진 노드마다 `command:` 가 있는지,
  `.harness/commands/` 에 실재하는지, 노드가 적용되는 모든 스택의 설치본에 배포되는지를 본다.
- **대상 경로 `.` 채우기**: `check` 가 아닌 엔진 판정기(`rn-design`)에는 셸 판정기처럼 대상 `.` 를 채운다. 사용자가
  `--` 뒤에 대상을 직접 주면 겹쳐 넣지 않는다. `check` 는 작업 디렉터리가 대상이라 채우지 않고, 생성기 엔진 노드
  (`link-dev`·`link-planning`)는 대상이 필수 인자라 사용자가 준 인자를 그대로 넘긴다.
- **회귀**: `selftest-harness.sh` 의 ⑮-2at-2b 가 인자를 기록하는 가짜 `harness` 로 `graph-run`(rn-design·check·
  link-planning)과 모바일 최소 픽스처의 `ci-gate --live` 를 돌려 첫 인자가 `command:` 값인지 본다. `graph-check` 가
  없는 command 와 누락된 command 를 FAIL 로 잡는지도 같은 케이스가 본다.
