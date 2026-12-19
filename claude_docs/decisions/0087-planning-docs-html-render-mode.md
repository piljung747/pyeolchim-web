# 0087. 기획 문서 HTML 은 `plan-docs-check --render` 가 `_workspace/planning-docs/` 에 만들고, 화면 셸은 dev-docs 렌더에서 셸 함수를 떼어 함께 쓴다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. 엠대시로 인과·부연·대조를
     뭉뚱그리지 말고 접속사나 콜론으로 풀어 쓴다. 표 셀과 절 제목은 대상이 아니다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-11-20 |
| 관련 | 스펙 0089, 스펙 0088, ADR 0086, ADR 0081, ADR 0033, ADR 0029, `.harness/commands/plan_docs_check.py`, `.harness/core/devdocs/render.py`, `.harness/core/devdocs/render_operations.py`, `.harness/core/deploy.py` |

## 맥락

스펙 0089 는 기획 문서(기능 정의서·정책서)를 사람이 읽는 HTML 사본으로 만들라고 요구한다. 정본은 Markdown 이고, HTML 은 커밋하지 않는 빌드 산출물이다. 스펙 §5 가 이 ADR 에 넘긴 결정은 여섯 가지다. 렌더 명령의 모양, 출력 위치와 `.gitignore` 등록, dev-docs 화면 셸의 재사용 방식, Markdown 을 HTML 로 바꾸는 방법, 판정기 계산을 재사용하는 함수 경계, `service-planner` 의 실행 지시 위치다.

선택지를 좁힌 제약은 다음과 같다.

- 요청자는 새 시스템을 만들지 말고 기존 구조를 재사용하라고 했다. 렌더는 계산 상태·영향 관계·인계 판정을 새로 계산하지 않고 판정기의 계산을 그대로 써야 한다(스펙 §2). 여기서 계산 상태는 문서의 상태 절과 HEAD 커밋의 승인 대장으로 판정기가 정하는 상태(`승인`·`재검토 필요` 포함)이고, 인계 판정은 인계 검증 H1~H6 의 결과다.
- 종료 코드는 요청자가 확정했다. 문서 검증(D1~D6)이 FAIL 이면 HTML 은 만들고 exit 1, 통과면 exit 0 이며, 인계 검증의 실패는 종료 코드를 바꾸지 않는다.
- 기획 설치본은 허용 목록으로 배포된다(ADR 0086 결정 1). `.harness/` 는 테스트·캐시만 빼고 가므로 `core/devdocs/` 의 렌더 모듈은 기획 설치본에도 있다. 그런데 화면 셸이 쓰는 스타일과 스크립트(`docs.css`·`docs.js`)는 `.claude/skills/dev-docs/assets/` 에 있고, `dev-docs` 스킬은 기획 허용 목록에 없다. 그래서 지금 기획 설치본에는 셸 코드는 있어도 셸 자산이 없다.
- `core/devdocs/render.py` 의 `page()` 는 dev-docs 전용 가정을 품고 있다. 좌측 메뉴 항목(`NAV`)이 개발 산출물 목록으로 고정돼 있고, 운영 매뉴얼 접힘 그룹을 그리려고 `core.devdocs.operations` 를 읽으며, 머리에는 "개발 산출물" 상표와 분석 기준 커밋 줄이 있고, `<head>` 에서 운영 매뉴얼용 `ops-embed.js` 를 언제나 부른다.
- 엔진 커맨드의 배포 단위는 `.harness/commands/` 의 모듈 파일 하나다(ADR 0033 결정 1). 이름이 `_` 로 시작하거나 하위 디렉토리에 있는 모듈은 prune 대상이 아니어서 모든 스택에 간다.
- `docs/planning/` 은 대상 소유 디렉토리(`TARGET_OWNED_DIRS`)이고, 렌더는 그 아래 파일을 고치지 않으며 출력 디렉토리 밖에 쓰지 않는다(스펙 A11).
- 하네스에는 이미 사람이 쓴 Markdown 을 HTML 로 옮기는 함수가 있다. `core/devdocs/render_operations.py` 의 `md_to_html` 이 제목·문단·번호 목록·글머리 목록·표·코드 블록·인용·인라인 코드를 다루고, 모든 글자를 `html.escape` 로 이스케이프한다.

## 결정

### 1. 렌더는 `plan-docs-check` 의 새 모드 `--render` 다

- 엔진 명령은 `./harness plan-docs-check . --render` (Windows `harness.cmd plan-docs-check . --render`) 다. 값은 받지 않는다. 출력 위치를 바꾸는 옵션은 두지 않는다(`conventions/lean.md`).
- `--render` 는 `--handoff`·`--fingerprint`·`--impact` 와 같은 배타 모드다. 둘 이상을 주면 지금 규칙대로 미실행(exit 2)이다. `--json=<파일>` 은 함께 받는다. 보고의 `mode` 는 `render` 이고, 문서 검증 보고와 같은 `checks` 에 `render`(목록 첫 화면 경로, 만든 화면 수)를 더한다.
- 동작 순서는 다음과 같다. `Judge` 를 한 번 만들고 문서 검증을 돌린 뒤, 폐기가 아닌 기능마다 인계 판정을 구하고, 화면을 쓴다. 종료 코드는 문서 검증의 FAIL 로만 정한다.

| 상황 | HTML | 종료 코드 |
|---|---|---|
| 문서 검증 통과 | 만든다 | `0` (인계 판정 실패가 있어도 `0`) |
| 문서 검증 FAIL | 만든다. 목록 첫 화면 머리에 FAIL 목록(조건 번호, 파일 경로, ID)을 싣는다 | `1` |
| git HEAD 를 못 읽음 | 만든다. 인계 판정 칸은 "미실행" 과 사유를 적고, 계산 상태는 승인 계산 없이 적는다 | 문서 검증 결과대로 `0` 또는 `1` |
| `docs/planning/` 없음, 셸 자산 없음, 배타 모드 중복 | 만들지 않는다 | `2` |

- HEAD 를 못 읽을 때 미실행으로 끝내지 않는 이유는 문서 검증 모드가 이미 같은 상황에서 승인 계산 없이 진행하기 때문이다. 판정할 수 없는 인계 판정은 통과로도 실패로도 적지 않는다(ADR 0011).
- 런처는 새로 만들지 않는다. `plan-docs-check` 스킬의 `scripts/plan-docs-check.sh` 가 인자를 그대로 넘기므로 `--render` 도 그대로 간다.
- `graph-check` 스킬의 `graph.yaml` 에 노드를 더하지 않는다. 노드는 실행 파일 단위이고(ADR 0086 고려한 대안의 마지막 행), 렌더는 같은 실행 파일의 모드다. `plan-docs-check` 노드의 `note` 에 `--render` 를 덧붙이기만 한다.
- `deploy.py` 의 `PLANNING_*` 명령 목록은 바뀌지 않는다. 렌더 코드가 `plan_docs_check` 모듈과 `core/` 에만 있기 때문이다. 바뀌는 목록은 결정 3 의 셸 자산 하나다.

### 2. 출력 위치는 `_workspace/planning-docs/` 이고, `.gitignore` 는 기존 `IGNORES` 의 `_workspace/` 를 그대로 쓴다

- 목록 첫 화면은 `_workspace/planning-docs/index.html` 이다. 문서 화면은 `features/<원본 파일 이름>.html`·`policies/<원본 파일 이름>.html` 이고, 셸 자산은 `assets/` 에 복사한다. 화면 파일 이름을 ID 가 아니라 원본 파일 이름(확장자 제외)으로 짓는 이유는 D2(ID 형식·중복) FAIL 인 문서도 겹치지 않는 이름으로 렌더하기 위해서다. 링크는 판정기의 `by_id` 로 ID 에서 문서를 찾아 그 파일 이름으로 잇는다.
- 렌더는 쓰기 전에 `_workspace/planning-docs/` 를 지우고 다시 만든다. 그래서 지워진 기획 문서의 화면이 남지 않는다. 지우는 범위는 이 디렉토리 하나다.
- `deploy.IGNORES` 의 `_workspace/` 는 스택과 무관하게 모든 설치의 `.gitignore` 에 들어간다(`install.py`). 그래서 새 무시 줄을 더하지 않고도 스펙 A2(렌더 뒤 `git status --porcelain` 에 출력이 나오지 않음)가 성립한다.
- `docs/planning/` 안에 쓰지 않는다. 스펙 A11 이 그 아래 파일 목록이 렌더 전후에 같기를 요구하고, 그 디렉토리는 기획자가 커밋하는 대상 소유 자리다.

### 3. 화면 셸은 `render.py` 에서 셸 함수를 떼어 dev-docs 와 기획 렌더가 함께 쓰고, 셸 자산 두 개만 기획 허용 목록에 더한다

- `core/devdocs/render.py` 에 dev-docs 가정이 없는 셸 함수를 둔다. 이 함수는 문서 제목, 본문, 상표 문구, 머리의 메타 줄, 좌측 메뉴 HTML, 깊이, `<head>` 스크립트 목록, 본문 끝 스크립트 목록, manifest 를 인자로 받아 지금의 HTML 골격(`dd-header`·`dd-layout`·`dd-nav`·`main`·맨 위로 버튼·`assets/docs.css`·`assets/docs.js`)을 낸다. 함수 이름은 `naming-guardian` 이 판정한다.
- 지금의 `page()` 는 그 셸 함수를 부르는 dev-docs 판으로 남는다. `NAV`·운영 매뉴얼 그룹·보안 보고서 표시·분석 기준 커밋 줄·`ops-embed.js` 는 `page()` 가 만들어 넘긴다. 그래서 dev-docs 의 모든 호출처는 바뀌지 않고, dev-docs 출력은 바이트 단위로 같아야 한다. 기존 dev-docs 회귀(`test_dev_docs_*`)가 이것을 판정한다.
- 기획 렌더는 셸 함수에 기획 메뉴를 넘긴다. 메뉴는 "목록", 기능 정의서 ID 목록, 정책서 ID 목록이다. 상표는 "<저장소 디렉토리 이름> 기획 문서" 이고, 메타 줄은 HEAD 커밋, 생성 시각, 하네스 버전이다. `ops-embed.js` 는 넘기지 않는다. 기획 목록 첫 화면은 dev-docs 개요(`render_index.py`)를 쓰지 않는다. 그 화면은 산출물 카드·실행 이력·검증 집계로 짜여 있어 기획 문서와 맞는 부분이 없기 때문이다. 목록 표는 dev-docs 와 같은 `grid` 표 클래스와 `badge` 클래스로 그린다.
- 기획 화면의 페이지 빌더는 `core/devdocs/` 에 새 모듈 하나로 둔다. 이 모듈은 판정기 모듈을 import 하지 않고, `plan_docs_check` 가 만든 화면용 dict 만 받는다. `core/` 는 세 스택에 통째로 가므로 이 파일은 백엔드·프론트 설치본에도 가지만, 그쪽에는 부르는 명령이 없다. dev-docs 렌더 모듈이 지금 기획 설치본에 같은 방식으로 가 있는 것과 대칭이다.
- 셸 자산은 `.claude/skills/dev-docs/assets/docs.css`·`docs.js` 두 파일을 기획 설치본에도 보낸다. `deploy.py` 에 파일 단위 허용 목록 하나를 더하고 `_planning_allows` 가 그 경로를 정확히 대조한다. `SKILL.md` 는 보내지 않으므로 기획 설치본에 `dev-docs` 스킬이 등록되지 않는다. 기획 렌더는 dev-docs 와 같은 방식으로 엔진 루트에서 `.claude/skills/dev-docs/assets/` 를 찾고, 두 파일 중 하나라도 없으면 미실행(exit 2)이다.
- `[가설]`·`[미결정]` 강조는 HTML `mark` 요소로 한다. 브라우저 기본 강조라서 `docs.css` 를 고치지 않는다. dev-docs 자산을 기획 요구로 바꾸면 dev-docs 화면이 함께 바뀐다.

### 4. Markdown 변환은 `md_to_html` 을 `render.py` 로 옮겨 함께 쓴다

- `render_operations.py` 의 `md_to_html` 과 그 보조(`_inline`, 목록 항목 정규식)를 셸과 같은 `render.py` 로 옮긴다. `render_operations.py` 는 그 이름을 다시 import 해서 쓰므로 운영 매뉴얼의 동작과 기존 테스트(`test_dev_docs_operations.py` 의 `render_operations.md_to_html` 호출)는 바뀌지 않는다. 옮기는 이유는 기획 렌더가 운영 매뉴얼 페이지 모듈에 기대지 않게 하려는 것이다. 그 모듈은 `core.devdocs.operations` 를 import 하고, 운영 문서의 요구로 바뀐다.
- 지원 범위는 이 함수가 이미 다루는 것이다. 스펙 A9 의 제목·표·번호 목록·글머리 목록·인라인 코드·코드 블록을 모두 포함한다. 새 문법을 더하지 않는다.
- 이스케이프(스펙 A10)는 이 함수가 이미 한다. 인라인 글은 `_inline` 이 백틱 코드를 떼어 둔 뒤 나머지를 `html.escape` 하고, 코드 블록은 통째로 이스케이프한다. 그래서 원문의 `<script>` 나 `<img onerror=…>` 는 글자로 남는다.
- `mark` 강조는 변환이 끝난 HTML 에서 `[가설]`·`[미결정]` 글자를 감싸서 한다. 두 표시에는 이스케이프되는 글자가 없으므로 치환이 태그를 만들거나 깨뜨리지 않는다.
- 기획 문서의 제목 줄(`# FN-001 …`)과 머리표는 본문 변환에 넣지 않고 화면 머리에 따로 그린다. 절(`## …`)부터 변환한다.

### 5. 판정기 계산은 `plan_docs_check` 의 `Judge` 와 `Doc` 에 공개 메서드 세 개를 두어 재사용한다

렌더는 `Judge` 를 만들고 아래 메서드만 부른다. 상태·참조·인계를 렌더 쪽에서 다시 계산하지 않는다.

| 쓰임 | 경계 | 지금 코드와의 관계 |
|---|---|---|
| 계산 상태 | `Judge.status(doc)` | 그대로 쓴다 |
| 문서 검증 FAIL 과 주의 | `Judge.check_docs()` 뒤의 `fails`·`notes` | 그대로 쓴다. 승인 대장이 작업 트리에만 바뀐 경우의 주의(스펙 A8)는 `notes` 에 이미 있다 |
| 남은 `[가설]`·`[미결정]` | 새 `Doc` 메서드: 규범 절에서 표시가 든 줄을 (절 이름, 표시, 줄) 목록으로 준다 | H3·H6 가 지금 `normative_text()` 에서 표시의 유무를 보는 것을 이 메서드로 바꾼다. 그래서 개수와 인계 판정이 같은 범위를 본다 |
| 정책을 참조하는 기능 | 새 `Judge` 메서드: 정책·요구사항 ID 를 받아 그 ID 를 참조하는 기능 목록을 준다 | `--impact` 의 목록 계산을 이 메서드로 옮기고 `--impact` 가 이것을 부른다 |
| 인계 판정 | 새 `Judge` 메서드: 기능 ID 하나의 인계 실패 목록(조건, ID, 경로, 문구)을 `fails` 에 더하지 않고 돌려준다 | `check_handoff` 의 반복 본문을 이 메서드로 옮기고, `check_handoff` 는 그 결과를 `fails` 에 더한다. 그래서 `--handoff` 보고와 화면의 문구가 같은 함수에서 나온다(스펙 A7) |

- 표시는 규범 절 안에서만 센다. 지문과 인계 판정이 보는 범위와 같게 하려는 것이다(ADR 0086 결정 6). `## 메모` 의 표시는 본문에서는 `mark` 로 강조하지만 개수와 머리 목록에는 넣지 않는다.
- 목록 첫 화면의 인계 판정 칸은 다음 규칙으로 적는다. 그 기능의 인계 실패가 있으면 실패 조건 번호(H1~H6)를 적는다. 인계 실패는 없지만 묶음에 문서 검증 FAIL 이 있으면 "문서 검증 FAIL" 을 적는다. `--handoff` 명령은 문서 검증 FAIL 을 이어받아 실패하기 때문이다. 둘 다 없을 때만 "통과" 다. 렌더는 문서 검증 FAIL 을 기능별로 나눠 귀속시키는 계산을 새로 하지 않는다.
- 메서드 이름은 `naming-guardian` 이 판정한다.

### 6. `service-planner` 의 지시는 핵심 역할 6 과 반환 줄에 둔다

- `service-planner` 에이전트 정의의 `## 핵심 역할` 6(문서 검증과 문장 검사를 통과시킨다)에 "통과한 뒤 `./harness plan-docs-check . --render` 를 실행한다" 를 더한다. 렌더는 검증이 FAIL 이어도 HTML 을 만들지만, 에이전트는 FAIL 을 0 으로 만든 뒤에 한 번 렌더한다. 중간 렌더는 사람이 보지 않는 출력이라 비용만 든다.
- 같은 정의의 `## 입력/출력 프로토콜` 의 반환 줄과 `## 작업 원칙` 의 반환값 줄에 "목록 첫 화면 경로(`_workspace/planning-docs/index.html`)" 를 더한다. 렌더가 exit 2 로 끝나면 경로 대신 미실행 사유를 적는다.
- `plan-docs-check` 스킬의 `SKILL.md` 는 `## 절차` 1 의 실행 예에 `--render` 한 줄을 더하고, 종료 코드 표 아래에 "렌더 모드의 exit 1 은 문서 검증 FAIL 이고 HTML 은 만들어졌다" 를 적는다. 스킬 설명(frontmatter)에 "HTML 로 보여줘" 류 요청을 더할지는 구현 때 트리거 실측으로 정한다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 별도 엔진 명령(`plan-docs-render` 등)을 둔다 | 문서 묶음 읽기, 승인 대장의 HEAD 계산, 인계 판정을 모두 `plan_docs_check` 에서 import 해야 한다. 명령 모듈이 다른 명령 모듈을 import 하면 prune 이 한쪽만 뺄 때 깨지고, `PLANNING_ENGINE_CMD`·`PLANNING_ONLY_ENGINE_CMD` 에 행이 하나씩 늘어난다. 종료 코드도 문서 검증과 같으므로 모드로 충분하다 |
| `--render` 를 문서 검증의 부가 옵션으로 두어 `--handoff` 와 함께 받는다 | 인계 검증 모드의 종료 코드는 인계 실패로 1 이 되는데, 요청자는 렌더의 종료 코드가 인계 실패에 영향받지 않는다고 확정했다. 한 실행에 두 종료 규칙이 겹친다 |
| 렌더 코드를 `commands/` 아래 `_` 로 시작하는 보조 모듈에 둔다 | `prune_engine` 은 `_` 로 시작하는 모듈을 빼지 않아 모든 스택에 간다. 그렇다면 공용 바닥인 `core/` 에 두는 것과 결과가 같고, `commands/` 에 명령이 아닌 파일이 생긴다 |
| 렌더 코드를 `plan_docs_check.py` 한 파일에 모두 넣는다 | 판정기 파일이 이미 646줄이고, 화면 HTML 이 섞이면 판정 규칙을 고치는 사람이 화면 코드까지 읽어야 한다. 페이지 빌더는 dev-docs 렌더 모듈들 옆에 두는 것이 화면 셸과 함께 고치기 쉽다 |
| 출력을 `docs/planning-html/` 등 `docs/` 아래에 둔다 | `.gitignore` 에 새 줄이 필요하다. `IGNORES` 는 모든 스택에 붙으므로 기획 전용 무시 목록을 새로 만들어야 한다. 또 `docs/development-docs/` 는 커밋하는 산출물(ADR 0081 결정 3)이라서, 같은 `docs/` 아래의 커밋하지 않는 사본은 사람이 커밋 대상으로 오해하기 쉽다 |
| 출력을 `docs/planning/` 안(예: `docs/planning/_html/`)에 둔다 | 스펙 A11 이 그 아래 파일 목록의 불변을 요구한다. 대상 소유 디렉토리에 하네스 산출물을 섞으면 ADR 0086 결정 4 의 분리가 무너진다 |
| `page()` 를 그대로 부른다 | 좌측 메뉴에 개발 산출물 14개 링크가 고정으로 나오고, 기획 설치본에는 그 화면이 없어 모두 끊긴 링크다. 머리 상표도 "개발 산출물" 이다 |
| `page()` 에 `stack`·`nav` 같은 분기 인자를 더한다 | dev-docs 전용 가정이 함수 안에 남은 채 분기만 늘어난다. 셸 함수를 떼면 `page()` 의 본문이 dev-docs 가정만 갖게 되어 각 쪽이 자기 가정을 소유한다 |
| 기획 렌더가 셸 HTML 과 CSS 를 따로 복제한다 | 스펙 A13 이 dev-docs 셸을 쓰라고 요구한다. 복제하면 dev-docs 셸을 고칠 때 기획 화면이 조용히 달라진다 |
| `docs.css`·`docs.js` 를 `.harness/core/devdocs/assets/` 로 옮긴다 | `.harness/` 는 세 스택에 통째로 가므로 허용 목록을 고치지 않아도 된다. 하지만 dev-docs 의 자산 위치가 스킬과 엔진 두 곳으로 갈라지고, 백엔드·프론트 설치본의 갱신이 스킬 자산을 고아로 정리하는 변경까지 함께 한다. 기획 요구 때문에 두 스택의 dev-docs 배포를 바꾸게 된다 |
| `dev-docs` 스킬 디렉토리 전체를 기획 허용 목록에 넣는다 | `SKILL.md` 가 함께 가서 기획 저장소에서 개발 산출물 생성 스킬이 요청에 붙는다. Mermaid 번들(3.5MB) 같은 쓰지 않는 자산도 간다 |
| 기획 화면용 CSS 를 `docs.css` 에 더한다 | dev-docs 자산이 기획 요구로 바뀌고, 그 변경이 백엔드·프론트의 개발 산출물 화면에도 실린다. 브라우저 기본 `mark` 강조로 요구가 충족된다 |
| 외부 Markdown 라이브러리(`markdown`·`mistune`)를 쓴다 | 엔진은 표준 라이브러리만 쓴다(ADR 0029). 기획 설치본에 pip 설치 전제가 생긴다 |
| 기획 렌더 전용 Markdown 변환기를 새로 쓴다 | 같은 범위를 이미 다루고 이스케이프까지 하는 `md_to_html` 이 있다. 두 벌이면 한쪽만 고쳐지는 일이 생긴다 |
| 렌더가 판정기의 `--json` 보고를 읽어 화면을 만든다 | 보고에는 계산 상태와 인계 판정이 기능별 구조로 없고, 문구 문자열을 다시 파싱해야 한다. 같은 프로세스에서 `Judge` 를 직접 쓰면 파싱이 필요 없다 |
| 렌더 쪽에서 표시 개수·참조 기능·인계 결과를 계산한다 | 스펙 §2 가 금지한다. 판정기와 화면이 다른 답을 내는 경로가 생긴다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (미구현) | 이 ADR 만 고친다 |
| 구현 후 · 기획 저장소 사용 전 | 모드를 별도 명령으로 바꾸려면 `plan_docs_check` 의 렌더 분기를 새 모듈로 옮기고 배포 목록 두 곳과 회귀를 고친다. 출력 위치는 상수 하나와 `service-planner` 정의의 경로 두 줄이다. 셸 함수를 되돌리면 `render.py` 의 두 함수를 다시 합치고 dev-docs 회귀를 돌린다 |
| 기획 저장소 사용 후 | HTML 은 커밋하지 않으므로 옮길 데이터가 없다. 출력 위치를 바꾸면 사람이 즐겨찾기한 경로가 바뀌는 정도다. 셸 자산 허용 목록을 빼면 기획 설치본 갱신이 두 파일을 고아로 정리하고 렌더는 exit 2 가 된다. 이 ADR 에서 가장 비싼 선택은 `Judge` 공개 메서드다. 화면과 `--handoff`·`--impact` 가 같은 메서드를 쓰므로 경계를 바꾸면 세 경로의 회귀를 함께 고친다 |

## 결과

- 반영할 문서:
  - `service-planner` 에이전트 정의의 `## 핵심 역할` 6, 반환 줄 두 곳(결정 6).
  - `plan-docs-check` 스킬의 `SKILL.md` `## 절차` 와 종료 코드 설명(결정 6).
  - `graph-check` 스킬 `graph.yaml` 의 `plan-docs-check` 노드 `note`(결정 1).
  - `deploy.py` 의 기획 허용 목록 주석과 `SHELL_LIST_ORDER`(결정 3).
- 구현 때 바뀌는 파일: `.harness/commands/plan_docs_check.py`, `.harness/core/devdocs/render.py`, `.harness/core/devdocs/render_operations.py`, `core/devdocs/` 의 새 기획 페이지 모듈, `.harness/core/deploy.py`, `.harness/tests/test_plan_docs_render_cmd.py`(새 회귀), 배포 목록 회귀.
- 이 결정 때문에 **할 수 없게 된 것**:
  - 렌더 출력 위치를 실행마다 바꿀 수 없다.
  - 기획 화면만을 위한 스타일을 `docs.css` 에 넣을 수 없다. 필요해지면 기획 페이지 모듈이 따로 싣는 방법을 새로 정한다.
  - `md_to_html` 을 고치면 운영 매뉴얼과 기획 화면이 함께 바뀐다.
- 이 결정이 **미루는 것**:
  - 목록 첫 화면의 검색과 상태 필터(스펙 §2 `### 제안`). `docs.js` 의 도구 막대를 붙이면 된다.
  - 요구사항(REQ) 화면. 요구사항 정의서 슬라이스에서 메뉴 그룹 하나를 더한다.

## 확정하지 않은 것

- `md_to_html` 은 코드 블록 울타리로 백틱만 읽는다. 판정기의 `FENCE` 는 `~~~` 도 읽으므로, 기획 문서에 `~~~` 블록이 있으면 화면에서는 문단으로 보인다. 이스케이프는 그대로 되어 안전 문제는 아니다. 스펙 0088 실측 묶음(A16)에 `~~~` 가 나오면 `md_to_html` 에 더한다.
- 표 셀 안의 인라인 코드에 `|` 가 있으면 `md_to_html` 이 셀을 잘못 나눈다. 기획 문서의 수치 기준 표에서 이 경우가 실제로 나오는지 A16 검토 때 확인한다.
- `docs.js` 가 manifest 없이 모든 동작(테마 전환, 맨 위로, 해시 이동)을 하는지는 코드를 읽어 추정했다. 구현 회귀에서 기획 화면을 `file://` 로 열어 확인한다.

## 추기 (2026-11-20, 구현)

구현하면서 정한 이름과, 본문과 다르게 구현한 점을 적는다. 결정의 방향은 바꾸지 않았다.

- 이름은 `naming-guardian` 판정을 따랐다. 화면 셸 함수는 `render.py` 의 `shell_page`, 기획 페이지 모듈은 `core/devdocs/render_planning.py` 다. 결정 5 의 세 메서드는 `Doc.unresolved_marks`, `Judge.features_referring`, `Judge.handoff_failures` 다. 기획 설치본의 파일 단위 허용 목록은 `deploy.PLANNING_FILE` 이다.
- 결정 5 의 세 메서드 밖에 `Doc.unresolved_kinds` 를 하나 더 두었다. 남은 표시의 종류를 보고 문구 순서대로 돌려주며, `unresolved_marks` 의 결과만 읽는다. H3·H6 과 `--fingerprint` 경고가 같은 범위를 보게 하려는 것이다. 판정기의 옛 `normative_text` 는 쓰는 곳이 없어져 지웠다.
- 결정 1 은 렌더 결과를 `checks` 에 더한다고 했지만, 구현은 `--json` 보고의 최상위 키 `render`(목록 첫 화면 경로, 화면 수)로 둔다. `checks` 는 판정 항목의 목록이라 화면 수가 섞이면 소비자가 항목 수를 잘못 센다. `--impact` 가 `features` 를 최상위에 두는 것과 같은 모양이다.
- 결정 2 의 "원본 파일 이름" 은 종류 디렉토리 기준의 상대 경로로 구현했다. 하위 디렉토리는 `__` 로 펴서 화면 깊이를 하나로 둔다. 그래서 `a/b.md` 와 `a__b.md` 가 같은 이름이 될 수 있다. 대소문자만 다른 이름도 Windows 에서 같은 파일이 된다. 이런 겹침에는 뒤 문서의 화면 이름에 `-2` 같은 번호를 붙인다. 링크는 판정기의 `by_id` 로 찾은 문서의 화면으로 간다.
- 하네스 버전 읽기는 `dev_docs` 와 같은 코드를 둘 수 없어 `core/resources.py` 의 `harness_version` 으로 옮겨 함께 쓴다(대안 1행: 명령 모듈끼리 import 하지 않는다).
- "확정하지 않은 것" 의 셋째 항목(`docs.js` 가 manifest 없이 동작하는지)은 코드에서 확인했다. `docs.js` 는 `dd-manifest` 를 읽지 않는다. 브라우저로 여는 확인은 스펙 A16 수동 검토에 남긴다.
