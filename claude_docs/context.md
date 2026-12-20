# Context (volatile)

팀 공유 "현재 포커스"만 짧게 적는다. 장문 일지·개인 메모 금지.
세션/작업이 끝나면 Active focus를 비우거나 다음 작업으로 교체한다.

## Active focus

- *(비어 있음)*

## Constraints

- *(비어 있음)*

## Open questions

- Next 16 은 `middleware.ts` 를 `proxy` 로 개명했지만, e2e-check 의 죽은 쿠키 스모크가 루트 `middleware.ts` 를 리터럴로 읽기 때문에 `middleware.ts` 를 유지했다 (ADR 0106). → 하네스 이관: 스모크가 `proxy.ts` 도 읽어야 개명할 수 있다.
- `next dev` 는 기동할 때 `AGENTS.md` 끝에 블록을 덧붙인다. 막으려면 `next.config.ts` 에 `agentRules: false` 가 필요하며, 요청자 결정을 기다린다.
- e2e 에서 응답은 그대로 두고 네트워크 조건만 바꾸는 CDP 지연을 `page.route` 제한과 같이 볼지 정해지지 않았다 (규약 감사 R1).
- shadcn 생성물을 Figma 규격으로 고친 `components/ui/` 의 Button·Input·Checkbox 가 Code Connect 매핑 대상인지 정해지지 않았다 (규약 감사 R2).
- 두 라우트가 함께 쓰는 도메인 결합 UI 조각·상태 훅의 자리가 규칙에 없다. `frontend.md` L49·L50·L287 을 이름 판정은 `features/auth/` 로, 구현은 `components/common/`·`hooks/` 로 읽었고, `hooks/` 아래 하위 구조(평평하게 둘지, `hooks/{domain}/` 로 둘지)도 정해지지 않았다. 현재 위치는 `components/common/email-verification-fields`·`hooks/use-email-verification.ts` 다 (스펙 0008 규약 감사 R1). → 하네스 이관.
- 공통 컴포넌트 파일 로컬 문구 상수(`APP_HEADER_TEXT`·`EMAIL_VERIFICATION_FIELDS_TEXT`)를 `frontend.md` L290-291 의 문구 자리 넷째로 적을지 정해지지 않았다 (스펙 0008 규약 감사 R2). → 하네스 이관.
- 스펙 0008 A19 와 계약 E12 행은 인증 뒤에도 '{mm:ss} 남음' 이 보인다고 읽히지만, 구현은 가입과 같게 '인증을 마쳤어요' 로 바꾼다. 요청자 결정을 기다린다. 결정에 따라 스펙·계약 문구나 공통 컴포넌트가 바뀐다.
- 스펙 0006 A49(BE 저장소)가 '비밀번호를 잊었어요' 비활성을 요구한 채 남았다. 스펙 0008 A1 이 대체했다고 spec-author 가 고쳐야 한다.
- SSOT 문서가 회전되는 `_workspace/` 경로를 근거로 적어도 되는지 규칙이 없다. 이번에는 스펙·ADR 번호로 바꿨다 (규약 감사 R3).

## Do not touch

- *(비어 있음)*
