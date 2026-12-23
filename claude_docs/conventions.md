# Coding Conventions

구현/규칙 작업 시 **이 인덱스를 보고, 해당 작업에 필요한 `conventions/*.md`만** 읽는다. 주제 파일 전체를 미리 읽지 않는다.


## 주제 파일

| 파일 | 언제 읽나 |
|---|---|
| `conventions/security.md` | 시크릿, 입력 검증, SQL 바인딩, XSS, 자격증명 — 무엇이 기계로 안 잡히는지 포함 |
| `conventions/comment.md` | 주석 규약 — 기본 무주석·Why 원칙, 허용/금지 목록, TODO 추적 규칙, Good/Bad 예제, **절대 지우지 않는 마커**, 판정 배선(comment-guardian·comment-check — ADR 0048) |
| `conventions/report.md` | 리포트 출력 규약 — 에이전트 반환·최종 보고의 압축 규칙과 **지우면 안 되는 필수 필드** (`_workspace/` 산출물은 실측 역효과로 제외) |
| `conventions/prose.md` | 산문 문장 규약 — ADR·스펙·`context.md`·보고의 **문장 규칙 SSOT**. 표 셀·절 제목·체크리스트는 대상이 아니다 |
| `conventions/explain.md` | 설명 풀이 규약 — 예약어 `aie[레벨]` 가 붙은 요청의 **대화 응답만** 지정한 눈높이로 풀어 쓴다. 레벨 5단(기본값 L1)·별칭·수치 위치를 정한다. `claude_docs/` 본문·산출물·코드는 대상이 아니다 |
| `conventions/review.md` | 코드 리뷰에서 무엇을 어떤 순서로 볼 것인가 |
| `conventions/lean.md` | 최소 구현 — 우선순위(보안 > 요구 > 계약 > 규약 > 최소), 재사용 사다리, 만들지 않는 것·줄이지 않는 것, 강도 lite/full/ultra (ADR 0076) |
| `conventions/slop.md` | 산출물 품질 규약 — `ai-slop-review` 의 판정 기준. 영역 넷(표현·내용·SSOT 정합성·소스코드), 유형마다 보는 영역, 심각도와 판정, 수정 범위 (ADR h0185) |
| `conventions/compliance.md` | 절차 준수 규약 — 스킬 호출·문서 로드·판정 실행·질문을 건너뛰려는 자기 합리화의 반박표 + **질문 강제 트리거 5종**(Q1~Q5). **판정기가 없는 자리만** 다룬다 |
| `conventions/frontend.md` | React·TanStack Query·Zustand — 모듈 경계, 계약 경계, 상태 위치, 구현 근거 우선순위(ADR 0026), Figma 재현 규칙·대조 루프(ADR 0027), Code Connect 매핑(ADR 0028) |

## 주요 규칙

- 보안: `conventions/security.md` — 시크릿·XSS·토큰 저장·자격증명. 화면 규약 자체는 `conventions/frontend.md` 다
- 주석: `conventions/comment.md` — 기본은 주석 없음, 남기는 것은 코드가 적을 수 없는 Why 만. 기계가 찾는 마커는 보존 목록에 있고, 형태 축은 `/comment-check` 가 판정한다 (ADR 0048)
- 리포트 출력: `conventions/report.md` — 에이전트·오케스트레이터가 넘기는 글의 형식. 코드·SSOT 문서는 대상이 아니다
- 산문 문장: `conventions/prose.md` — 무엇을 적을지가 아니라 **어떻게 서술할지**다. ADR·스펙·`context.md`·보고에 적용되며, 압축 규칙과는 축이 다르다
- 설명 풀이: `conventions/explain.md` — **누구 눈높이로 풀지**다. 예약어 `aie` 가 있을 때만 발동하고, 대화 응답에만 적용된다. 눈높이는 접미사로 지정하며(`aie15`) 생략하면 L1(5~10세)이다
- 코드 리뷰 관점: `conventions/review.md` — 규칙 자체가 아니라 **무엇부터 볼지**의 순서다
- 산출물 품질: `conventions/slop.md` 는 업무에 쓰기 어려운 산출물을 가려내는 기준이다. 누가 썼는지는 보지 않고, 표현 문제만으로는 막지 않는다. 사용자가 `/ai-slop-review` 로 요청할 때 읽는다
- 절차 준수: `conventions/compliance.md` — 규칙을 지키지 않으려 할 때 떠오르는 생각을 미리 반박하고, **애매한 자리를 스스로 판정하지 않도록 질문 강제 트리거 Q1~Q5 를 조건으로 고정한다**. 게이트가 종료 코드로 막는 자리는 대상이 아니고, 사용자가 생략을 지시한 자리도 대상이 아니다
- 왜 그렇게 정했는가(설계·기술선택): `decisions/` — 되돌리기 비싼 결정만 ADR 로 남긴다
