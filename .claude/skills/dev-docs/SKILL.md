---
name: dev-docs
description: "코드에서 개발 산출물(용어사전·에러 코드 정의서 포함)을 생성·갱신하고 구현과의 정합성을 판정하는 오케스트레이터. '개발 산출물 전체 생성해줘', '테이블명세서 만들어줘', 'API명세서만 갱신', 'API 명칭 확정', '시퀀스다이어그램', '배치 작업 명세서', '로그 및 모니터링 명세서', '외부시스템 연동 명세서', '형상관리 및 배포 명세서', '환경설정 명세서', '소프트웨어 구성도', 'ERD 갱신', 'ERD 관계 근거 확인', '{서비스} 테이블명세서와 API명세서', '마지막 생성 이후 변경분 반영', '산출물과 구현 비교해서 불일치 보고' 요청과 재실행·부분 갱신에 사용할 것."
---

# dev-docs — 개발 산출물 생성·검증

12종 산출물을 코드에서 만들고, 코드와 문서가 어긋나는지 매번 판정한다. 설계 근거는 ADR 0081, 요구는 스펙 0043~0057·0061·0073~0079 이다.

## 누가 무엇을 하나

| 자리 | 맡는 것 | 맡지 않는 것 |
|---|---|---|
| 엔진 `harness dev-docs` | 분석(메타데이터·근거·확인 상태), HTML·Mermaid 생성, ERD 관계 대상 찾기와 mapper XML JOIN 확인, 판정, 이력 | 업무 흐름 고르기, 설명 문장 쓰기, 관계 근거 문장 쓰기 |
| `dev-docs-analyst` | 흐름 후보 선별과 사람 확정 받기, 판정 결과 분류, ERD 관계 안내 질문과 관계 근거 추적 | 산출물 본문 수정 |
| 사람 | 흐름 확정, ERD 관계 안내 문구 확정, 커밋 | |

산출물 위치는 백엔드 저장소의 `docs/development-docs/` 이고 커밋 대상이다. 프론트는 `--fe=<경로>` 로 읽는다. 프론트 저장소에서 `--be` 없이 부르면 엔진이 `project.md` 의 `## 페어 백엔드` 경로를 백엔드로, 현재 위치를 프론트로 쓴다. 산출물은 페어 백엔드 저장소에 생기고, 프론트 저장소에는 만들지 않는다. 페어 백엔드가 없거나 그 경로가 없으면 미실행(exit 2)이다. 이때는 `/link-backend` 로 등록하거나 `--be` 로 백엔드 저장소를 준다.

```
docs/development-docs/
  index.html            개요 대시보드 (상태 한 문장·산출물 카드·검증 분포·우선 확인할 문제·최근 변경 5·최근 실행 — 스펙 0057)
  erd/                  ERD 안내 화면(index.html)·캔버스(canvas.html)·데이터(erd-data.js)·병합 DDL(schema.sql, 보조)
                        (+ erd-guides.json — 관계 안내·관계 근거·대상 보정·배치 좌표. 사람과 분석자가 적고 커밋한다. erd-guides.proposed.json 은 근거 없는 관계 목록)
  tables/ api/ sequences/ glossary/ errors/   산출물 HTML (+ api/api-names.json·api-names.proposed.json, sequences/*.mmd·flows.json·flows.proposed.json)
                        시퀀스 원본: 기술 <흐름ID>.mmd (길면 <흐름ID>.technical-N.mmd), 비즈니스 <흐름ID>.business.mmd
  batch/                배치 작업 명세서 HTML (+ job-guides.json·job-guides.proposed.json)
  monitoring/           로그 및 모니터링 명세서 HTML (+ monitoring-guides.json 수기 가이드, dashboards/*.json 내보낸 대시보드 — 둘 다 커밋)
  external/             외부시스템 연동 명세서 HTML (+ vendor-guides.json — 벤더 이름·용도. 엔진은 없는 벤더만 추정으로 채운다)
  release/              형상관리 및 배포 명세서 HTML (+ release-guides.json — 브랜치 역할·접두 규칙·버전 규칙·승인·롤백. 사람이 적고 커밋한다)
  config/               환경설정 명세서 HTML (+ config-guides.json — 키 설명·환경 변수 용도·로컬 실행 준비 방법. 사람이 적고 커밋한다)
  architecture/         소프트웨어 구성도 HTML·편집용 원본 <프로젝트>-architecture.drawio (+ architecture-guides.json — 사람·시스템·구성 요소 설명·호출 목적·통신 방식. 사람이 적고 커밋한다. architecture-guides.proposed.json 은 설명 없는 구성 요소·목적이 빈 호출 목록)
  operations/           운영 매뉴얼 — 운영 산출물 4종(배포·환경설정·모니터링·외부연동)을 상황별로 골라 표 아래 iframe 에 띄우는 입구(index.html)와
                        DB 변경 적용(db-changes.html — 플레이북 manage-db-schema.md B·C 절 + docs/ddl 머리 주석 목록). 새 명세서가 아니다 (스펙 0080)
                        (+ links.json — 운영 주소 링크 모음. 첫 build 에만 빈 첫 판을 만들고, 그 뒤로는 사람이 적고 커밋한다. links.html 은 매 build 다시 그린다 — 스펙 0116)
  search.html           전체 검색 결과 페이지 (머리 검색창에서 Enter — 스펙 0116)
  metadata/metadata.json 공통 분석 데이터 — 항목마다 근거(파일·줄)와 확인 상태. 화면 분석도 여기에만 있다(교차 판정 재료)
  history/runs.jsonl    실행·평가 이력 (한 실행 한 행, 실행 ID = 백엔드 커밋, build 는 항목 변경 포함)
  assets/               공통 CSS·JS·번들 Mermaid, 전체 검색 색인 search-index.js (build 가 렌더된 HTML 에서 만든다). 피드형을 켜면 feed.css·feed.js 도 싣는다
  site.json             표시 설정 (feed·name·brand.logo·brand.mark·brand.color·brand.tones·feedPrefix). 사람이 정하고 커밋한다. 판정에 쓰지 않는다
  portal-guides.json    프로젝트 문서 등록 (extraDocs — 좌측 메뉴·개요 카드·운영 매뉴얼 문서 지도). 사람이 적고 커밋한다. 엔진은 만들거나 고치지 않는다 (스펙 0121)
```

## 요청별 절차

명령은 저장소 루트에서 `bash .claude/skills/dev-docs/scripts/dev-docs.sh <동작>` (= `./harness dev-docs <동작>`) 이다. 백엔드 저장소에서는 그대로 부르고, 프론트 저장소에서는 `--be`·`--fe` 없이 불러 엔진이 페어 백엔드를 찾게 한다. 아래 표의 `--fe=<프론트>` 는 백엔드 저장소에서 부를 때만 붙인다.

**범위를 먼저 묻는다.** 요청이 산출물이나 범위를 말하지 않았으면("개발 산출물 만들어줘") 아래 표로 가기 전에 `AskUserQuestion` 으로 묻는다. 사용자가 `--only` 값을 몰라도 고를 수 있게 하려는 것이다. 요청이 이미 범위를 말했으면("API명세서만", "변경분 반영", "auth-service 테이블") 묻지 않고 아래 표대로 실행한다.

첫 질문은 단일 선택 하나다. 묻기 전에 산출물 디렉토리의 `metadata/metadata.json` 이 있는지 본다. 있으면 이미 만든 산출물이 있다는 사실과 마지막 생성 시각(`history/runs.jsonl` 마지막 행의 `at`)을 질문 문구에 밝히고, `변경분만 갱신` 을 첫 선택지로 올려 라벨 끝에 `(Recommended)` 를 붙인다. 없으면 아래 순서 그대로 묻는다.

| 선택지 | 실행 |
|---|---|
| 전체 12종 | 아래 표의 `전체 생성` (운영 매뉴얼 입구도 함께 만든다) |
| 직접 고르기 | 아래 다중 선택 질문으로 넘어간다 |
| 변경분만 갱신 | 아래 표의 `변경분 반영` (`build --changed`) |

**피드형 여부를 처음 한 번 묻는다.** 산출물은 늘 문서형으로 만든다. build 를 돌리기 전에 산출물 디렉토리의 `site.json` 에 `feed` 키가 있는지 본다. 없으면(처음 만드는 산출물이거나 피드형이 생기기 전에 만든 산출물이면) 범위 질문과 같은 `AskUserQuestion` 호출에 단일 선택 질문 하나를 더한다. 질문 문구는 "문서형은 기본으로 만든다. 게시물 카드로 보는 피드형 화면도 함께 만들까?" 이고, 선택지는 `문서형만`·`피드형도 함께` 다. 답에 따라 그 build 에 `--feed=off` 또는 `--feed=on` 을 붙인다. 엔진이 그 값을 `site.json` 에 남기므로 다음 build 부터는 묻지 않는다. 요청이 피드형을 이미 말했으면("피드형으로도 만들어줘", "피드형 빼줘") 묻지 않고 그 값을 붙인다. 피드형을 켜도 처음 열리는 화면은 문서형이고, 사람이 머리의 `피드형` 버튼으로 바꾸면 그 선택이 브라우저에 남는다.

`site.json` 의 나머지 키는 표시 설정이다. `name` 은 머리와 개요 제목의 이름이고(없으면 프로젝트 이름), `brand.logo` 는 머리 이름 자리에 싣는 SVG, `brand.mark` 는 파비콘과 피드형 개요 아바타로 쓰는 SVG 의 산출물 기준 경로다. `brand.color` 는 대표색(`#RRGGBB`)이고, 피드형 배너 그라데이션과 아이콘의 주색이 된다(없으면 중립 회청색). `brand.tones` 는 대표색의 진한·옅은·아주 옅은 톤(`dark`·`light`·`lighter`)이고, 피드형 아이콘을 메뉴 성격별로 다른 톤으로 칠하는 데 쓴다. 없으면 대표색에서 섞어 만든다. `feedPrefix` 는 피드형 커뮤니티 이름 앞에 붙이는 글자이고(예: `m/`), 없으면 붙이지 않는다. 엔진은 이름·로고·색을 짓지 않는다.

**사이트 표시 초안.** 사용자가 `피드형도 함께` 를 골랐고 `site.json` 에 `name`·`brand` 가 없으면, build 전에 `dev-docs-analyst` 에게 사이트 표시 초안을 맡긴다(분석자 역할 20번). 분석자는 프론트 저장소에서 이름·로고·대표색의 근거를 찾아 로고 SVG 를 산출물 디렉토리의 `brand/` 에 옮기고, 후보와 근거(`경로:줄`)를 `site.proposed.json` 에 쓴다. 오케스트레이터는 그 후보를 `AskUserQuestion` 으로 사용자에게 보인다. 질문 문구에 이름·대표색 값과 로고 파일 경로를 밝히고, 선택지는 `이대로 쓴다`·`고쳐서 쓴다`(`Other` 에 고칠 값을 적는다)·`기본값으로 둔다` 다. 사용자가 확정한 값만 `site.json` 에 옮기고 build 를 돈다. `기본값으로 둔다` 면 아무것도 옮기지 않는다. 프론트 저장소가 없거나 근거를 하나도 찾지 못했으면 묻지 않고, 프로젝트 이름과 기본색으로 그린다는 사실만 보고에 남긴다. 이 초안은 처음 피드형을 켤 때 한 번만 거친다. 사용자가 이름·로고·색을 바꾸라고 하면 그때 다시 거친다.

`직접 고르기` 면 12종을 질문 4개(각각 `multiSelect: true`)에 나눠 한 번에 띄운다. 한 질문에 선택지는 4개까지다. 고를 것이 없는 질문은 `Other` 에 "없음" 이라고 적으면 된다고 질문 문구에 밝힌다.

| 질문 | 선택지 (`--only` 값) |
|---|---|
| 1 | ERD (`erd`)·테이블명세서 (`tables`)·API명세서 (`apis`)·시퀀스다이어그램 (`sequences`) |
| 2 | 용어사전 (`glossary`)·비즈니스 에러 코드 정의서 (`errors`) |
| 3 | 배치 작업 명세서 (`batch`)·로그 및 모니터링 명세서 (`monitoring`)·외부시스템 연동 명세서 (`external`) |
| 4 | 형상관리 및 배포 명세서 (`release`)·환경설정 명세서 (`config`)·소프트웨어 구성도 (`architecture`)·운영 매뉴얼 (`operations`) |

고른 산출물의 `--only` 값을 쉼표로 이어 `build --only=<목록>` 한 번으로 실행한다. 시퀀스다이어그램을 골랐으면 아래 `**흐름 확정**` 을 거쳐 `build --only=sequences` 를 한 번 더 돈다. ERD 를 골랐으면 build 전에 아래 `**ERD 관계 안내**` 질문을 거치고, build 뒤에 `**ERD 관계 근거**` 를 잇는다. 마지막으로 고른 산출물에 해당하는 아래 `**가이드 초안**` 을 거친다.

| 요청 | 실행 |
|---|---|
| 전체 생성 | 아래 `**ERD 관계 안내**` → `build --fe=<프론트>` → 아래 `**흐름 확정**` → `build` 한 번 더 → 아래 `**ERD 관계 근거**` → 아래 `**가이드 초안**` |
| 한 산출물만 갱신 ("API명세서만") | `build --only=apis` (`erd`·`tables`·`apis`·`sequences`·`glossary`·`errors`·`batch`·`monitoring`·`external`·`release`·`config`·`architecture`·`operations`) |
| 배치 Job 이름 확정 | `batch/job-guides.proposed.json` 의 Job 을 사람에게 올리고, 사람이 정한 이름·설명만 `batch/job-guides.json` 의 `guides` 에 `{Job 이름: {name, description}}` 으로 옮긴 뒤 `build --only=batch` |
| 로그 및 모니터링 가이드·대시보드 (스펙 0074) | 저장소 밖 구성(수집기·Loki·Tempo·Mimir·Grafana)은 `monitoring/monitoring-guides.json` 에 사람이 적는다. `dev-docs-analyst` 가 초안을 쓰면 사람이 실제 구성과 대조해 `status: 확정`·`reviewedBy` 를 적는다. 대시보드 구성은 Grafana Viewer 권한으로 내보낸 JSON(UI Export 또는 `GET /api/dashboards/uid/<uid>` 응답)을 `monitoring/dashboards/<uid>.json` 에 두고 `build --only=monitoring`. **Grafana 에서 대시보드를 고친 사람은 JSON 을 다시 내보내 커밋한다.** 내보낸 JSON 은 사본이라 엔진이 낡음을 잡지 못한다. 토큰은 저장소에 남기지 않는다 |
| 외부 벤더 이름 확정 (스펙 0075) | `external/vendor-guides.json` 에서 `"status": "추정"` 인 벤더를 사람에게 올리고, 사람이 정한 이름·용도·연락처 메모를 그 항목에 옮긴 뒤 `status` 를 지우거나 `"확정"` 으로 바꾸고 `build --only=external` |
| 형상관리 및 배포 가이드 (스펙 0076) | 브랜치 역할·접두 규칙·버전 규칙(release-please 가 없을 때)·승인 절차·수동 롤백은 사람이 `release/release-guides.json` 에 적는다. 키는 `branches`(`name`·`role`·`env`·`mergeFrom`·`mergeMethod`)·`branchRules`(`pattern`·`prefixes[]`(`prefix`·`use`·`examples`)·`ignore`·`since`)·`versioning`·`approval[]`(`env`·`who`·`how`)·`rollback`(`auto`·`manual[]`)·`meta`(`status`·`reviewedBy`·`updatedAt`)다. `dev-docs-analyst` 가 초안을 쓰면 사람이 실제 운영과 대조해 `meta.status` 를 확정한 뒤 `build --only=release` |
| 환경설정 키 설명 (스펙 0077) | 주석 없는 키의 설명과 yml 이 읽지 않는 매니페스트 변수의 용도는 `config/config-guides.json` 에 적는다. 키는 `keys.{키}`·`envVars.{변수}`·`local.{항목 이름}` 이고, 값은 문자열 또는 `{description, status}` 다. `local` 은 로컬 실행 준비 절의 항목(셸 환경 변수 이름·configtree 경로·Vault 경로 접두)을 준비하는 방법이고, 여러 단계면 `steps` 배열도 받는다. `dev-docs-analyst` 는 키·변수 가운데 이름·코드로 뜻이 짐작되는 것만 `"status": "추정"` 으로 적고, 짐작할 수 없는 것은 비워 둔다. `local` 은 저장소의 주석·README 에 적힌 준비 방법만 옮기고, 없으면 비워 둔다. 페이지는 추정 항목 설명 뒤에 추정 배지만 붙인다. 사람이 고친 뒤 `status` 를 지우고 `build --only=config` |
| 소프트웨어 구성도 가이드 (스펙 0078) | 사람(액터)과 그 사람이 쓰는 웹 앱(`people[].uses`), 시스템 이름·설명(`system`), 구성 요소·컴포넌트(`<앱>:<도메인>`)의 이름·설명·기술(`elements.<키>`), 코드로 잡히지 않는 외부 시스템(`systems`), 호출 목적(`purposes.feign`·`purposes.feignClients`·`purposes.vendors`·`purposes.webhooks`), 선 위 짧은 문구(`labels`, 스펙 0115), 통신 방식(`protocols`)은 사람이 `architecture/architecture-guides.json` 에 적는다. `dev-docs-analyst` 는 아래 `**가이드 초안**` 단계에서 `architecture-guides.proposed.json` 의 설명 없는 구성 요소와 목적이 빈 호출을 저장소 근거로 초안으로 채우고, 근거가 없는 칸은 비워 둔다. 사람은 검토와 확정만 한다. 엔진은 사람·설명·목적을 짓지 않는다. 설명(`system.description`·`people[].description`·`elements.<키>.description`)은 구성도 그림의 상자 안에 그대로 들어가므로 개조식 명사구로 짧게 쓴다(예: `로그인, 토큰, 세션, 감사 로그 수집`). "~를 맡는다. ~를 처리한다." 처럼 완결 문장으로 풀어 쓰지 않는다. 고친 뒤 `build --only=architecture` |
| 프로젝트 문서 등록 (스펙 0121) | dev-docs 가 뽑지 않는 프로젝트 문서를 포털에 올리려면 산출물 루트의 `portal-guides.json` 의 `extraDocs` 에 적고 build 한다. 형식·배치·판정·공통 자산 사용법은 `references/guide-extensions.md` `## 포털 프로젝트 문서` 다 |
| 링크 모음 주소 (스펙 0116) | 사람이 `operations/links.json` 의 `groups[].links[]` 에 `{name, url, note}` 로 적고 `build --only=operations`. build 는 이 파일이 없을 때만 첫 판을 쓰고 있으면 고치지 않는다. `http(s)` 주소만 링크로 걸린다. 비밀번호·토큰·키는 적지 않는다 |
| 테이블별 스키마 변경 이력 (스펙 0061) | `build` 가 함께 한다. 커밋된 `schema.sql` 판본을 비교해 `history/schema/` 에 쌓고 테이블명세서의 테이블마다 '변경 이력' 으로 싣는다. 처음 실행이 과거 이력을 복원하고, 다음부터 새 커밋만 비교한다. 커밋되지 않은 차이는 '미커밋' 으로만 보인다. `check` 는 이력을 쓰지 않는다 |
| 포털을 로컬 서버로 열기 | `serve` → `http://127.0.0.1:6010/` (포트가 쓰이고 있으면 다음 포트, `--open` 은 브라우저로 연다). 127.0.0.1 에만 연다 |
| 요청 예시 | `--fe` 가 있으면 e2e 소스의 `request.*` 호출에서 리터럴 값을 뽑아 쓴다. 변수·계산값은 자리표시이고 예시 아래에 출처(파일:줄)가 붙는다 |
| 테스트 기반 요청·응답 예시 (스펙 0050) | `build` 가 백엔드 MockMvc 테스트를 정적으로 읽어 API 와 잇고 단언을 모은다. 도우미·지원 클래스를 거친 호출도 잇는다. 테스트가 없는 API 는 판정이 아니라 정보다. 실제 응답은 `test-capture` (계획·안전 판정) → 사람이 확인 → `test-capture --run` → `build`. 비밀 저장소·키 관리 접속이 있으면 `--approve-env` 나 `api/test-capture.json` 의 `offline` 설정이 필요하다. 안전을 확인할 수 없으면 실행하지 않는다 |
| API 명칭 확정 | `api/api-names.proposed.json` 의 추정 명칭을 사람이 고쳐 `api/api-names.json` 의 `names` 에 `{API ID: 명칭}` 으로 옮기고 `build --only=apis`. 분석자 초안 `{API ID: {name, status: "추정"}}` 은 사람이 `status` 를 지우거나 문자열로 바꾸면 확정이다 (스펙 0082) |
| 특정 서비스 ("auth-service 테이블·API") | `build --service=auth-service --only=tables,apis` → `<out>/by-service/auth-service/` 에 따로 쓴다. 전체 산출물을 덮지 않는다 |
| 변경분 반영 | `build --changed` — 메타데이터 다이제스트가 바뀐 산출물만 다시 쓰고, 산출물 전체를 다시 판정한다 |
| 검증만 | `check [--json=<파일>]` — 파일을 쓰지 않는다. 개요 한 줄·이력까지 남기려면 `--record` (검증 보고서 페이지는 없다) |
| 이전 실행과 비교 | `status` |

**흐름 확정 (스펙 0047)**: `flows-propose` 가 후보를 만들면 `dev-docs-analyst` 를 불러 후보를 업무 단위로 고르고 표로 사람에게 올린다. 사람이 고른 흐름만 `sequences/flows.json` 에 `"confirmed": true` 로 둔다. 올렸지만 고르지 않은 후보의 id 는 `flows.json` 의 `reviewed` 목록에 더한다. 확정 목록이 없으면 시퀀스 판정은 NOT_VERIFIED 다. 엔진은 사람에게 올린 적 없는 후보에만 `"new": true` 를 단다. 흐름 id·steps 가 `flows.json` 의 흐름에 들었거나 `reviewed` 에 있는 후보는 `false` 다. 그래서 `flows.json` 이 이미 있으면 `new` 후보만 올리고, 하나도 없으면 묻지 않고 다음 단계로 넘어간다. 이미 확정한 흐름을 다시 고르게 하지 않는다.

**시퀀스 품질 (스펙 0049)**: 엔진은 `references/sequence-standard.md` 의 기준과 골든 예시 `references/sequence-golden.mmd` 의 구조로 기술 시퀀스를 그리고, 상태 변경이나 업무 예외가 있는 흐름은 비즈니스 시퀀스를 따로 그린다. 업무 정책 Note 는 `dev-docs-analyst` 가 코드에서 찾아 `flows.json` 의 `notes` 에 근거(`경로:줄`)와 함께 적는다. 엔진은 근거 줄을 확인한 Note 만 그린다. 가독성 점검의 Note 한도는 `flows.json` 의 정책 Note 만 센다. 인증·메뉴 권한·트랜잭션 Note 는 엔진이 붙이며 세지 않는다.

**비즈니스 에러 코드 정의서 (스펙 0052)**: 오류코드 상수(`SimpleErrorCode` 정의)에 있는 코드만 싣는다. 새 번호 체계를 만들지 않고 응답 구조도 바꾸지 않는다. 발생 위치는 `throw new …Exception(상수)` 지점이고, 조건은 그 직전 조건문이나 `orElseThrow` 를 코드 그대로 적는다. 검증 상태는 테스트 실행 캡처(`실행 검증`)와 `$.code` 단언(`테스트 단언`)에서만 오고, 나머지는 `테스트 미검증` 이다. API명세서의 업무 오류 표와 시퀀스의 예외 표는 같은 메타데이터에서 정의서로 링크한다. 테스트 실제 응답이 정의와 다르면 (상태·메시지)별로 묶어 기록한다. 메시지의 `{n}` 같은 자리표시는 아무 값이나 받는다.

**배치 작업 명세서 (스펙 0073)**: 원본은 Spring Batch Job 정의(`new JobBuilder("이름", …)` 가 있는 설정 클래스)와 `deploy/{배치 모듈}/{환경}/*.yaml` 의 CronJob 이다. 환경 디렉터리 이름은 가정하지 않는다(`live`·`prod` 모두). Job 마다 스텝·유형(Tasklet·Chunk)·처리 클래스, `getJobParameters()`·`#{jobParameters['…']}` 로 읽는 파라미터, 주입 의존성(internal-client·external-client·Mapper)을 싣는다. internal-client 는 부르는 메서드마다 대상 API 를 API명세서 항목으로 링크하고, 항목이 없으면 `API명세서에 없다` 로 적는다. 스케줄은 환경별로 나란히 두고, 크론 식은 정해진 규칙에 있는 것만 문장(`매일 00:10`)으로 바꾼다. 실행기(`CommandLineRunner` 구현체)에서 읽은 종료 코드는 조건 원문과 함께 싣는다. Job 의 한국어 이름·설명은 코드에 없으므로 사람이 적는 `batch/job-guides.json` 에서만 받고, 없으면 `이름 미확정` 이다. 항목에 `"status": "추정"` 이 있으면 이름 뒤에 추정 배지를 달고 판정은 WARN 이다 (스펙 0082). 출력은 다른 산출물과 같은 HTML 한 장이다.

**에러 코드 정의서 고도화 (스펙 0054)**: 발생 조건은 던지는 지점에서 바깥 블록(`if`·`else`·`switch/case`·`catch`·`orElseThrow`·삼항)으로 올라가며 모으고, 코드 원문과 규칙으로 옮긴 한국어를 함께 싣는다. 오류코드를 고르기만 하는 메서드는 간접 지점이고 부르는 곳의 조건이 붙는다. 테스트 검증은 실행 캡처·정적 단언·HTTP 상태만 확인으로 나누며, 상태만 확인한 테스트는 코드 검증이 아니다. 메시지 단언이 없으면 HTTP 상태까지 맞아야 그 상수로 본다. 호출 흐름에 없고 테스트로만 확인한 오류는 API명세서 오류 목록에 싣고, 판정은 정보다. 오류명(메시지에서 만든 이름)·재시도·점검 제안은 `추정` 으로 표시한다. 인증·권한 오류의 보안 검토는 의심만 올리고, 확정은 `dev-docs-analyst` 가 코드를 대조해 사람에게 올린다. 던지는 지점 주석에 수용 근거(`ADR n`·`CONVENTION-EXCEPTION`·`수용`)가 있으면 사람이 이미 정한 것이라 `수용 (코드에 근거)` 로 두고 검토 대상에서 뺀다.

**에러 코드 쉬운 설명 (스펙 0055)**: 정의서 기본 화면은 비개발자용이다(오류명·설명·발생 상황·대응·관련 API·테스트 요약). 기술 정보는 오류마다 접힌 `개발자 상세` 다. 쉬운 문장은 `errors/error-guides.json` 에서 받고, 엔진은 근거 줄과 `codeDigest` 를 검사한다. build 가 쓰는 `errors/error-guides.proposed.json` 을 `dev-docs-analyst` 가 코드를 읽고 채워 `검토 전 제안` 으로 옮기며, 사람이 `status: 확정`·`reviewedBy` 를 적는다. 가이드가 없는 오류는 `상세 발생 조건 확인 필요` 로 보인다.

**로그 및 모니터링 명세서 (스펙 0074)**: 로그 형식·MDC 키·로그 종류별 한 줄 모양은 `libs/` 공통 lib jar 의 상수에서 읽고, 저장소 yml 의 `logging.pattern.level` 이 있으면 그 값이 이긴다. 레벨 정책은 `conventions/logging.md` 의 `레벨` 표를 옮기고, 환경별 로그·추적 설정은 yml 에서 프로파일별로 싣는다. MDC 키의 뜻·수집 경로·대시보드 설명·장애 대응 단계는 `monitoring/monitoring-guides.json` 에서만 받고, 없으면 `미기재` 다. 수집 경로와 장애 대응 순서는 Mermaid 흐름도로 그린다. 장애 대응 자동 항목은 HTTP 502·503 업무 코드(에러 코드 정의서 링크)와 `*_LOG_MARKER` 상수다. 대시보드 링크는 `grafana.baseUrl` 에 `/d/<uid>` 를 붙여 만든다. 공인 주소를 저장소에 두지 않는 프로젝트는 `baseUrl` 을 비우고 `grafana.accessDoc`(`{title, url}`, `url` 필수)으로 주소가 적힌 사내 문서를 가리킨다. 그러면 주소 칸과 대시보드마다 그 문서를 안내하고 `Grafana 주소 없음` 을 판정하지 않는다. 둘 다 있으면 `baseUrl` 이 이긴다. 엔진은 Grafana 에 접속하지 않는다.

**프론트 오류 수집 (스펙 0120)**: `--fe` 를 주면 앱마다 Sentry 설정을 코드에서 읽어 8절 `프론트 오류 수집` 에 싣고, 5절 흐름도에 `errors`(오류 이벤트) 연결과 자동 노드를 붙인다. 읽는 지점, 자동 노드 `id` 와 덮어쓰기, 기존 수기 노드 이관은 `references/guide-extensions.md` `## 프론트 오류 수집` 이다. 가이드 JSON 의 새 확장은 같은 문서 `## 공통 규칙`(ADR h0109)을 따른다.

**용어사전 가독성 (스펙 0056)**: 목록은 표준 용어·영문명·짧은 설명·분류이고, 원문 정의(Markdown 렌더)·규칙·코드 근거는 펼친 상세다. 분류는 원본 절로 정한다(비즈니스·개발 공통·명명 규칙·미분류). 불일치는 갈래별로 판정하고 뜻이 다른 이름만 용어 충돌이다. 쉬운 설명은 코드 표기 없는 원문 첫 문장, 원문 값 구성, `glossary/term-guides.json` 가이드 순이다. build 가 쓰는 `glossary/term-guides.proposed.json` 을 `dev-docs-analyst` 가 채우고 사람이 확정한다. 스키마 주석은 용어 행이 가리키는 테이블의 컬럼과만 비교한다. 사람이 인정한 충돌·검토 항목은 `glossary/term-decisions.json` 에 적고(분석자 역할 19번), 이름 묶음이 바뀌면 인정이 풀려 낡은 인정 판단으로 WARN 이 된다.

**용어사전 (스펙 0053)**: 원본은 `claude_docs/glossary.md` 이고 엔진은 그 파일을 고치지 않는다. 사용 금지 용어는 비고의 "… 는 위반" 문장 안 식별자만 읽고, 사용처(테이블·컬럼·API 필드)는 물리명과 정확히 같은 이름만 잇는다. 충돌(같은 물리명의 다른 논리명, 같은 논리명의 다른 물리명, schema COMMENT 와 다른 표준 용어)과 코드에만 있는 낱말은 후보로만 낸다. 고칠지는 `dev-docs-analyst` 가 표로 올리고 사람이 정하며, 원본 등록은 `naming-check` 절차를 따른다.

**외부시스템 연동 명세서 (스펙 0075)**: 벤더 표지는 `@ConfigurationProperties(prefix = P)` 와, 어딘가에서 그 prefix 의 `P.mode` 를 참조하는 `@ConditionalOnProperty` 다. 모듈 위치는 보지 않는다. 벤더마다 스텁·실연동 전환 지점과 포트, 연산(HTTP 메서드·경로, 경로가 없으면 SDK), 인증 방식(방식과 헤더 이름만), 앱×환경 실효 모드(배포 매니페스트 환경 변수 → 같은 이름 프로파일 문서 → yml 기본값 순), 설정 키, 벤더 연산을 지나는 우리 API, 게이트웨이 공개 경로의 웹훅을 싣는다. 호출 API·웹훅은 API명세서 항목으로 링크하고, 판정기가 그 앵커가 실제로 있는지 대조한다. 키 이름에 key·secret·token·password·username·credential·cert 가 들어간 설정은 값을 숨기고 `${…}` 자리 이름만 보인다. 한국어 이름·용도는 `external/vendor-guides.json` 에서 받고, 없는 벤더는 `build` 가 `project.md` §6 벤더 표 또는 벤더 키에서 추정해 `"status": "추정"` 으로 채운다. 사람이 적은 항목은 건드리지 않는다. HTML 만 낸다.

**형상관리 및 배포 명세서 (스펙 0076)**: 원본은 `.github/workflows/*.yml`, `deploy/` 의 k8s 매니페스트(`{환경}-{종류}.yaml`·`{환경}/*.yaml`), git 태그와 머지 커밋, `release-please-config.json`(있을 때)이다. 브랜치 → 환경 매핑은 `case "${{ github.ref_name }}"` 가지의 `$GITHUB_OUTPUT` 값에서 읽고, 없으면 `확인 불가` 로 두고 가이드 값만 싣는다. 배포 계정은 이름이 `DEPLOYERS`·`APPROVERS` 로 끝나는 워크플로 `env`, 자동 롤백은 `rollout undo`·`helm rollback` step 이다. 이 밖의 관례는 읽지 않는다. 브랜치 접두는 가이드 규칙이 원본이고, 머지 커밋 제목 `Merge pull request #N from <조직>/<브랜치>` 의 접두는 규칙 밖 접두를 찾는 데만 쓴다. PR·배포마다 바뀌는 값은 본문에 싣지 않는다. 접두별 머지 건수·일자는 없고, 예시 브랜치는 가이드 `examples` 또는 가장 먼저 머지된 브랜치이며, 태그 표는 문서를 만든 날을 기준일로 밝히고 GitHub Releases 로 링크한다. secret 값은 `(secret)` 으로 가린다. 환경 변수 값·CronJob 주기는 싣지 않고 개수와 링크만 싣는다. `deploy/README.md` 의 `사람 작업` 절은 제목과 GitHub 링크만 싣는다. HTML 만 낸다.

**환경설정 명세서 (스펙 0077)**: 원본은 앱과 공통 모듈의 `application*.yml`, `deploy/{앱}/{환경}-*.yaml`·`deploy/{앱}/{환경}/*.yaml` 워크로드의 `env`, yml 의 `vault://` import 다. 층은 파일 안 문서 순서대로 읽고, 문서의 `spring.config.import` 파일은 그 문서 바로 뒤에, 그 다음 `application-{프로파일}.yml`, 마지막 매니페스트 환경 변수를 둔다. 뒤 층이 이긴다. `${…}` 자리는 매니페스트 변수 → 다른 속성 키 → 그 프로파일의 Vault 이름 → 기본값 → `해석 불가` 순으로 푼다. 시스템 속성과 매니페스트 없는 환경의 대문자 이름(`셸 환경 변수`)은 판정하지 않는다. 키 설명은 키 바로 위·줄 끝 주석, 없으면 키 여덟 개 이하 상위 묶음의 주석(`상위`), 기본값 없는 비밀 자리가 빈 줄 없이 이어지는 자격증명 묶음의 첫 키 주석(`묶음`)이고, 가이드가 이긴다. 서비스 × 환경 표와 키 단위 판정은 `{CONFIG_PREFIX}` 아래 키만 다룬다(없으면 전부 싣고 경고). KV 이름 표는 없다. local 에서 개발자가 손으로 준비할 것(기본값 없는 셸 변수·`configtree:` 디렉토리·local 의 Vault 경로)은 로컬 실행 준비 절에 싣고, 준비 방법은 가이드 `local` 에서만 받는다. 이 절은 개발자가 가장 먼저 찾는 내용이라 1절이다. 준비가 여러 단계면 `local.{항목}.steps`(문자열 배열)로 받아 번호 목록으로 싣고, 백틱 부분은 명령으로 싣는다. `description`·`steps` 가운데 하나만 있어도 준비 방법이 있다. 서비스 × 환경의 앱별 표는 접힌 채 시작한다. 라이브러리 기본값·비밀값은 싣지 않고, Vault 에 접속하지 않는다. HTML 만 낸다.

**소프트웨어 구성도 (스펙 0078·0081)**: C4 의 시스템 컨텍스트·컨테이너·컴포넌트 세 단계를 엔진이 배치(좌표·경유점)를 계산한 셀 모델로 그린다. 같은 셀 모델에서 편집용 원본 `architecture/<프로젝트>-architecture.drawio`(0 개요·1 컨텍스트·2 컨테이너·3~ 앱별 컴포넌트)와 페이지의 인라인 SVG 가 함께 나오고, Mermaid 와 draw.io 뷰어는 쓰지 않는다. 원본은 구성도 페이지 맨 위 한 곳에서 내려받는다. 산출물을 `file://` 로 열어도 내려받을 수 있도록 페이지에 원본을 함께 싣는다(스펙 0115). SVG 파일은 따로 쓰지 않고 그림 틀의 `SVG 저장` 버튼이 내려준다. 개요(0)는 구성도 페이지가 아니라 산출물 개요의 `시스템 개요` 절에 있다.
계층마다 상자 색과 영역 상자, 통신마다 선 색을 다르게 그리고, 그림 아래에는 그 쪽에 쓰인 계층·통신만 색 정의 표로 싣는다(스펙 0115). 서비스끼리의 Feign 호출은 컨테이너 그림에 파란 선으로 그리고, 선 위에 무엇 때문에 부르는지를 짧은 문구로 가로로 적는다. 문구는 가이드 `labels`(`feign`·`feignClients`·`vendors`·`webhooks`·`componentVendors`)에서만 받는다. 값이 문자열이면 확정이고 `{text, status: "추정"}` 이면 분석자 초안이다. 엔진은 문구를 짓지 않으므로, 문구가 없는 선은 라벨 없이 그리고 페이지 상단과 판정(WARN)에 개수를 알린다. 컴포넌트 쪽 외부 연동 문구는 `componentVendors` 가 없으면 앱 단위 `vendors` 를 물려받는다.
같은 입력이면 `.drawio` 와 SVG 가 바이트 단위로 같다. 원본은 다른 산출물의 메타데이터와 `settings.gradle` 의 앱 모듈, 앱 소스의 internal-client 사용, 게이트웨이 라우트의 `uri` 다. 라우트 대상은 `uri` 의 `<X>_SERVICE_URI` → `lb://` 이름 → 기본 주소 포트 → 라우트 id 접두 순서로 찾는다. "서비스 간 호출" 절은 호출 행렬 표만 싣는다. 컴포넌트는 컨트롤러 경로의 도메인 패키지(`(api|internal)/v<n>/<도메인>/`)이고, 배치 앱은 Job 이다. 화면 이름은 모듈 이름이고, 가이드 `elements.<키>.name` 이 있을 때만 바뀐다. 관측성 인프라·Vault·CI/CD 는 그리지 않는다. 컴포넌트의 외부 시스템은 외부 연동 메타데이터의 호출자(포트 메서드·클라이언트 연산·Job)에서 읽고, 호출 체인이 공통 포트에서 멈추면 같은 앱 구현을 따라가 Feign 을 찾는다. 들어오는 호출은 METHOD + 경로로 짝짓는다. 변경 이력은 구성 요소·관계의 존재만 비교한다.

**운영 매뉴얼 (스펙 0080)**: 13번째 명세서가 아니라 운영 산출물의 입구다. 좌측 메뉴의 "운영 매뉴얼 ▸" 그룹 아래에 형상관리 및 배포·환경설정·로그 및 모니터링·외부시스템 연동 명세서가 들어가고(배치는 최상위), `operations/index.html` 의 문서 지도 표에서 문서나 절을 누르면 표 아래 iframe 에 그 페이지가 열린다. 명세서 본문은 복제하지 않는다. 지도에는 present 인 산출물의 줄만 싣고, 절 앵커는 각 렌더러의 절 id 다. 새로 만드는 한 장은 `operations/db-changes.html` 이다: 규칙은 DB 변경 플레이북의 `### B.`·`### C.` 절을 그대로 옮기고, 목록은 `docs/ddl/*.sql` 을 적용·확인(`-check`)·되돌림(`-undo`) 묶음으로 엮어 머리 12줄 주석에서 대상 DB(`<x>-service DB`)·내용·`적용 순서:` 를 읽는다. 환경별 적용 여부는 DB 를 읽지 않으므로 싣지 않는다. Flyway(`db/migration`) 저장소는 이번 범위가 아니다. 판정은 DDL 목록이 `docs/ddl` 보다 낡았거나 지도 링크가 대상 문서·절 id 에 닿지 않으면 FAIL, 플레이북이 없으면 NOT_VERIFIED 다. 모든 페이지는 head 에서 `assets/ops-embed.js` 를 부르고, 이 스크립트는 iframe 안에서만 헤더·메뉴를 숨기고 높이·절 위치를 postMessage 로 알린다(file:// 로 열어도 동작한다).

**링크 모음·전체 검색 (스펙 0116)**: 운영 매뉴얼 문서 지도의 "운영 도구·문서를 찾는다" 줄은 `operations/links.html` 로 간다. 이 페이지는 사람이 주소를 적는 `operations/links.json` 에서 그리고, 엔진과 분석자는 주소를 채우지 않는다. 파일이 깨진 JSON 이면 페이지에 경고만 내고 build 는 멈추지 않는다. 모든 dev-docs 페이지의 머리 가운데에는 전체 검색창이 있고, Enter 를 누르면 `search.html` 에 메뉴별 결과가 열린다. 색인 `assets/search-index.js` 는 build 끝에서 디스크의 페이지를 모두 읽어 다시 만들므로 `--only` 부분 build 에도 다른 산출물이 빠지지 않는다. 색인은 접이식 항목(`[data-row][id]`)의 `summary` 마크업(`.name`·`.sub`·`.desc`·`.badge`)에 기대므로, 렌더러의 이 클래스를 바꾸면 `test_dev_docs_search.py` 를 함께 본다. 버전·생성 정보는 좌측 메뉴 맨 아래에 있다.


**ERD (스펙 0079)**: ERD 는 오프라인 HTML 캔버스다. 내비의 ERD 는 안내 화면(`erd/index.html`)으로 가고, 안내 화면의 버튼이 캔버스(`erd/canvas.html`)를 연다. ERDCloud 연동은 없다. 화면은 DB 제약 여부를 가르지 않고 모든 관계를 `FK` 배지와 같은 실선으로 그린다. 관계의 대상은 물리 FK → `erd/erd-guides.json` 의 `overrides` → 이름 규칙(PK 가 `{테이블}_id` 인 테이블이 그 이름의 주인, 저장소 밖 주인은 `owners`) → `/* [CROSS] 서비스 */` 표시 순서로 찾는다. FK 제약 없는 관계는 mapper XML 의 JOIN 쌍이나 가이드 `relations` 의 근거 문장이 있어야 확인됨이고, 없으면 `추정(미검증)` 이다. 가이드의 키는 `relationNotice`(안내 화면 위쪽 문장)·`status`·`relations`(`{테이블.컬럼: 근거 문장}`)·`overrides`(`{테이블.컬럼: 대상 테이블}`, `null` 이면 연결하지 않는다, 저장소 밖 대상은 `{table, service, column}`)·`owners`(`{PK 컬럼: {service, table}}`)·`layout`(`{테이블: {x, y}}`, 캔버스의 "배치 내보내기" 값)이다. 판정은 `[CROSS]` 표시와 코드로 확인한 대상 서비스가 다르면 FAIL 이고, 코드 근거 없는 FK 제약 없는 관계, `relationNotice` 없음, 지금 테이블·컬럼에 없는 가이드 키는 WARN 이다.

**ERD 관계 안내**: ERD 를 만들기 전에 `erd/erd-guides.json` 에 `relationNotice` 가 없으면 `dev-docs-analyst` 가 사용자에게 "실제 DB 에 FK 제약이 걸려 있지 않지만 관계가 있는 경우가 있는가" 를 묻는다. 물을 때 `erd/erd-guides.proposed.json` 의 `counts`(FK 제약 있는 관계 `fk`, 없는 관계 `nonFk`) 를 함께 보여 준다. 후보 파일이 없으면 `build --only=erd` 를 먼저 한 번 돈다. 사용자의 답을 문장으로 다듬어 `relationNotice` 에 적고 `status: 확정` 을 단다. 엔진은 그 문장을 안내 화면에 그대로 싣는다.

**ERD 관계 근거**: build 뒤 `erd/erd-guides.proposed.json` 의 `unverified` 가 남아 있으면 `dev-docs-analyst` 가 관계마다 값의 출처를 코드에서 따라가 근거 한 줄을 `relations` 에 적는다. 대상이 틀렸으면 `overrides` 로 바로잡고, 테이블을 가리키지 않는 컬럼(외부 시스템 ID·다형 ID)은 `overrides` 에 `null` 로 둔다. 고친 뒤 `build --only=erd,tables` 를 돈다.

**가이드 초안**: 가이드는 엔진이 짓지 않는 수기 입력 파일(`*-guides.json`·`flows.json` 의 `notes`)이다. 엔진이 비워 둔 칸을 사람이 처음부터 채우게 두지 않는다. build 뒤 `dev-docs-analyst` 가 저장소에서 근거를 찾아 초안을 채우고, 사람은 검토와 확정만 한다. 근거가 저장소에 없는 칸만 비워 두어 판정이 남게 한다. 산출물마다 찾을 곳은 아래 표다.

| 가이드 | 채우는 칸 | 저장소에서 찾을 곳 |
|---|---|---|
| `monitoring/monitoring-guides.json` | MDC 키 뜻·수집 경로·Grafana 주소(저장소에 두지 않으면 주소가 적힌 사내 문서를 `grafana.accessDoc` 으로)·장애 대응 | MDC 를 넣는 코드·lib 상수·`conventions/logging.md`·저장소에 있는 수집기 설정과 운영 문서 |
| `release/release-guides.json` | 브랜치 역할·접두 규칙·버전 규칙·승인·롤백 | 워크플로·`AGENTS.md`·`conventions/`·ADR·`deploy/README.md`·머지 커밋 제목의 브랜치 접두 |
| `config/config-guides.json` | 설명 없는 키·용도 없는 매니페스트 변수·로컬 준비 | 키를 읽는 코드(`@Value`·`@ConfigurationProperties`)·매니페스트·yml 주석·README |
| `architecture/architecture-guides.json` | 사람(액터)·시스템 설명·구성 요소 설명·호출 목적(`purposes` 의 `feign`·`feignClients`·`vendors`·`webhooks`)·선 위 짧은 문구(`labels`, 스펙 0115)·통신 방식(`protocols`) | `project.md` 인벤토리·스펙의 사용자 구분·게이트웨이 라우트·프론트 앱 이름·컨트롤러 도메인. 호출 목적과 통신 방식은 internal-client 메서드와 그것을 부르는 서비스 코드·external-client 포트·웹훅 컨트롤러. 두 키는 스펙 0081 이 더한다. 선 위 문구는 같은 항목의 목적 문장과 같은 호출 코드 |
| `api/api-names.json` | 원어 낱말이 남은 추정 명칭 | 용어사전·스펙 문장·컨트롤러 도메인 (분석자 역할 4번) |
| `batch/job-guides.json` | Job 한국어 이름·설명 | Job 설정 클래스·Tasklet·매니페스트 머리 주석·스펙·ADR |
| `external/vendor-guides.json` | 벤더 이름·용도 (`추정` 항목) | `project.md` §6 벤더 표·클라이언트 코드·스펙 |
| `errors/error-guides.json` | 오류 쉬운 설명 | 오류를 던지는 지점의 조건 (분석자 역할 9번) |
| `glossary/term-guides.json` | 엔진이 쉬운 설명을 만들지 못한 비즈니스 분류 용어 가운데 원문 정의가 업무 뜻을 설명하는 것 | `claude_docs/glossary.md` 원문 (분석자 역할 10번). 정의가 규칙 선언·코드 이름 나열이거나 비어 있는 용어는 원문 발췌로 두고 채우지 않는다 |
| `sequences/flows.json` `notes` | 확정 흐름의 업무 정책 Note | 흐름이 지나는 서비스 코드 (분석자 역할 6번) |

- 초안 표시는 파일마다 정해진 방식을 따른다. 파일 전체 상태가 있는 가이드(`monitoring`·`release`·`architecture`)는 `status`(`release` 는 `meta.status`)를 `"검토 전 제안"` 으로 둔다. 항목 상태가 있는 가이드(`config`·`external`·`batch`)는 항목마다 `"status": "추정"` 을 단다. `api-names.json` 은 값을 문자열 대신 `{"name": …, "status": "추정"}` 으로 적는다. 문자열 값은 엔진이 사람이 확정한 명칭으로 읽기 때문이다. `errors`·`glossary` 는 `"검토 전 제안"` 이다.
- 항목마다 근거(`경로:줄` 또는 문서 경로와 절)를 남긴다. 근거 칸이 없는 파일은 보고에 근거 목록을 싣는다.
- 사람이 이미 적은 항목(`status` 가 없거나 `확정`, `api-names.json` 의 문자열 값)은 고치지 않는다. `확정`·`reviewedBy` 는 사람만 적는다.
- 가이드 파일이 서로 다르면 분석자 여럿이 나눠 맡아 함께 써도 된다. 각자 맡은 가이드 파일만 쓰고, build 는 모두 끝난 뒤 오케스트레이터가 한 번 돈다.
- 보고에는 가이드마다 채운 칸 수, 근거를 찾지 못해 비운 칸과 그 이유를 싣는다.

## 판정 (스펙 0048)

`check` 는 판정기 노드 `dev-docs-check` 다 (`graph.yaml`). 종료 코드는 0 통과 / 1 FAIL 있음 / 2 미실행이다.

| 판정 | 기준 |
|---|---|
| FAIL | 문서가 코드보다 낡았다, ERD 관계의 `[CROSS]` 표시와 코드로 확인한 대상 서비스가 다르다, 같은 포트에 `matchIfMissing` 기본 구현이 둘 이상이다(기동 실패), 외부 연동 명세서의 호출 API 링크가 API명세서에 없다, 매니페스트가 없는 Job 을 가리키거나 Job 을 지정하지 않는다(실행하면 종료 코드 2), 확인 상태 MISMATCH, 교차 참조가 끊겼다, Mermaid 구문 오류·렌더 실패, 확정 흐름의 단계가 구현에 없다 |
| WARN | 확인 상태 UNKNOWN·INFERRED, ERD 의 추정 관계 등, 외부 벤더 포트의 스텁만·실연동만·`mode` 값을 읽지 못한 서비스·벤더에 연결되지 않은 웹훅 모양 공개 경로·정확 일치나 메서드 제한이 아닌 웹훅 라우트·지나는 API 가 없는 포트 메서드·이름 추정·벤더가 없는 가이드 키, 로그 및 모니터링의 레벨 칸 패턴 미확인·수집기 파싱 칸 수 불일치·뜻 없는 MDC 키·없는 키의 뜻·Grafana 주소 없음·대시보드 Dependency 코드와 HTTP 502·503 업무 코드 불일치·장애 대응 단계의 패널 참조 깨짐, 형상관리 및 배포의 매니페스트가 없는 서비스·환경·앱 목록과 다른 워크플로 서비스 목록·`server.port` 와 다른 컨테이너 포트·워크플로 기준과 다른 이미지 저장소·릴리스 태그가 없는 서비스·규칙 밖 브랜치 접두·비어 있는 가이드 항목, 환경설정의 배포 환경에서 해석되지 않는 `${…}` 자리·읽는 키가 없는 Vault import·읽는 키도 용도도 없는 매니페스트 변수·local 밖 프로파일의 평문 비밀 이름 키·`{CONFIG_PREFIX}` 아래 설명 없는 키·없는 대상을 가리키는 가이드 항목·준비 방법 없는 로컬 항목·`{CONFIG_PREFIX}` 미등록, 소프트웨어 구성도의 대상 앱을 정하지 못한 게이트웨이 라우트·주소 키 없이 다른 서비스를 부르는 앱·호출 없는 다른 서비스 주소 키·사람(액터) 미기재·수집 결과에 없는 가이드 키, 배치 Job 의 매니페스트 없음·일부 환경에만 있음·환경마다 다른 스케줄·`timeZone` 없음·이름 없음, 같은 코드 값을 여러 상수가 씀·정의만 있는 코드·정의와 다른 테스트 실제 응답·용어 충돌·정의 없는 용어, SQL 이 가리키지만 schema.sql 에 없는 테이블, 시퀀스 가독성 점검 미달, 렌더한 SVG 의 참여자 겹침·글자 잘림, 근거를 확인하지 못한 정책 Note |
| NOT_VERIFIED | 대조할 재료가 없다 (프론트·Playwright·흐름 정의 없음). 통과로 세지 않는다 |

계약 필드 실측은 `contract-check` 가 한다. `dev-docs check` 는 경로·메서드·존재만 본다.

## 개발 파이프라인 연동

팀 오케스트레이터(`backend-dev-team`·`front-dev-team`·`fullstack-dev-team`)는 마지막 보고 단계에서 산출물 디렉토리가 있으면 `check` 를 돌려 결과를 보고에 붙인다. FAIL 이면 `build --changed` 를 제안한다. 산출물을 자동으로 다시 만들지 않는다. 생성 여부와 커밋은 사람이 정한다.

## 충돌 방지

- 산출물 파일을 쓰는 주체는 엔진 하나다. 에이전트는 `sequences/flows.json`·`*-guides.json`·`api-names.json` 과 보고만 쓴다.
- 판정·생성은 한 프로세스가 순서대로 한다(분석 → 쓰기 → 판정). 산출물 종류별 병렬 쓰기는 없다. 전체가 수 초라서, 병렬로 얻는 시간보다 같은 파일(개요·메타데이터)을 두 프로세스가 쓰는 위험이 크기 때문이다.

## 주의

- 산출물 HTML 을 손으로 고치지 않는다. 다음 `build` 가 덮는다. 설명이 필요하면 schema.sql COMMENT·스펙·`flows.json` 의 `description` 을 고친다.
- 커밋은 사람이다 (ADR 0004). `history/runs.jsonl` 은 커밋되는 이력이다.
- 모든 출력에 비밀값을 남기지 않는다. 엔진은 기본값·예시 칸의 민감값 모양을 지운다.

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

개발 산출물(ERD 캔버스·테이블명세서·API명세서·시퀀스다이어그램·용어사전·비즈니스 에러 코드 정의서·배치 작업 명세서·로그 및 모니터링 명세서·외부시스템 연동 명세서·형상관리 및 배포 명세서·환경설정 명세서·소프트웨어 구성도)을 코드에서 생성·갱신하고 실제 구현과의 정합성을 판정하는 오케스트레이터. 생성은 harness dev-docs 엔진이 결정적으로 하고, 업무 흐름 확정·판정 분류·ERD 관계 근거 같은 판단만 dev-docs-analyst 가 맡는다. '개발 산출물 전체 생성해줘', '테이블명세서 만들어줘', 'API명세서만 갱신', 'API 명칭 확정', '시퀀스다이어그램', '배치 작업 명세서', '로그 및 모니터링 명세서', '외부시스템 연동 명세서', '형상관리 및 배포 명세서', '환경설정 명세서', '소프트웨어 구성도', 'ERD 갱신', 'ERD 관계 근거 확인', '{서비스} 테이블명세서와 API명세서', '마지막 생성 이후 변경분 반영', '산출물과 구현 비교해서 불일치 보고' 요청 시 사용할 것. 재실행·부분 갱신·검증만 다시 요청에도 사용. 기능 구현 자체는 backend-dev-team·front-dev-team·fullstack-dev-team 이다.
