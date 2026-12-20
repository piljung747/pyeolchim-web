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
- shadcn 생성물을 Figma 규격으로 고친 `components/ui/` 의 Button·Input·Checkbox 가 Code Connect 매핑 대상인지 정해지지 않았다 (규약 감사 R2). 스펙 0009 에서 select·textarea·switch·tabs·slider·badge·dialog 헤더·radio·단위 입력칸 아홉이 매핑 없이 더해졌다 (감사 R1). → 하네스 이관.
- 두 라우트가 함께 쓰는 도메인 결합 UI 조각·상태 훅의 자리가 규칙에 없다. `frontend.md` L49·L50·L287 을 이름 판정은 `features/auth/` 로, 구현은 `components/common/`·`hooks/` 로 읽었고, `hooks/` 아래 하위 구조(평평하게 둘지, `hooks/{domain}/` 로 둘지)도 정해지지 않았다. 현재 위치는 `components/common/email-verification-fields`·`hooks/use-email-verification.ts` 다 (스펙 0008 규약 감사 R1). → 하네스 이관.
- 공통 컴포넌트 파일 로컬 문구 상수(`APP_HEADER_TEXT`·`EMAIL_VERIFICATION_FIELDS_TEXT`)를 `frontend.md` L290-291 의 문구 자리 넷째로 적을지 정해지지 않았다 (스펙 0008 규약 감사 R2). → 하네스 이관.
- 스펙 0008 A19 와 계약 E12 행은 인증 뒤에도 '{mm:ss} 남음' 이 보인다고 읽히지만, 구현은 가입과 같게 '인증을 마쳤어요' 로 바꾼다. 요청자 결정을 기다린다. 결정에 따라 스펙·계약 문구나 공통 컴포넌트가 바뀐다.
- 스펙 0006 A49(BE 저장소)가 '비밀번호를 잊었어요' 비활성을 요구한 채 남았다. 스펙 0008 A1 이 대체했다고 spec-author 가 고쳐야 한다.
- SSOT 문서가 회전되는 `_workspace/` 경로를 근거로 적어도 되는지 규칙이 없다. 이번에는 스펙·ADR 번호로 바꿨다 (규약 감사 R3).
- 쓰는 화면이 하나뿐인 Figma 조합 컴포넌트(`ChoiceCard`·`ChipGroup`·`SettingCard`·`ImageOption`)를 `components/common/` 에 두는 설계 결정이 `frontend.md` 의 쓰는 화면 수 기준과 어긋난다. 어느 쪽을 따를지 정해지지 않았다 (스펙 0009 감사 R2). → 하네스 이관.
- 여러 도메인이 함께 쓰는 오류 판정 도우미(`getErrorCode`·`isUnknownResultError`)의 자리가 없다. `services/club` 이 `services/auth` 에서 다시 내보내 도메인 사이 import 가 생겼고, `shared/api` 로 올릴지 정해지지 않았다 (스펙 0009 감사 R3). → 하네스 이관.
- 동작이 없는 비활성 컨트롤(`aria-disabled` 버튼)이 터치 타깃 44 확장 대상인지 정해지지 않았다. 모바일 헤더의 종·메뉴 아이콘은 가로가 36 으로 44 에 못 미친 채 남았고, 설계 명세 충돌 표에는 아직 행이 없다 (스펙 0009 감사 R4).
- 입력 상태·팝업 열림처럼 `render-shot.sh` 가 만들지 못하는 상태의 `.compare.png` 를 만드는 방법이 정해지지 않았다. 구현자가 일회용 스크립트로 렌더만 만들어 `design-check` 가 FAIL 했다 (스펙 0009 감사 R5). → 하네스 이관.
- 브라우저 이탈 경고의 구현 선례와 범위가 없다. 이번 구현은 `beforeunload` 로 문서 이동([취소]·새로고침·탭 닫기)만 막고, 헤더의 앱 안 링크와 뒤로 가기는 막지 않는다. 그 이동까지 막을지 요청자가 정해야 한다 (스펙 0009 A22).
- 새 사용자 라우트를 `route-permission.ts` 나 `(main)` 가드에 등록하는지 규약이 침묵한다. 이번에는 `PROTECTED_ROUTE_PREFIXES` 로만 보호했다 (스펙 0009 브리프 3). → 하네스 이관.
- e2e 에서 API 를 직접 부르는 헬퍼(`registerClubsByApi`)와 e2e 용 토큰 취득의 규약이 없다. 이번에는 `e2e/helpers/club.ts` 에 두었다 (스펙 0009 브리프 7). → 하네스 이관.
- 브레이크포인트 선언 자리가 없다. 768 미만을 모바일로 읽는 값이 헤더·푸터 코드에 흩어져 있다 (스펙 0009 브리프 8).
- `shadcn add` 가 `cn` 이라는 다른 npm 패키지를 의존성에 더하고 `import { cn } from "cn"` 을 쓰게 만든다. 이번에는 패키지를 지우고 `@/lib/utils` 로 고쳤다 (스펙 0009). → 하네스 이관.
- `fe-check` 보안 검사가 미추적 하네스 자산 `.agents/` 를 훑어 앱 코드가 아닌 곳에서 FAIL 이 난다 (스펙 0009 감사). 2026-12-21 `.gitignore` 에 `.agents/` 를 넣었지만, `fe-check` 가 git 무시 목록을 보지 않아 실패가 그대로다. → 하네스 이관.
- `e2e/fixtures/club-image-sample.heic` 의 출처 · 라이선스를 적어야 한다 (ADR 0119). `heic-to` 는 2026-12-21 요청자가 쓰기로 정했고 고지는 `THIRD_PARTY_NOTICES.md` 에 두었으며, 화면 고지는 스펙 0028 에서 붙인다.
- 768 미만에서는 프로필 메뉴가 사라지고 메뉴 아이콘이 비활성이라 모바일에서 로그아웃할 길이 없다. 디자인 11-4 가 그 모양을 정했고 메뉴 화면 디자인은 아직 없다 (스펙 0009). 2026-12-21 요청자가 내 정보 슬라이스(스펙 0027)에서 로그아웃 자리를 넣기로 정했다. 0027 을 시작할 때 다시 본다.

## Do not touch

- *(비어 있음)*
