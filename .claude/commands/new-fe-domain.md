---
description: 프론트 앱에 도메인 한 벌(services + 쿼리 훅) 추가 — query-key·contracts 교차 등록 포함
argument-hint: <앱|.> <도메인> --fields="name:string!,price:number" --ops=list,detail,create [--readonly=f1,f2] [--paginated] [--dry-run]
disable-model-invocation: true
---

`new-frontend-domain` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 인자 해석**

| 위치 | 값 | 없으면 |
|---|---|---|
| 1번째 | 앱 (`apps/` 하위) | **묻는다.** 모노레포는 앱이 여럿이다 |
| 2번째 | 도메인 (소문자, 단수형) | **묻는다** |
| `--ops=` | 서버에 실제로 있는 연산만 | **묻는다** |
| `--readonly=` | 서버가 채우는 필드 | 없으면 전부 요청에 들어간다 |
| `--paginated` | 서버 목록이 `{list, pagination}` 봉투 + `page/perPage` 일 때 | 없으면 **평평한 배열** — 백엔드 생성기 짝. **서버 실제 응답으로 판정, 추측 금지** |
| `--fields=` | `이름:타입[!]` (`string`/`number`/`boolean`) | **묻는다** |
| `--path=` | API 경로 | 기본 `/v1/{도메인}s` |
| `--dry-run` | 계획만 출력 | - |

대상 프로젝트는 현재 작업 디렉토리다.

**2. 필드는 추측하지 않는다**

필드명은 **서버 응답의 JSON 키**다. 제공 측 응답 DTO를 근거로 받는다. `project.md` 에 `페어 백엔드` 절이 있으면 (`/link-backend` 등록) 그 경로에서 DTO·실호출로 확인한다. 알 수 없으면 그 사실을 알리고 확인 후 진행한다. 추측한 이름은 컴파일에 안 걸리고 런타임에 `undefined` 로만 드러나기 때문이다.

시각 필드는 `*Dtm`(일시) / `*Dt`(일자)이고 타입은 `string` 이다. 어긋나면 스크립트가 거부한다.

**3. `--dry-run` 먼저 보여준다**

**4. 실행**

```bash
bash .claude/skills/new-frontend-domain/scripts/add-fe-domain.sh . <앱> <도메인> --fields="…"
```

**5. 검증** — `yarn build`. 실행 못 했으면 **"미실행"으로 명시한다.**

**6. 보고** — 스킬 SKILL.md 의 "보고에 반드시 넣을 것" 3가지를 포함한다. 특히 `contracts.md` 의 '제공자' 열이 `미확인` 이라는 사실.
