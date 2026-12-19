---
name: comment-check
description: "주석 규약(conventions/comment.md) 중 형태로 판정할 수 있는 축을 기계 판정하는 스킬. 추적 식별자 없는 TODO/FIXME·주석 처리된 죽은 코드는 FAIL, 단계 번호·JSX 라벨 주석 등은 경고. '주석 검사해줘', '주석 규약 확인', 'TODO 정리됐나', '죽은 코드 주석 없나', 구현 직후 검증 요청 시 사용할 것. 주석의 의미 판정은 comment-guardian 이다."
---

# comment-check — 주석 규약 기계 판정

규칙의 SSOT 는 `claude_docs/conventions/comment.md` 다 (판정 배선·판정 무게 절). 이 스킬은
그중 **형태가 결정 가능한 축만** 종료 코드로 판정한다 (ADR 0048).

## 실행

```bash
bash .claude/skills/comment-check/scripts/comment-check.sh . [--base=<git ref>|--all] [--json=<파일>]
```

- **기본은 미커밋 변경·신규 파일**(java·ts·tsx·js·jsx)이다 — `harness check` 와 같은 선(ADR 0019). 팀 실행의
  4-b 는 옵션 없이 돌리면 된다. `--base=origin/master` 는 그 ref 대비 커밋된 변경분(CI 클린 체크아웃),
  `--all` 은 소스 트리 전체다(실측 10앱 3,629파일 183초 — 변경분은 2초. ADR 0048 추기). 변경이 없으면
  미실행(2)이고 메시지가 `--all`·`--base` 를 가리킨다. git 저장소가 아니면 전체를 본다.
- 판정기 공통 계약: `0` 통과 / `1` 결함 / `2` 미실행(판정할 소스 없음). 미실행은 통과가 아니다.
- `--json` 은 0/1 에서만 보고서를 남긴다 (ADR 0011).

## 무엇이 FAIL 이고 무엇이 경고인가

| 축 | 판정 | 왜 그 급인가 |
|---|---|---|
| 추적 식별자 없는 TODO/FIXME | **FAIL** | 형태가 결정 가능하다 — `#N`·`KEY-123`·URL 유무는 취향이 아니다 |
| 주석 처리된 죽은 코드 (문장형·JSX 태그) | **FAIL** | git 이 이력의 SSOT 다 |
| 단계 번호 주석 (`// 1.` 2줄+) | 경고 | 분리가 답인지는 코드를 읽어야 안다 |
| JSX 라벨 의심 주석 | 경고 | 라벨인지 Why 인지는 의미 판정이다 |
| 설명 없는 `@param`/`@return` | 경고 | 재진술 Javadoc 의 지문이지만 확정은 문맥이 필요하다 |
| 5줄 이상 주석 블록 | 경고 | 정당한 함정 설명일 수 있다 — 리팩터링 후보로만 표시 |

**판정하지 않는 것:** 주석의 의미(코드 재진술인가, Why 를 적었는가, 코드와 어긋났는가).
그 축은 `comment-guardian` 이 변경 파일에서 보고, `/audit`·PR 리뷰가 교차비교 22번으로 본다.
이 판정기의 통과를 "주석 규약 전부 준수"로 옮겨 적지 않는다.

**제외 대상:** 하네스 자산(`.claude/`·`.cursor/`·`.harness/`·`claude_docs/`)·빌드 산출물·
`*.figma.ts`(TODO 는 `code-connect-check` 소관)·`*.d.ts`·`*.min.js`. 보존 마커
(`AI-DRAFT-REVIEW`·`CONVENTION-EXCEPTION`·`SECURITY-OK`·린트 억제·라이선스)가 든 줄과
파일명에 permission 이 든 파일의 죽은 코드 축(주석 처리된 권한 규칙은 `fe-check` 판정 입력)은
건드리지 않는다.

## 보고

- FAIL 이면 항목을 그대로 옮긴다 — `파일:줄` 이 붙어 있다.
- 미실행(2)이면 사유를 명시한다. 통과로 적지 않는다.
- 수정 주체: 주석-전용 수정은 `comment-guardian`(팀 실행) 또는 그 자리에서, 리팩터링이 걸리면
  구현자다 (`comment.md` 자동 수정 정책).

## 호출 조건 원문

`description` 은 세션마다 목록으로 실리므로 길이를 줄였다(스펙 0177). 줄이기 전의 원문을 호출 범위와 다른 스킬·에이전트와의 경계를 확인하는 근거로 남긴다.

주석 규약(claude_docs/conventions/comment.md) 중 형태가 결정 가능한 축을 기계 판정하는 스킬. 추적 식별자 없는 TODO/FIXME·주석 처리된 죽은 코드는 FAIL, 단계 번호 주석·JSX 라벨 주석·설명 없는 @param·5줄 이상 블록은 경고. '주석 검사해줘', '주석 규약 확인', 'TODO 정리됐나', '죽은 코드 주석 없나', 구현·주석 정돈 직후 검증, 재검사 요청 시 사용할 것. 주석의 의미 판정(재진술·Why 부재)은 comment-guardian 과 감사(교차비교 22번)의 몫이며 이 스킬이 아니다.
