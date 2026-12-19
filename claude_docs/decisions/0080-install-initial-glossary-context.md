# 0080. 신규 설치는 glossary·context 를 하네스 원본이 아니라 공용 초기본으로 깐다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-11-10 |
| 관련 | 이슈 #318·#216, `harness-install/templates/`, `install.py`(`init_template`·`glossary_leftover_rows`·`glossary_owner_basis`), `scaffold.py`(`compose_glossary`), selftest ⑮-2r3, `test_install_cmd.py`·`test_scaffold_cmd.py` |

## 맥락

하네스 원본의 `claude_docs/glossary.md`·`context.md` 는 하네스 저장소 자신의 기록이다. 용어사전에는 원본 바인딩 대상(mnalist)의 업무 용어가 160행 넘게 있고, context 의 Active focus 에는 하네스 저장소의 작업이 있다.

신규 설치는 이 두 파일을 그대로 깔았다. 백엔드 스캐폴딩만 자기 초기본(`new-backend-project/templates/harness/`)으로 덮어써 문제가 가려졌다. 프론트 스캐폴딩(`scaffold-fe.sh`)과 스캐폴딩 없는 `harness-install` 신규 설치에서는 남의 업무 용어가 설치본 용어사전에 남았다. 용어사전은 `naming-check` 의 판정 SSOT 라 `sell`·`buyer`·`dueDiligence` 가 '등록된 용어'로 통과했다. 생성 직후 안내("업무 도메인 용어가 비어 있다")와 `install.py` 안내("context.md 는 이미 비워졌다")도 사실과 달랐다.

두 파일은 `deploy.py` 의 PRESERVE 라 갱신이 고치지 않는다. 이미 생성된 대상은 손으로 지워야 한다.

## 결정

1. **신규 설치가 초기본을 깐다.** `install.py` 는 대상에 파일이 없을 때 `glossary.md` 는 `harness-install/templates/glossary.md` 로, `context.md` 는 `harness-install/templates/context-{stack}.md` 로 깐다. 대상이 이미 가진 파일은 지금처럼 보존한다. 초기본이 원본에 없으면 하네스 원본을 깔고 경고한다.
3. **context 초기본은 스택별 두 파일이다.** 백엔드 판에만 `du-nbiz-java-common` 사설 저장소 미결을 둔다. 설치가 백엔드 대상에 jar 를 `libs/` 로 동기화하기 때문이다.
4. **백엔드 스캐폴딩은 glossary 를 조립한다.** 공용 초기본(백엔드 판)에 `new-backend-project/templates/glossary-md/` 의 생성 표식 한 줄과 샘플·감사 로그 행을 끼운다. 공통 용어표를 두 벌로 두지 않으려는 것이다. 생성 결과는 이 결정 전과 바이트 단위로 같다. `project.md`·`context.md` 는 지금처럼 스캐폴딩 템플릿으로 덮는다.
5. **이미 생성된 대상은 갱신이 보고만 한다.** 보존한 `glossary.md` 에 하네스 원본에만 있는 행(물리명이 공용 초기본에 없다)이 **칸 내용까지 그대로** 남아 있으면 그 행을 출력한다(상한 20행). 파일과 종료 코드는 바꾸지 않는다.
6. **그 용어의 실제 주인은 보고에서 뺀다.** 두 `project.md` 로 판정한다. 대상의 `{PROJECT}` 나 `{REPO}` 가 원본의 `{PROJECT}` 와 같거나 `{PROJECT}-` 로 시작하면 주인이다. 원본 `mnalist` 에 대해 `mnalist-server`(`{PROJECT}=mnalist`)와 `mnalist-web`(`{PROJECT}=mnalist-web`)이 여기에 든다. 실물 두 설치본에 돌려 보면 이 제외가 없을 때 각각 1행·62행이 보고된다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 프론트 스캐폴딩에만 초기본을 둔다 | 스캐폴딩 없는 신규 설치가 그대로 샌다. 공통 용어표 사본이 둘이 되어 `row` 행처럼 한쪽만 고쳐진다 |
| 백엔드 스캐폴딩 템플릿을 그대로 공유한다 | 경로가 백엔드 생성기 번들 안이고, context 는 백엔드 전용 부분을 걸러내면 거의 남지 않는다. 블록 이름 `AUTH` 의 뜻도 두 스택이 다르다 |
| 하네스 원본 glossary·context 에서 업무 용어·포커스를 걷는다 | 하네스 저장소 자신의 작업 기록이 사라진다. 원본이 다시 차면 같은 사고가 난다 |
| 잔재를 물리명만으로 대조한다 | 대상이 스스로 등록한 `notice`·`permission` 같은 행까지 원본 잔재로 몬다 |
| 주인 대상을 이름 목록으로 둔다 | 목록이 코드에 박혀 원본 바인딩 대상이 바뀔 때 함께 고칠 곳이 생긴다. 두 `project.md` 의 식별자로 판정할 수 있다 |
| 갱신이 잔재를 지운다 | glossary 는 대상 소유 문서다(PRESERVE). 주인 판정이 틀리면 남의 용어사전을 지우게 된다 |

## 확정하지 않은 것

- 접두 판정(`{PROJECT}-`)은 원본과 이름 앞자리가 같은 무관한 프로젝트를 주인으로 볼 수 있다. 실사례가 나오면 대상 쪽 명시 선언으로 바꾼다.
- `project.md` 를 도출하지 않은 대상(하네스 원본 값이 그대로 남은 대상)은 `{PROJECT}` 가 원본과 같아 주인으로 판정된다. 그 대상은 `verify.sh` 가 원본 값 잔존으로 따로 잡는다.
- 공통 용어 누락 보고(`#216`)는 여전히 백엔드만 한다. 초기본이 스택 마커를 갖게 됐으므로 프론트로 넓힐 수 있다.
