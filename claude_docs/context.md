# Context (volatile)

팀 공유 "현재 포커스"만 짧게 적는다. 장문 일지·개인 메모 금지.
세션/작업이 끝나면 Active focus를 비우거나 다음 작업으로 교체한다.

## Active focus

- 슬라이스 0027 내 정보·설정과 회원 탈퇴(브랜치 `feat/0027`, 페어 백엔드 스펙 `0027-account-settings-withdrawal`)를 진행 중이다(2026-12-26). 화면은 구현했고 실서버 e2e 와 `/contract-check`(A27), 최종 육안 판정(A28)이 남았다.

## Constraints

- 회차 일시는 화면 안에서도 서버와 같은 한국 벽시계 19자 문자열로 다루고, '지금' 은 시간대를 지정한 함수 하나에서 만든다. 컴포넌트가 `new Date()` 로 회차 판정을 하지 않는다 (ADR 0135, 상태 제안).
- 회차 공유는 모임 커버를 이미지로 쓰는 카카오 피드 카드이고, 공유 래퍼는 초대 전용 이름을 버렸다. e2e 는 카카오 전역 객체의 테스트 대역으로 SDK 에 넘긴 값을 판정한다 (ADR 0134, 상태 제안).
- 모임 화면(모임 홈 · 회차 목록 · 상세 등)의 권한과 로딩은 `ClubFrame` 이 E15 로 맡는다. 조회의 200014(모임원 전용)는 각 content 가 `ClubFrame` 을 그리기 전에 판정한다. `ClubFrame` 의 `<main>` 안에 `NotFoundView` 의 `<main>` 이 겹치지 않게 하려는 것이다.
- 회차 응답은 `useRsvpResult` 와 `useUpdateMyRsvp` 하나를 모임 홈 · 홈 · 회차 상세가 함께 쓴다. 응답 성공 뒤에는 세 화면의 캐시(E34 · E42 · E43)를 함께 고치므로, 응답 규칙을 바꾸면 세 화면을 같이 본다. 홈과 모임 홈의 카드는 뷰 아래에 있지만 `useUpdateMyRsvp` 를 직접 부른다. 처리 중 표시를 카드별로 두고, 성공하면 카드가 사라지기 때문이다. 토스트와 재조회는 화면의 `useRsvpResult` 가 맡는다 (스펙 0013).
- 768 미만에서 모임 머리를 숨기는 `ClubFrame` 의 `isClubHeaderMobileHidden` 은 `project.md` `## 7. 기술 스택` 의 768 기준을 따른다. 회차 상세에서 `ClubFrame` 밖에 그려지는 모임원 전용 화면과 회차 대기 스피너에는 아직 모바일 상단 바가 없다.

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
- 동작이 없는 비활성 컨트롤(`aria-disabled` 버튼)이 터치 타깃 44 확장 대상인지 정해지지 않았다. 모바일 헤더의 종·메뉴 아이콘은 가로가 36 으로 44 에 못 미친 채 남았고, 설계 명세 충돌 표에는 아직 행이 없다 (스펙 0009 감사 R4). 메뉴 아이콘은 스펙 0027 부터 메뉴를 열지만 가로는 36 그대로다.
- 입력 상태·팝업 열림처럼 `render-shot.sh` 가 만들지 못하는 상태의 `.compare.png` 를 만드는 방법이 정해지지 않았다. 구현자가 일회용 스크립트로 렌더만 만들어 `design-check` 가 FAIL 했다 (스펙 0009 감사 R5). → 하네스 이관.
- 이탈 경고를 앱 안 링크까지 넓힐 범위가 화면마다 다르다. `useLeaveWarning` 은 기본으로 `beforeunload` 가 뜨는 문서 이동([취소]·새로고침·탭 닫기)만 막는다. 공지와 회차 노트 두 화면은 `isLinkIncluded` 를 켜서 앱 안 링크에도 경고를 띄운다(공지는 스펙 0020, 12_design_spec K303. 회차 노트는 스펙 0023, 12_design_spec 25-5). 다른 화면은 앱 안 링크를 막지 않고, 앱 안 뒤로 가기는 어느 화면에서도 막지 않는다. 공지 화면의 뒤로 가기는 경고 없이 두기로 요청자가 정했다(2026-12-24). 다른 화면의 링크까지 막을지는 요청자가 정해야 한다 (스펙 0009 A22).
- 새 사용자 라우트를 `route-permission.ts` 나 `(main)` 가드에 등록하는지 규약이 침묵한다. 이번에는 `PROTECTED_ROUTE_PREFIXES` 로만 보호했다 (스펙 0009 브리프 3). → 하네스 이관.
- e2e 에서 API 를 직접 부르는 헬퍼(`registerClubsByApi`)와 e2e 용 토큰 취득의 규약이 없다. 이번에는 `e2e/helpers/club.ts` 에 두었다 (스펙 0009 브리프 7). → 하네스 이관.
- 브레이크포인트 선언 자리가 없다. 768 미만을 모바일로 읽는 값이 헤더·푸터 코드에 흩어져 있다 (스펙 0009 브리프 8).
- `shadcn add` 가 `cn` 이라는 다른 npm 패키지를 의존성에 더하고 `import { cn } from "cn"` 을 쓰게 만든다. 이번에는 패키지를 지우고 `@/lib/utils` 로 고쳤다 (스펙 0009). → 하네스 이관.
- `fe-check` 보안 검사가 미추적 하네스 자산 `.agents/` 를 훑어 앱 코드가 아닌 곳에서 FAIL 이 난다 (스펙 0009 감사). 2026-12-21 `.gitignore` 에 `.agents/` 를 넣었지만, `fe-check` 가 git 무시 목록을 보지 않아 실패가 그대로다. → 하네스 이관.
- `e2e/fixtures/club-image-sample.heic` 의 출처 · 라이선스를 적어야 한다 (ADR 0119). `heic-to` 는 2026-12-21 요청자가 쓰기로 정했고 고지는 `THIRD_PARTY_NOTICES.md` 에 두었으며, 화면 고지는 스펙 0028 에서 붙인다.
- 스펙 0010 에서 `components/ui/` 의 `Badge`(변형 `brand`·`neutral`)와 `Button`(변형 `link`)이 Figma `role-badge`·`link-button` 대응으로 넓어졌다. 위 shadcn 생성물 Code Connect 대상 여부와 같은 질문이라 따로 등록하지 않고 그 결정을 기다린다. → 하네스 이관.
- 화면 컴포넌트가 `useQueryClient().getQueryData(…QueryOptions().queryKey)` 로 캐시를 직접 읽어도 되는지 `frontend.md` 가 정하지 않았다. 스펙 0010 에서 코드 관리 팝업(`invite-code-manage-dialog.tsx`)이 실패 콜백 안에서 새 목록을 읽는 데 쓴다 (규약 감사 규칙 부재). → 하네스 이관.
- 서비스 계층(`services/{domain}/index.ts`)에 `next/image` 속성을 만드는 표시용 함수(`toClubImageProps`)와 표시 문자열 함수(`toTmText`·`toRegularScheduleText`)를 두는 자리를 `frontend.md` 가 정하지 않았다. 이름 판정이 서비스 계층으로 정해 그대로 두었다 (규약 감사 규칙 부재). → 하네스 이관.
- 세션이 끝나거나 다른 계정으로 로그인할 때 지울 쿼리 캐시의 범위는 ADR 0128 이 정했다. 로그인 성공 때는 쿼리 캐시를 모두 지우고, 세션 종료 때는 세션 조회와 관찰자가 없는 쿼리만 지운다. 아직 `conventions/frontend.md` 세션 종료 절차 본문에는 반영하지 않았다. 그 문서가 84KB 로 실행 문서 상한 48KB 를 이미 넘어 doc-size-check 가 경고하고, 하네스 소유 파일이라 다음 하네스 갱신이 덮어쓰기 때문이다 (스펙 0010 결함 검토). → 하네스 이관: 분할 뒤 세션 종료 절차에 ADR 0128 의 두 규칙을 한 항목으로 더한다.
- `conventions/security.md` L82-83 의 returnTo 판정 기준(`/` 로 시작하고 `//` 로 시작하지 않는다)이 점 세그먼트를 통과시킨다. 예를 들어 `/x/..//evil.example` 은 브라우저가 정규화하면 `//evil.example` 이 되어 외부 주소로 열릴 수 있다 (스펙 0010 결함 검토). 규약 본문은 고치지 않았다. → 하네스 이관: 판정 기준에 점 세그먼트(`/.`·`/..`)와 백슬래시 거부 또는 정규화 뒤 판정을 더한다. 발신은 사람이 한다.
- 리프레시 요청이 끝나기 전에 문서 이동(새로고침, 주소 입력, 문서 이동 링크)이 일어나면 세션이 끊긴다. 브라우저가 요청을 끊어도 서버는 리프레시 토큰을 이미 회전시켰으므로, 새 쿠키를 받지 못한 다음 리프레시가 401 이 되고 쿠키 둘이 지워지기 때문이다. 액세스 토큰이 메모리에만 있어 문서를 새로 열 때마다 첫 인증 요청이 리프레시를 부르므로, 사용자가 빠르게 두 번 이동해도 같은 일이 생길 수 있다. 스펙 0010 Phase 5 e2e A22 의 시간 초과가 이 경합이었고 시험은 이동 전에 조회 완료를 기다리게 고쳤다. BE 의 회전 유예(직전 토큰을 짧게 허용)나 FE 의 `keepalive` 리프레시 같은 대책이 필요한지 요청자 · 설계 판단을 기다린다.
- 세션 마커 유무에 따라 middleware 가 목적지를 바꾸는 경로로 이동할 때는 클라이언트 이동(`router.push`) 대신 문서 이동(`window.location.assign`)을 쓴다는 규칙이 `frontend.md` 에 없다. 클라이언트 이동은 middleware 가 같은 주소로 되돌리면 화면 상태를 새로 만들지 않아서, 비로그인 화면이 그대로 남는다. 스펙 0010 에서 초대 페이지(`invite-link-content.tsx`)가 이 규칙을 코드 주석 두 곳에만 적었다 (규약 감사 RA4). → 하네스 이관.
- 뮤테이션 성공 뒤 `setQueryData` 로 캐시를 바로 바꿔도 되는지 `frontend.md` 가 정하지 않았다. 스펙 0012 에서 내 응답 저장(E39) 뒤의 `myRsvp` 와 응답 바꾸기(E40) 뒤의 `memberRsvpList` 행에 썼다. 뮤테이션 훅이 화면의 `onError` 약속을 받아 거부 뒤 재조회가 끝날 때까지 `isPending` 을 잇는 구조도 언제 쓰는지 규칙이 없다. 위 `getQueryData` 질문과 함께 정해야 한다. → 하네스 이관.
- 768~1023 폭에서 홈과 모임 홈의 두 단 배치 기준이 디자인에 없다 (스펙 0013). 지금은 1024 미만에서 홈의 달력과 모임 홈의 본문을 한 열로 쌓는다. 768 이상의 모든 화면은 좌우 바깥 여백이 0 이라서 1440 폭에서도 내용이 화면 끝에 닿는다. 두 값을 요청자가 확인해야 한다.
- 브라우저 저장소(`localStorage`)에 화면 설정을 기억하는 값의 자리와 규칙이 없다. 홈의 목록 · 달력 보기 선택(`upcoming-meeting-view-type-storage.ts`)이 처음 썼다 (스펙 0013). → 하네스 이관.
- 5분 눈금을 실제로 기다리는 e2e 의 제한 시간과 준비 규칙이 없다 (스펙 0012). → 하네스 이관.
- 이어 불러오기에서 "끝에 닿으면" 을 구현하는 방식이 `frontend.md` 에 없다. 스펙 0014 구현은 `hooks/use-load-more-on-visible.ts` 의 IntersectionObserver 센티넬과 200px `rootMargin` 을 임의로 정했고, 키보드 사용자를 위한 [더 보기] 버튼을 함께 둘지도 규칙이 없다. 다른 목록이 같은 훅을 쓰기 전에 센티넬 방식, 여백 값, 버튼 병행 여부를 정해야 한다 (규약 감사 규칙 부재). → 하네스 이관.
- 주소가 바뀔 때 쿼리를 다시 부르는 방식에 규약과 선례가 없다. 스펙 0014 구현이 `hooks/queries/notification/use-notification-queries.ts` 에서 `usePathname` 변화를 effect 로 받아 `refetch` 하는 방식을 처음 썼다. 같은 요구가 다른 쿼리에 생기기 전에 이 방식을 허용할지, `refetchOnMount` 나 무효화 같은 다른 수단을 쓸지 정해야 한다 (규약 감사 규칙 부재). → 하네스 이관.
- 화면에 보이는 글자를 CSS 생성 콘텐츠(`before:content-[attr(…)]`)로 그려도 되는지 `frontend.md` 가 정하지 않았다. 모임원 표의 768 미만 줄이 '가입' 과 '· 참석' 을 이렇게 그린다 (스펙 0016 규약 감사 R1). → 하네스 이관.
- e2e 가 앱 안 이동을 위해 Next 내부 전역 `window.next.router` 를 직접 부르는 것을 허용하는지 규칙이 없다 (스펙 0016 규약 감사 R2). → 하네스 이관.
- 다른 탭에서 로그인하거나 로그아웃해도 이 탭의 찾기 · 모임 소개 · 초대 화면은 바로 따라가지 않는다. 탭 사이에 알리는 수단을 둘지는 요청자가 그 결과를 문제로 볼 때 정한다 (스펙 0016, ADR 0152 확정하지 않은 것).
- 실서버로 만들 수 없는 정상 값을 e2e 가 응답에서 바꿔도 되는지 `frontend.md` 가 정하지 않았다. `e2e/announcement.spec.ts` 와 `e2e/bookshelf.spec.ts` 는 지난해 일시만 바꾼다 (스펙 0020 규약 감사). → 하네스 이관.
- 형제 라우트의 화면 조각을 함께 쓸 때의 자리가 문서마다 다르다. `frontend.md` L346~347 과 ADR 0001 `## 결과`(L54)는 `components/common/`(또는 `packages/ui`)로 올리라고 하고, `frontend.md` L49 와 ADR 0001 `## 결정`(L30)은 `features/` 를 라우트에 매이지 않는 횡단 기능의 자리로 정한다. 실제 선례는 한 라우트의 `_components/` 에 두고 다른 라우트가 가져다 쓰는 것이다. `votes` 가 `meetings/_components/meeting-form` 을, `records/new` 가 `records/_components` 를, 스펙 0025 의 `manager-chat` 이 `chat/_components` 를 쓴다 (스펙 0025 규약 감사 규칙 부재). → 하네스 이관.
- 업무 결과를 확인하는 동안 세션 종료를 미루는 것을 허용하는지 `frontend.md` 가 정하지 않았다. 회원 탈퇴 화면은 요청하는 동안과 결과를 모르는 동안 다른 조회의 401 이 로그인 화면으로 먼저 보내지 않게 `useHoldSessionEnd` 로 미룬다. 미룬 종료는 미루기가 모두 풀릴 때 처리한다. 미룬 뒤에 이 탭에서 로그인했거나 다른 계정의 세션으로 갱신했으면 그 종료를 버린다. 같은 계정의 세션으로 이어졌으면 종료하지 않고 화면을 처음부터 다시 그린다. 홈에 있으면 종료하지 않고 토큰과 세션 ID, 계정 ID 만 비워 다음 갱신이 정하게 한다. 갱신했더니 다른 세션일 때의 규칙도 `frontend.md` 의 세션 종료 절차에 없다. 지금은 종료를 미루는 중에도 계정을 견주어, 같은 계정이면 기다리던 요청을 다시 보내고 화면과 캐시를 그대로 둔다. 계정이 다르거나 확인하지 못하면 요청을 다시 보내지 않고, 앞 계정의 화면과 캐시를 비운 뒤 새 계정의 홈으로 간다. 이때 새 화면이 그려질 때까지 앞 화면의 쓰기도 보내지 않는다. 다만 탈퇴를 확인한 뒤의 갱신이면 공개 화면에 남아 다시 그린다 (스펙 0027 A41 · A42, ADR 0128 추기, 규약 감사). → 하네스 이관.

## Do not touch

- *(비어 있음)*
