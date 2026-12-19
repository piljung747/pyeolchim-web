# dev-docs 가이드 JSON 확장과 그 사용법

`SKILL.md` 가 가리키는 세부 문서다. 가이드 JSON(`*-guides.json`)은 코드에 없는 값을 사람이 적고 커밋하는 파일이고, 엔진은 덮어쓰지 않는다.

## 공통 규칙

ADR h0109 가 정한 규칙이다. 새 확장과 이 문서의 두 확장은 이 규칙을 따른다.

1. 확장은 키 하나에 객체 배열로 받는다. 배열 순서가 표시 순서다.
2. 항목마다 `id` 가 필수이고 파일 안에서 유일하다. `id` 없이 쓰이던 배열(`collection.edges`)은 `from`·`to` 쌍을 식별자로 본다.
3. 엔진 자동 항목과 식별자가 같으면 가이드가 칸 단위로 이긴다. 가이드가 적지 않은 칸은 자동 값이 남고, 자동에 없는 식별자는 수기 항목으로 더한다.
4. 모양이 틀린 항목(필수 칸 없음·식별자 중복·객체 아님·값 범위 밖)은 산출물에 싣지 않고, 판정기가 WARN 으로 알린다.
5. 가이드 항목이 산출물 안의 파일·절 id 를 가리키면 판정기가 실존을 대조한다.
6. 읽기와 모양 검사는 엔진의 공통 로더(`core/devdocs/guides.py`)가 맡는다.

## 프론트 오류 수집

스펙 0120 이다. `--fe` 를 주면 로그 및 모니터링 명세서가 앱마다 다음을 읽는다.

- `package.json` 의 `@sentry/*` 의존과 버전을 읽는다. 없으면 그 앱은 `미도입` 행이다.
- `next.config.*` 의 `withSentryConfig` 두 번째 인자에서 `tunnelRoute` 와 `sourcemaps.disable` 을 읽는다.
- `instrumentation-client.ts`·`instrumentation.ts`(옛 배치는 `sentry.{client,server,edge}.config.*`)에서 런타임을 정한다.
- `Sentry.init` 옵션에서 활성 환경(`enabled`)·추적 샘플링(`tracesSampleRate`·`tracesSampler`)·`sendDefaultPii`·`beforeSend` 유무를 읽는다.

식별자는 그 파일의 상수, 또는 그 파일이 같은 앱 안에서 import 한 모듈의 export 까지 한 단계만 따라간다. 함수는 `return <식> === '<값>'` 한 줄 꼴만 푼다. 그 밖은 값을 짓지 않고 `코드 확인 불가` 로 두며, 판정기가 WARN 으로 알린다. DSN 은 값을 싣지 않는다. 환경 변수면 변수 이름만 싣고, 리터럴이면 `값 가림` 이다.

5절 수집 경로 흐름도에는 다음 노드가 자동으로 붙는다. 연결 종류는 `errors`(표기 `오류 이벤트`)다.

| 노드 `id` | 언제 | 연결 |
|---|---|---|
| `fe-<앱>-browser` | Sentry 를 쓰는 앱마다 | tunnel 이 있으면 `fe-<앱>-server` 로, 없으면 `sentry` 로 |
| `fe-<앱>-server` | tunnel 이나 node·edge 런타임이 있을 때 | `sentry` 로 |
| `sentry` | Sentry 를 쓰는 앱이 하나라도 있을 때 | 없음 |

표시 이름·묶음·역할을 바꾸려면 `monitoring/monitoring-guides.json` 의 `collection.nodes` 에 같은 `id` 로 `label`·`group`·`kind`·`where`·`role`·`notes` 를 적는다. 연결은 `collection.edges` 에 같은 `from`·`to` 로 `label`·`signal`·`notes` 를 적는다. 예전에 Sentry 노드를 다른 `id` 로 손으로 적은 프로젝트는 그 `id` 를 위 자동 `id` 로 바꾼다. 바꾸지 않으면 노드가 두 벌로 보인다.

코드에서 읽은 값은 판정 대조에 들어간다. 샘플링·활성 환경·tunnel 이 코드에서 바뀌면 다시 build 하기 전까지 check 가 FAIL 한다. `--fe` 도 지난 build 의 프론트 경로도 없으면 8절 값은 대조하지 않고 NOT_VERIFIED 다.

## 포털 프로젝트 문서

스펙 0121 이다. dev-docs 가 뽑지 않는 프로젝트 문서(화면 정의서·권한 체계·장애 대응 절차 등)를 포털에 올리려면 산출물 루트의 `portal-guides.json` 에 적고 build 한다. 엔진은 이 파일을 만들거나 고치지 않는다. 서비스별 산출물(`by-service/`)에는 싣지 않는다.

```json
{"extraDocs": [
  {"id": "admin-perm", "title": "관리자 권한·역할", "href": "operations/admin-permissions.html", "place": "operations",
   "when": "관리자 권한을 바꾸거나 역할을 붙인다", "what": "역할별 메뉴 권한을 본다",
   "sections": [["model", "1. 권한 모델"], ["matrix", "3. 역할 × 메뉴"]]},
  {"id": "screens", "title": "화면 정의서", "href": "screens/index.html", "place": "nav", "card": true}
]}
```

| 칸 | 필수 | 뜻 |
|---|---|---|
| `id` | 예 | 파일 안에서 유일한 식별자 |
| `title` | 예 | 메뉴·카드·문서 지도에 보이는 이름 |
| `href` | 예 | 산출물 루트 기준 상대 경로. `#`·외부 주소·`..` 탈출은 받지 않는다. 외부 주소는 `operations/links.json` 에 적는다 |
| `place` | 예 | `nav` 는 좌측 메뉴 끝 `프로젝트 문서` 묶음, `operations` 는 운영 매뉴얼 메뉴 그룹과 문서 지도의 엔진 줄 뒤 |
| `card` | 아니오 | `true` 면 개요에 판정 대신 `프로젝트 문서` 표지를 단 카드를 둔다 |
| `when`·`what` | 아니오 | 운영 매뉴얼 문서 지도의 "이럴 때"·"무엇을 보나" 칸. 비우면 빈 칸이다 |
| `sections` | 아니오 | `[[절 id, 이름], …]`. 문서 지도의 바로 가기 링크다 |

판정 영역은 `포털 프로젝트 문서` 다. `href` 파일이나 `sections` 의 절 id 가 없으면 FAIL 이고, 모양이 틀린 항목은 싣지 않고 WARN 이다. 운영 매뉴얼 문서 지도의 링크 판정에도 프로젝트 문서 줄이 함께 들어간다.

본문은 프로젝트가 만든다. 프로젝트 문서의 `<head>` 에 `assets/docs.css` 와 `assets/ops-embed.js` 를 상대 경로로 걸면 엔진 페이지와 같은 모양이 되고, 운영 매뉴얼 보기 영역(iframe) 안에서는 머리·메뉴가 접힌다. 엔진은 프로젝트 문서 안의 좌측 메뉴를 고치지 않는다.
