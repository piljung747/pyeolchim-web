# Context (volatile)

팀 공유 "현재 포커스"만 짧게 적는다. 장문 일지·개인 메모 금지.
세션/작업이 끝나면 Active focus를 비우거나 다음 작업으로 교체한다.

## Active focus

- *(비어 있음)*

## Constraints

- *(비어 있음)*

## Open questions

- Next 16 이 `middleware.ts` 를 deprecated 하고 `proxy.ts` 로 바꿨다(빌드 경고 `npx @next/codemod@canary middleware-to-proxy .`, https://nextjs.org/docs/messages/middleware-to-proxy). 이 저장소는 `conventions/frontend.md` 의 인증 경계와 `e2e-check.sh` 의 죽은 쿠키 스모크(`middleware.ts` 만 찾는다)를 따라 `middleware.ts` 를 유지했다. `proxy.ts` 로 옮기면 그 스모크 판정에서 빠진다. 재검토 조건은 하네스가 `proxy.ts` 를 지원할 때다. 등록 근거는 `conventions/frontend.md` `빌드 경고의 허용선` 이다. → 하네스 이관 (스펙 0001 FE 구현 보고에서 발견)
- `conventions/frontend.md` 권한 경계 절(L865~L883)은 관리자 `PermissionGuard` 가 걸린 서브트리를 전제하므로, 가드 밖 회원 화면(`/`·`/login`·`/signup`)을 `features/auth/route-permission.ts` 에 `PUBLIC` 으로 선언해야 하는지 정하지 않는다. 지금 `fe-check` 는 `app/(main)` 만 가드 서브트리로 세어 통과하고, 회원 세션 판정은 `middleware.ts` 와 `SessionGuard` 가 맡는다. 재검토 조건은 하네스가 가드 밖 회원 화면의 권한 선언 규칙을 정할 때다. 등록 근거는 규약 감사 `_workspace/04_audit_report.md` `## 규칙 부재` G1 이다. → 하네스 이관 (스펙 0001 규약 감사에서 발견)
- Pretendard 를 가변 글꼴 한 파일(`PretendardVariable.woff2`)로 내보낼지, 부분 집합(subset) 글꼴로 바꿀지 정하지 않았다. 재검토 조건은 첫 화면 성능 목표가 정해져 그 파일의 전송 크기를 측정할 때다. 등록 근거는 ADR 0104 `## 확정하지 않은 것` 이다.

## Do not touch

- *(비어 있음)*
