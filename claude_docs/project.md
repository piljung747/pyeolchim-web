# 프로젝트 프로파일 (토큰 바인딩)

`claude_docs/`의 문서 본문은 프로젝트 종속 명칭을 `{TOKEN}` 형태로 쓴다.
**이 파일이 그 토큰의 실제 값을 바인딩하는 유일한 곳이다.**

- 문서 본문에서 `{TOKEN}`을 만나면 항상 이 표로 해석한다.
- 다른 프로젝트로 이관할 때는 **이 파일만 교체**한다. 나머지 문서는 그대로 재사용한다.
- `미확인`은 **채우라는 뜻이다.** 추측한 값을 적는 것보다 비어 있는 편이 낫다.

## 1. 식별자 토큰

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `{REPO}` | `pyeolchim-web` | 저장소 식별자 — 빌드 파일이 선언한 이름(`rootProject.name`·package.json `name`), 없으면 디렉토리명 |
| `{ORG}` | `datau` | 조직 식별자 |
| `{PROJECT}` | `pyeolchim-web` | 소문자 프로젝트 식별자 |
| `{Project}` | `PyeolchimWeb` | PascalCase 프로젝트 식별자 |

## 4. 모듈 인벤토리

```
pyeolchim-web/
└── (단일 앱 — 루트가 곧 앱이다. apps/ 가 없다)
```

레이아웃: **단일 앱**. 생성기·검증 스크립트도 `apps/` 유무(단일 앱은 `src/` 접두까지)로 같게 판정한다.

## 5. 앱 인벤토리

| 앱 | 개발 포트 | 라우팅 | 책임 |
|---|---|---|---|
| `pyeolchim-web` | 3000 | Next App Router | 펼침 사용자 웹(PC 1440 · 모바일 웹 375) + 운영자 화면 SC-024. 기획 근거 `../pyeolchim-plan` v0.3 |

새 앱을 추가하면 여기에 먼저 등록한다. 포트가 겹치면 둘을 같이 띄울 수 없다.

### 로그인이 필요한 라우트

`features/auth` 의 `PROTECTED_ROUTE_PREFIXES` 와 `middleware.ts` 가 판정한다. 비로그인은 `returnTo` 를 달아 `/login` 으로 보낸다.

| 라우트 | 상수 | 화면 | 근거 |
|---|---|---|---|
| `/clubs/new` | `ROUTES.CLUB_REGISTER` | 모임 만들기 | 스펙 0009 |
| `/clubs/[clubId]` | `ROUTES.CLUB_HOME(clubId)` | SC-006 모임 홈 | 스펙 0013. 모임원만 본다 |
| `/clubs/[clubId]/meetings` | `ROUTES.MEETINGS(clubId)` | SC-007 회차 목록 | 스펙 0011. 모임원만 본다. `/clubs/` 접두라 `PROTECTED_ROUTE_PREFIXES` 가 이미 막는다 |
| `/clubs/[clubId]/meetings/new` | `ROUTES.MEETING_REGISTER(clubId, { voteId, candidateId }?)` | SC-008 회차 만들기 | 스펙 0011. 모임 관리자만 연다. 끝난 모임이면 모임 홈으로 보낸다(스펙 0017). 질의 `voteId`·`candidateId` 로 투표 결과의 책을 채운다(스펙 0021) |
| `/clubs/[clubId]/meetings/[meetingId]` | `ROUTES.MEETING(clubId, meetingId)` | SC-009 회차 상세(768 미만은 SC-010) | 스펙 0011. 모임원만 본다 |
| `/clubs/[clubId]/meetings/[meetingId]/edit` | `ROUTES.MEETING_UPDATE(clubId, meetingId, { voteId, candidateId }?)` | 회차 수정(SC-008 틀, 취소 알럿 SC-008-A01). 회차가 `PREPARING` 이면 회차 준비(SC-008 · 준비 중, 지우기 알럿 SC-008-A02) | 스펙 0011·0018. 모임 관리자만 연다. 준비 화면은 질의 `voteId`·`candidateId` 로 투표 결과의 책을 채운다(스펙 0021) |
| `/clubs/[clubId]/meetings/[meetingId]/note` | `ROUTES.MEETING_NOTE(clubId, meetingId)` | SC-039 회차 노트 | 스펙 0023. 모임원만 본다. 같은 접두가 막는다 |
| `/clubs/[clubId]/meetings/[meetingId]/records/new` | `ROUTES.RECORD_REGISTER(clubId, meetingId, recordType?)` | SC-011 기록 쓰기(768 미만은 SC-012) | 스펙 0019. 모임원이 연다. `/clubs/` 접두라 `PROTECTED_ROUTE_PREFIXES` 가 이미 막는다 |
| `/clubs/[clubId]/records/[recordId]` | `ROUTES.RECORD(clubId, recordId)` | SC-013 기록 상세(삭제 알럿 SC-013-A01, 읽기 전용) | 스펙 0019 · 0026. 모임원이 본다. 나간 모임의 글쓴이나 답한 사람은 읽기 전용으로 본다(자기 글과 자기가 답한 질문). 같은 접두가 막는다 |
| `/clubs/[clubId]/records/[recordId]/edit` | `ROUTES.RECORD_UPDATE(clubId, recordId)` | SC-011 기록 고치기 | 스펙 0019. 작성자가 고친다. 같은 접두가 막는다 |
| `/clubs/[clubId]/announcements` | `ROUTES.CLUB_ANNOUNCEMENTS(clubId)` | SC-016 공지 | 스펙 0020. 모임원만 본다. 같은 접두가 막는다 |
| `/clubs/[clubId]/bookshelf` | `ROUTES.BOOKSHELF(clubId)` | SC-014 책장 | 스펙 0020. 모임원만 본다. 같은 접두가 막는다 |
| `/clubs/[clubId]/votes` | `ROUTES.VOTES(clubId)` | SC-031 투표 목록(만들기 팝업 SC-031-P01) | 스펙 0021. 모임원만 본다. 같은 접두가 막는다 |
| `/clubs/[clubId]/votes/[voteId]` | `ROUTES.VOTE(clubId, voteId)` | SC-028 투표 상세(마감 알럿 SC-028-A01, 후보 올리기 SC-028-P01) | 스펙 0021. 모임원만 본다. 같은 접두가 막는다 |
| `/clubs/[clubId]/photos` | `ROUTES.PHOTOS(clubId, { meetingId, photoId }?)` | SC-037 사진첩(사진 보기 SC-038) | 스펙 0022. 모임원만 본다. 같은 접두가 막는다. 질의 `meetingId` 는 그 회차 묶음으로 스크롤하고 `photoId` 는 사진 보기를 연다 |
| `/clubs/[clubId]/chat` | `ROUTES.CHAT(clubId)` | SC-030 모임 채팅(나가기 알럿 SC-030-A01, 메시지 신고 SC-013-P01) | 스펙 0024. 모임원만 본다. 같은 접두가 막는다 |
| `/clubs/[clubId]/manager-chat` | `ROUTES.MANAGER_CHAT(clubId)` | SC-042 관리자 톡방 | 스펙 0025. 모임 관리자만 본다. 같은 접두가 비로그인을 막고, 모임 관리자인지는 E128 이 정한다 |
| `/clubs/[clubId]/members` | `ROUTES.CLUB_MEMBERS(clubId)` | SC-015 모임원 화면 | 스펙 0015 · 0016. 모든 모임원이 본다. 참여 신청 영역과 '내보낸 사람' 묶음은 모임 관리자에게만 보인다. `/clubs/` 접두라 `PROTECTED_ROUTE_PREFIXES` 가 이미 막는다 |
| `/clubs/[clubId]/settings` | `ROUTES.CLUB_SETTING(clubId)` | SC-017 모임 설정 | 스펙 0017. 모임 관리자만 연다. `/clubs/` 접두라 `PROTECTED_ROUTE_PREFIXES` 가 이미 막는다 |
| `/clubs/me` | `ROUTES.MY_CLUBS` | SC-027 내 모임 | 스펙 0010. `/clubs/[clubId]` 보다 고정 마디가 먼저 골라진다 |
| `/notifications` | `ROUTES.NOTIFICATIONS` | SC-005 알림 | 스펙 0014. `/clubs/` 밖이라 `PROTECTED_ROUTES` 에 따로 더한다 |
| `/invite/code` | `ROUTES.INVITE_CODE` | SC-002 코드로 옴 | 스펙 0010. `/clubs/` 밖이라 `PROTECTED_ROUTES` 에 따로 더한다. 코드는 주소에 싣지 않는다 |
| `/records/me` | `ROUTES.MY_RECORDS` | SC-018 내 기록 | 스펙 0026. `/clubs/` 밖이라 `PROTECTED_ROUTES` 에 따로 더한다 |
| `/records/me/reading-statistics` | `ROUTES.READING_STATISTICS(year?)` | SC-029 독서 통계 | 스펙 0026. `ROUTE_PREFIX.MY_RECORDS`(`/records/me/`)가 막는다. 질의 `year` 는 고른 연도이고, 가입한 해부터 올해까지에 없으면 올해로 본다. 목록 상태를 컴포넌트에 두는 ADR 0002 의 예외다 |
| `/records/me/meetings/[meetingId]/book-record` | `ROUTES.BOOK_RECORD(meetingId)` | SC-040 책 기록 | 스펙 0026. 같은 접두가 막는다. 내가 참석한 지난 회차가 아니면 없는 페이지다 |
| `/account` | `ROUTES.ACCOUNT` | SC-019 내 정보 | 스펙 0027. `/clubs/` 밖이라 `PROTECTED_ROUTES` 에 따로 더한다 |
| `/account/withdrawal` | `ROUTES.ACCOUNT_WITHDRAWAL` | SC-020 회원 탈퇴 | 스펙 0027. `PROTECTED_ROUTES` 가 막는다 |

로그인이 필요 없는 공개 라우트는 이 표에 넣지 않고 아래 목록에 적는다. 지금은 여덟 개다. 모두 `/clubs/` 밖에 두어 보호 접두에 걸리지 않고, `PROTECTED_ROUTES` 에도 넣지 않는다.

- `/invite/[inviteLinkToken]`(`ROUTES.INVITE(token)`, SC-002 링크로 옴, 스펙 0010): 비로그인 방문자도 열 수 있고, [참여하기] 를 누르면 `returnTo` 를 달아 `/login` 으로 보낸다.
- `/search`(`ROUTES.CLUB_SEARCH`, SC-025 모임 찾기, 스펙 0015 · 0016): 세션이 있으면 인증 조회 E60, 없으면 공개 조회 E48 을 쓴다. E60 이 401 이면 E48 로 바꾼다.
- `/introduction/[clubId]`(`ROUTES.CLUB_INTRODUCTION(clubId)`, SC-026 모임 소개, 스펙 0015): 세션이 있으면 인증 조회 E50, 없으면 공개 조회 E49 를 쓴다.
- `/`(`ROUTES.HOME`, 비로그인은 SC-001 서비스 소개, 로그인은 SC-003 홈, 스펙 0013 · 0028): 세션 마커가 있거나 이 문서의 세션이 `ACTIVE` 면 홈을 `SessionGuard` 로 감싸 열고, 아니면 API 를 부르지 않는 서비스 소개를 보인다(`useIsHomeVisible`). 만료로 끝난 세션은 `/login` 으로 가고, 로그아웃과 탈퇴의 도착지는 `/` 다(ADR 0189).
- `/terms`(`ROUTES.TERMS(termsType?)`, SC-023 약관·정책, 스펙 0028): 세션이 있으면 왼쪽 메뉴가 붙는다.
- `/service-notices`(`ROUTES.SERVICE_NOTICES(params)`, SC-022 서비스 공지, 스펙 0028): 세션이 있으면 왼쪽 메뉴가 붙는다.
- `/inquiries`(`ROUTES.INQUIRIES`, SC-021 문의하기, 스펙 0028): 세션이 있으면 `SessionGuard` 안의 문의하기를, 없으면 문의 메일 안내를 보인다.
- `/team`(`ROUTES.TEAM`, SC-041 팀 소개, 스펙 0028): 세션과 관계없이 같은 화면이고 왼쪽 메뉴가 없다.

찾기, 모임 소개, 초대 링크, 약관, 서비스 공지, 문의하기는 세션 유무를 `useHasSession(hasSessionMarker)` 로 판정한다. 브라우저 문서에서 로그인, 갱신, 로그아웃을 겪었으면 그 상태를 쓰고, 아직 모르면 서버가 준 세션 마커를 쓴다. 위 여섯 화면, `/`, 초대 코드 화면은 브라우저의 뒤로 가기 캐시에서 되살아난 문서에서 열리면 문서를 다시 받는다 (`useReloadOnRestore`, ADR 0152).

## 6. 공유 패키지

| 패키지 | 담는 것 | 쓰는 앱 |
|---|---|---|
| *(없음 — 단일 앱이거나 아직 공유 패키지가 없다)* | - | - |

**앱이 둘 이상 쓰는가**가 `packages/` 로 올리는 유일한 기준이다. 하나만 쓰면 그 앱의 `shared/` 에 둔다.

소비하는 서버 API 는 여기가 아니라 `contracts.md` 다 — 그쪽이 계약 SSOT 다.

## 7. 기술 스택

- React `19.2.3`
- Next.js `16.4.5`
- TypeScript `^5`
- TanStack Query — 서버 상태. 캐시가 SSOT `^5.90.21`
- zod `^4.4.3`
- Tailwind `^4.3.3`
- `tus-js-client` `4.3.1` (MIT) · 모임 이미지 올리기의 TUS 클라이언트 (ADR 0119)
- `heic-to` `1.6.7` (LGPL-3.0) · HEIC 디코더. 2026-12-21 요청자가 쓰기로 정했다. 고지는 `THIRD_PARTY_NOTICES.md` · `public/licenses/` 와 `/terms` 맨 아래 '오픈소스 라이선스' 에 있고, 배포 전 법무 확인은 따로 한다 (ADR 0119)
- 카카오 JavaScript SDK `2.8.5` (Apache-2.0) · CDN 스크립트를 `integrity` 와 함께 공유 팝업이 열릴 때 불러온다. npm 의존성이 아니다 (ADR 0126)
- 모바일 모양 중단점은 768 이고 Tailwind `md` 와 같다. 768 미만이 모바일, 이상이 웹이다. 768 은 디자인이 정하지 않은 임의 결정이고 태블릿은 범위 밖이다 (스펙 0011, 선언 자리는 `context.md` Open questions)
- 응답 봉투는 제공 측 `@DatauApiResponse` 를 그대로 안다 (`code`/`message`/`data`/`errors`)

## 환경변수

| 이름 | 용도 | 값의 위치 | 비고 |
|---|---|---|---|
| `NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY` | 카카오 JavaScript SDK 초기화 키(카카오톡 공유) | 사용자의 `.env.local`. 커밋하지 않고 `.env.development` 에도 넣지 않는다 | 비어 있으면 [카카오톡으로 보내기] 가 링크 복사로 간다. 빌드할 때 번들에 고정되므로 배포 환경은 빌드 단계에 값을 준다. ADR 0127 |

## 규약 예외

규약을 벗어난 자리는 여기에 등재한다 (ADR 0032). 코드의 `CONVENTION-EXCEPTION` 주석과 근거 ADR 이 함께 있어야 예외다.

| 규약 파일·절 | 벗어난 내용 | 근거 ADR |
|---|---|---|
| `conventions/security.md` `## Next.js 서버·클라이언트 데이터 경계` | `NEXT_PUBLIC_` 변수 이름에 `KEY` 를 쓴다(`NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY`, 카카오가 브라우저용으로 발급한 공개 키). 2026-12-21 요청자가 확인해 수용했다. 코드 표기는 `shared/lib/kakao/kakao-share.ts:6` 의 `CONVENTION-EXCEPTION: ADR 0127` 이다 | ADR 0127 |

## 페어 백엔드

이 프론트가 소비하는 백엔드 저장소. `/link-backend` 가 이 절을 통째로 갱신한다(upsert).

| 항목 | 값 |
|---|---|
| 저장소 | `pyeolchim-server` |
| 경로 | `../pyeolchim-server` |
| 게이트웨이 포트 | 9090 |
| 등록일 | 2026-12-19 |

서비스·포트 인벤토리는 복제하지 않는다 — 위 경로의 `claude_docs/project.md` §5 가 SSOT 다.
계약(응답 모양)은 실호출로 판정한다 — DTO 소스는 근거일 뿐, 확정은 실측이다 (`contracts.md`).


## 디자인 소스

이 프론트가 구현 기준으로 삼는 화면설계서. `/link-design` 재실행은 메타를 갱신하고 화면↔노드 행은 라우트 기준으로 upsert 한다 (손으로 넣은 행·추가 소절은 보존).

| 항목 | 값 |
|---|---|
| 도구 | Figma |
| 파일 | `https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2200-54224` |
| 파일 키 | `nZVSgslOQXjK0tnqf5icgQ` |
| 에셋 고정 위치 | `public/design/` |
| 등록일 | 2026-12-20 |

### 화면 ↔ 노드

| 라우트 | 노드 | 비고 |
|---|---|---|
| `/login` | `2415-631` | SC-C02 로그인 · `디자인/SC-C02` · 프레임 1920x1117 · 참조 `login.png` |
| `/login` | `2415-19363` | SC-C02-A01 다른 방법으로 가입됨 알럿 · `디자인/SC-C02-A01` · 프레임 1920x1117 · 참조 `login-alert.png` (스펙 0007, 알럿이 열린 상태로 렌더) |
| `/signup` | `2415-19424` | SC-C06 회원가입 · `디자인/SC-C06` · 프레임 1920x1312 · 참조 `signup.png` |
| `/password-reset` | `2415-19540` | SC-C07 비밀번호 재설정 · `디자인/SC-C07` · 프레임 1920x1029 · 참조 `password-reset.png` (스펙 0008) |
| `/clubs/new` | `2428-952` | SC-004 모임 만들기 · `디자인/SC-004` · 프레임 1920x2646 · 참조 `club-create.png` · M `2437-1647` 375x2968 (스펙 0009, 라우트 확정 `ROUTES.CLUB_REGISTER`) |
| `/clubs/new` | `2653-30890` | SC-004 모임 형태 묶음(웹) · 프레임 1920x2646 · `디자인/SC-004` 안의 `web-field-group-1` 인스턴스(묶음 920 · 116) · 참조 `club-create.png` 안의 같은 자리 (스펙 0011, 정기 · 한 번 모임 고르기) |
| `/clubs/new` | `2653-30924` | SC-004 모임 형태 묶음(모바일) · 프레임 375x2968 · `디자인/SC-004 · 모바일` 안의 `field-group`(묶음 335 · 134) · 참조 `club-create__mobile.png` 안의 같은 자리, 모바일 프레임은 `2437-1647` (스펙 0011) |
| `/clubs/new` | `2495-9638` | SC-017-P01 모임 이미지 고르기 [기본 이미지] 탭 · `디자인/SC-017-P01` · 대조 1920x1068(Figma 프레임의 위쪽을 자름, 팝업은 화면 세로 가운데, 12_design_spec K34) · 참조 `club-image-picker.png` (스펙 0009, 라우트 확정, 커버 팝업이 열린 상태로 렌더) |
| `/clubs/new` | `2495-9758` | SC-017-P01 [올리기] 자르기 · `디자인/SC-017-P01 · 자르기` · 대조 1920x1068(Figma 프레임의 위쪽을 자름, K34) · 참조 `club-image-crop.png` (스펙 0009, 라우트 확정, 커버 팝업 자르기 상태로 렌더) |
| `/clubs/[clubId]` | `2461-3046` | SC-004-P01 초대 링크 · 코드 공유 팝업 · `디자인/SC-004-P01` · 대조 1920x1068(Figma 프레임의 위쪽을 자름, 팝업은 화면 세로 가운데, 12_design_spec K34) · 참조 `invite-share.png` (스펙 0010, 라우트 확정 `ROUTES.CLUB_HOME`, 가입 승인을 끈 비공개 모임을 만든 직후 팝업이 열린 상태로 렌더) |
| `/clubs/[clubId]` | `2495-9861` | SC-017-P02 초대 코드 관리 팝업 · `디자인/SC-017-P02` · 대조 1920x1068(Figma 프레임의 위쪽을 자름, K34) · 참조 `invite-code-manage.png` (스펙 0010, 라우트 확정, 공유 팝업의 [코드 관리] 로 연 상태로 렌더) |
| `/clubs/me` | `2417-70068` | SC-027 내 모임 · `디자인/SC-027` · 프레임 1920x696 · 참조 `my-clubs.png` (스펙 0010, 라우트 확정 `ROUTES.MY_CLUBS`) |
| `/clubs/me` | `2417-70194` | SC-027 내 모임 빈 상태 · `디자인/SC-027 · 처음` · 프레임 1920x1024 · 참조 `my-clubs-empty.png` (스펙 0010, 라우트 확정 `ROUTES.MY_CLUBS`) |
| `/clubs/me` | `2417-70312` | SC-027-P01 코드로 참여 팝업 · `디자인/SC-027-P01` · 프레임 1920x870(팝업은 화면 세로 가운데, 12_design_spec K50) · 참조 `invite-code-enter.png` (스펙 0010, 라우트 확정 `ROUTES.MY_CLUBS`, 내 모임에서 팝업을 연 상태로 렌더) |
| `/clubs/me` | `2436-1464` | SC-027 group-card '다음 모임' 줄 · `디자인/SC-027` 안의 줄 · 참조 `my-clubs.png` 안의 같은 자리 (스펙 0011, 정기 일정 줄 아래에 더한다) |
| `/invite/[inviteLinkToken]` | `2533-16526` | SC-002 초대 페이지 · `디자인/SC-002` · 프레임 375x812 · 참조 `invite.png` (스펙 0010, 라우트 확정 `ROUTES.INVITE(token)`. Figma 링크 예시의 `/i/` 짧은 경로와 다른 것은 알려진 차이(K66). 375 보다 넓은 화면은 375 열을 가운데에 두고 양옆 bg/subtle) |
| `/invite/[inviteLinkToken]` | `2533-16575` | SC-002 다음 모임 카드 · `디자인/SC-002` 안의 카드 · 참조 `invite.png` 안의 같은 자리 (스펙 0011, 표지 64x92 · 책 제목 · 저자 · 일시와 지역. 다음 회차가 없으면 0010 의 빈 상자) |
| `/clubs/[clubId]/meetings` | `2469-3107` | SC-007 회차 목록 [예정] · `디자인/SC-007` · 프레임 1920x938 · 참조 `meeting-list.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings` | `2469-3247` | SC-007 준비 중 행 · `디자인/SC-007` 안의 행 · 참조 `meeting-list.png` 안의 같은 자리 (스펙 0018, 0011 K69 가 미룬 행) |
| `/clubs/[clubId]/meetings` | `2469-3281` | SC-007 회차 목록 [지난 회차] · `디자인/SC-007 · 지난 회차` · 프레임 1920x1911 · 참조 `meeting-list-past.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/new` | `2474-3761` | SC-008 회차 만들기 · `디자인/SC-008` · 프레임 1920x1724 · 참조 `meeting-create.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`. 투표 안내 줄은 스펙 0021, 12_design_spec 23-10) |
| `/clubs/[clubId]/meetings/new` | `2480-4401` | SC-008-P01 책 찾기 팝업 · `디자인/SC-008-P01` · 대조 1920x1068(위쪽을 자름, K34) · 참조 `book-search.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/new` | `2480-4492` | SC-008-P01 직접 입력 · `디자인/SC-008-P01 · 직접 입력` · 대조 1920x1068(K34) · 참조 `book-search-manual.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/[meetingId]/edit` | `2477-4450` | SC-008-A01 회차 취소 알럿 · `디자인/SC-008-A01` · 대조 1920x1068(K34, 알럿은 세로 가운데 K83) · 참조 `meeting-cancel-alert.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/[meetingId]/edit` | `2477-4183` | SC-008 회차 준비 · `디자인/SC-008 · 준비 중` · 프레임 1920x1794 · 참조 `meeting-prepare.png` (스펙 0018, 준비 중 회차를 모임 관리자가 연 상태로 렌더. 라우트 확정 — 이름 판정 `02_naming_verdict.md`, 12_design_spec 20절) |
| `/clubs/[clubId]/meetings/[meetingId]/edit` | `2477-4395` | SC-008-A02 준비 중 회차 지우기 알럿 · `디자인/SC-008-A02` · 프레임 1920x1794 · 참조 `meeting-prepare-delete-alert.png` (스펙 0018, 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 라우트 확정 — 이름 판정 `02_naming_verdict.md`, 12_design_spec K245) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2481-4823` | SC-009 회차 상세 · `디자인/SC-009` · 프레임 1920x1500 · 참조 `meeting-detail.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2484-6038` | SC-009 응답 마감 · `디자인/SC-009 · 응답 마감` · 프레임 1920x1733 · 참조 `meeting-detail-closed.png` (스펙 0012) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2484-5345` | SC-009 시작 뒤 · `디자인/SC-009 · 끝남` · 프레임 1920x1761 · 참조 `meeting-detail-ended.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`. 기록 영역은 스펙 0019, 12_design_spec 21절. 사진 줄은 스펙 0022, 12_design_spec 24-9. [회차 노트 보기] 는 스펙 0023, 12_design_spec 25-7) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2484-5581` | SC-009 취소됨 · `디자인/SC-009 · 취소됨` · 프레임 1920x1615 · 참조 `meeting-detail-canceled.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2484-5795` | SC-009 준비 중 · `디자인/SC-009 · 준비 중` · 프레임 1920x1440 · 참조 `meeting-detail-preparing.png` (스펙 0018, 모임 관리자 계정으로 렌더. 안내 · 참석 현황 · 기록 구역은 12_design_spec D38) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2534-16580` | SC-010 회차 상세 모바일 · `디자인/SC-010` · 프레임 375x812 · 참조 `meeting-detail__mobile.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`) |
| `/clubs/[clubId]/meetings/[meetingId]` | `2534-16682` | SC-010 시작 뒤 모바일 · `디자인/SC-010 · 끝남` · 프레임 375x812 · 참조 `meeting-detail-ended__mobile.png` (스펙 0011, 라우트 확정 — 이름 판정 `02_naming_verdict.md`. 기록 영역은 스펙 0019, 12_design_spec 21절. [회차 노트 보기] 는 스펙 0023, 12_design_spec 25-7) |
| `/` | `2380-108388` | SC-003 홈 [목록] · `디자인/SC-003` · 프레임 1920x2462 · 참조 `home.png` (스펙 0013) |
| `/` | `2387-109091` | SC-003 홈 [달력] · `디자인/SC-003 · 달력` · 프레임 1920x2495 · 참조 `home-calendar.png` (스펙 0013, 배너는 목록 프레임의 것으로 고정, 12_design_spec K111) |
| `/` | `2387-109522` | SC-003 달력의 흐린 점(준비 중 회차) · `디자인/SC-003 · 달력` 안의 점 · 참조 `home-calendar.png` 안의 같은 자리 (스펙 0018, 모임 관리자에게만, 12_design_spec K238) |
| `/` | `2408-110220` | SC-003 홈 처음 · `디자인/SC-003 · 처음` · 프레임 1920x2093 · 참조 `home-empty.png` (스펙 0013, 참여한 모임이 없는 계정으로 렌더) |
| `/clubs/[clubId]` | `2456-2786` | SC-006 모임 홈(모임 관리자) · `디자인/SC-006` · 프레임 1920x2186 · 참조 `club-home.png` (스펙 0013. 기록 영역은 스펙 0019, 12_design_spec 21절. 고정 공지는 스펙 0020, 12_design_spec 22-9. 진행 중인 투표는 스펙 0021, 12_design_spec 23-9. 최근 사진은 스펙 0022, 12_design_spec 24-8) |
| `/clubs/[clubId]` | `2461-2776` | SC-006 모임 홈(막 만든 모임) · `디자인/SC-006 · 처음` · 프레임 1920x1942 · 참조 `club-home-empty.png` (스펙 0013, 시작 안내 카드는 두지 않음) |
| `/clubs/[clubId]` | `2664-97122` | SC-006 모임 홈(모임원) · `디자인/SC-006 · 모임원` · 프레임 1920x2116 · 참조 `club-home-member.png` (스펙 0013. 기록 영역은 스펙 0019, 12_design_spec 21절. 고정 공지는 스펙 0020, 12_design_spec 22-9. 진행 중인 투표는 스펙 0021, 12_design_spec 23-9. 최근 사진은 스펙 0022, 12_design_spec 24-8) |
| `/notifications` | `2415-19614` | SC-005 알림 · `디자인/SC-005` · 프레임 1920x1138 · 참조 `notification.png` (스펙 0014, 라우트 확정 `ROUTES.NOTIFICATIONS`. 빈 상태 · 모바일 웹 프레임 없음, 12_design_spec 16절) |
| `/search` | `2411-931` | SC-025 찾기 · `디자인/SC-025` · 프레임 1920x1101 · 참조 `club-search.png` (스펙 0015, 라우트 확정 `ROUTES.CLUB_SEARCH` — 이름 판정 `02_naming_verdict.md` `## 0015`. 결과 없음 · 모바일 웹 프레임 없음, 12_design_spec 17절) |
| `/introduction/[clubId]` | `2417-662` | SC-026 모임 소개(신청 전) · `디자인/SC-026` · 프레임 1920x1815 · 참조 `club-intro.png` (스펙 0015, 라우트 확정 `ROUTES.CLUB_INTRODUCTION(clubId)` — 이름 판정 N3. 헤더 '찾기' 가 선택 모양, 12_design_spec K177) |
| `/introduction/[clubId]` | `2417-68647` | SC-026 모임 소개(신청함) · `디자인/SC-026 · 신청함` · 프레임 1920x1815 · 참조 `club-intro-requested.png` (스펙 0015, 라우트 확정 `ROUTES.CLUB_INTRODUCTION(clubId)`) |
| `/introduction/[clubId]` | `2417-68947` | SC-026 모임 소개(끝난 모임) · `디자인/SC-026 · 끝난 모임` · 프레임 1920x1119 · 참조 `club-intro-ended.png` (스펙 0015, 라우트 확정 `ROUTES.CLUB_INTRODUCTION(clubId)`) |
| `/introduction/[clubId]` | `2417-68486` | SC-026-P01 참여 신청 팝업 · `디자인/SC-026-P01` · 대조 1920x1068(Figma 프레임의 위쪽을 자름, 팝업은 화면 세로 가운데, 12_design_spec K34 · K161) · 참조 `join-request.png` (스펙 0015, 라우트 확정 `ROUTES.CLUB_INTRODUCTION(clubId)`, 팝업이 열린 상태로 렌더) |
| `/introduction/[clubId]` | `2417-68793` | SC-026-A01 신청 취소 알럿 · `디자인/SC-026-A01` · 대조 1920x1068(Figma 프레임의 위쪽을 자름, 알럿은 화면 세로 가운데, 12_design_spec K160) · 참조 `join-request-cancel-alert.png` (스펙 0015, 라우트 확정 `ROUTES.CLUB_INTRODUCTION(clubId)`, 알럿이 열린 상태로 렌더) |
| `/clubs/[clubId]/members` | `2491-7057` | SC-015 모임원(모임장으로 볼 때) · `디자인/SC-015` · 프레임 1920x1541 · 참조 `club-member.png` (스펙 0015 · 0016, 라우트 확정 `ROUTES.CLUB_MEMBERS(clubId)`. 참여 신청 영역은 0015, 모임원 표 · 더 보기 · 접힌 '내보낸 사람' 은 0016. 이 대조에서 모임 탭은 0016 의 셋이다, 12_design_spec K184. 0017 부터 모임 관리자에게 '설정' 탭이 더 보인다) |
| `/clubs/[clubId]/members` | `2491-7376` | SC-015 내보낸 사람 펼침 · `디자인/SC-015 · 내보낸 사람` · 프레임 1920x1630 · 참조 `club-member-removed.png` (스펙 0016, '내보낸 사람' 묶음을 편 상태로 렌더) |
| `/clubs/[clubId]/members` | `2491-7703` | SC-015-A01 모임원 내보내기 알럿 · `디자인/SC-015-A01` · 프레임 1920x1541 · 참조 `club-member-remove-alert.png` (스펙 0016, 알럿이 열린 상태를 `--screen-height=1080` 으로 렌더, 알럿은 화면 세로 가운데, 12_design_spec K192) |
| `/clubs/[clubId]/members` | `2491-7749` | SC-015-A02 모임장 넘기기 알럿 · `디자인/SC-015-A02` · 프레임 1920x1541 · 참조 `club-leader-transfer-alert.png` (스펙 0016, 알럿이 열린 상태를 `--screen-height=1080` 으로 렌더, 12_design_spec K192) |
| `/clubs/me` | `2417-70408` | SC-027 내 모임 [신청 중] 탭 · `디자인/SC-027 · 신청 중` · 프레임 1920x696 · 참조 `my-clubs-requested.png` (스펙 0015, 라우트 확정 `ROUTES.MY_CLUBS`) |
| `/clubs/me` | `2440-1612` | SC-027 모임 관리자 카드의 '신청 {n}' 배지 · `디자인/SC-027` 안의 카드 · 참조 `my-clubs.png` 안의 같은 자리 (스펙 0015, 0010 K56 이 미룬 배지) |
| `/invite/[inviteLinkToken]` | `2533-16582` | SC-002 초대 페이지 승인 대기 · `디자인/SC-002 · 승인 대기` · 프레임 375x812 · 참조 `invite-pending.png` (스펙 0015, 라우트 확정 `ROUTES.INVITE(token)`. 안내 상자 아래 가운데에 [신청 취소] 를 더한다, 12_design_spec D15) |
| `/` | `2382-1376` | SC-003 '이번 주 모집 중인 모임' 영역 · `디자인/SC-003` 안의 영역 · 참조 `home.png` 안의 같은 자리 (스펙 0015, 0013 이 미룬 영역) |
| `/` | `2387-108617` | SC-003 배너 버튼 줄([모임 찾기] [모임 만들기]) · `디자인/SC-003` 안의 줄 · 참조 `home.png` 안의 같은 자리 (스펙 0015, 0013 K112 를 되돌림) |
| `/clubs/[clubId]` | `2461-3079` | SC-004-P01 찾기 안내 상자 · `디자인/SC-004-P01` 안의 상자 · 참조 `invite-share.png` 안의 같은 자리 (스펙 0015, 공개 모임에만. 0010 K44 를 되돌림) |
| `/clubs/[clubId]/settings` | `2493-8081` | SC-017 모임 설정(모임장) · `디자인/SC-017` · 프레임 1920x2468 · 참조 `club-settings.png` (스펙 0017. 소개 · 만나는 방식 칸은 시안에 없음, 12_design_spec 19절) |
| `/clubs/[clubId]/settings` | `2493-8584` | SC-017 모임 설정(부모임장) · `디자인/SC-017 · 부모임장` · 프레임 1920x2097 · 참조 `club-settings-sub-leader.png` (스펙 0017) |
| `/clubs/[clubId]/settings` | `2493-8817` | SC-017-A01 모임 삭제 알럿 · `디자인/SC-017-A01` · 프레임 1920x2468 · 참조 `club-settings-remove-alert.png` (스펙 0017, 모임장 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2493-8892` | SC-017-A02 비공개로 바꾸기 알럿 · `디자인/SC-017-A02` · 프레임 1920x2468 · 참조 `club-settings-private-alert.png` (스펙 0017, 모임장, 기다리는 신청 2건 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2493-8967` | SC-017-A03 모임 끝내기 알럿 · `디자인/SC-017-A03` · 프레임 1920x2468 · 참조 `club-settings-close-alert.png` (스펙 0017, 모임장 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2493-9042` | SC-017-A04 초대 링크 새로 만들기 알럿 · `디자인/SC-017-A04` · 프레임 1920x2468 · 참조 `club-settings-invite-link-alert.png` (스펙 0017, 모임장 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2493-9117` | SC-017-A05 채팅 끄기 알럿 · `디자인/SC-017-A05` · 프레임 1920x2468 · 참조 `club-settings-chat-off-alert.png` (스펙 0017, 모임장 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2493-9192` | SC-017-A06 정기 일정 끝내기 알럿 · `디자인/SC-017-A06` · 프레임 1920x2468 · 참조 `club-settings-schedule-end-alert.png` (스펙 0017, 모임장 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2493-9267` | SC-017-A07 모임 나가기 알럿 · `디자인/SC-017-A07` · 프레임 1920x2097 · 참조 `club-settings-leave-alert.png` (스펙 0017, 부모임장 상태에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K230) |
| `/clubs/[clubId]/settings` | `2495-9638` | SC-017-P01 모임 이미지 고르기 [기본 이미지] 탭 · `디자인/SC-017-P01` · 대조 1920x1068(K34) · 참조 `club-image-picker.png` (스펙 0017, 설정에서 커버 [바꾸기] 로 연 상태로 렌더. [사진첩에서] 탭은 스펙 0022, 12_design_spec 24-10) |
| `/clubs/[clubId]/settings` | `2495-9758` | SC-017-P01 [올리기] 자르기 · `디자인/SC-017-P01 · 자르기` · 대조 1920x1068(K34) · 참조 `club-image-crop.png` (스펙 0017, 설정에서 연 팝업의 자르기 상태로 렌더. [사진첩에서] 탭은 스펙 0022, 12_design_spec 24-10) |
| `/clubs/[clubId]` | `2514-13901` | SC-006 모임 홈(끝난 모임) · `디자인/SC-006 · 끝난 모임` · 프레임 1920x1703 · 참조 `club-home-ended.png` (스펙 0017, 12_design_spec 19-7. 고정 공지는 스펙 0020, 12_design_spec 22-9. 최근 사진은 스펙 0022, 12_design_spec 24-8) |
| `/clubs/[clubId]/records/[recordId]/edit` | `2485-6066` | SC-011 발제 고치기 · `디자인/SC-011` · 프레임 1920x1461 · 참조 `record-edit.png` (스펙 0019, 라우트 확정 `ROUTES.RECORD_UPDATE`, 작성자 계정, 답이 달린 질문 셋, 12_design_spec 21절) |
| `/clubs/[clubId]/meetings/[meetingId]/records/new` | `2499-10086` | SC-011 처음 쓰기(발제) · `디자인/SC-011 · 처음 쓰기` · 프레임 1920x1281 · 참조 `record-create.png` (스펙 0019, 라우트 확정 `ROUTES.RECORD_REGISTER`, 두 종류를 모두 쓸 수 있는 계정) |
| `/clubs/[clubId]/meetings/[meetingId]/records/new` | `2647-25811` | SC-011 처음 쓰기(후기) · `디자인/SC-011 · 처음 쓰기 · 후기` · 프레임 1920x1038 · 참조 `record-create-review.png` · M `2535-16725` 375x812 (스펙 0019, 라우트 확정 `ROUTES.RECORD_REGISTER`, 모바일은 `디자인/SC-012`. [서식 넣기] 는 12_design_spec K257) |
| `/clubs/[clubId]/records/[recordId]` | `2487-6202` | SC-013 기록 상세(발제) · `디자인/SC-013` · 프레임 1920x2136 · 참조 `record-detail.png` (스펙 0019, 라우트 확정 `ROUTES.RECORD`, 답을 쓴 모임원 계정. 375 는 웹 시안이 없어 `디자인/SC-013 · 앱` 을 배치 참고로 씀) |
| `/clubs/[clubId]/records/[recordId]` | `2487-6728` | SC-013-A01 기록 삭제 알럿 · `디자인/SC-013-A01` · 프레임 1920x2136 · 참조 `record-delete-alert.png` (스펙 0019, 라우트 확정 `ROUTES.RECORD`, 작성자 계정에서 알럿이 열린 화면을 `--screen-height=1080` 으로 렌더, 12_design_spec K281) |
| `/clubs/[clubId]/announcements` | `2492-7945` | SC-016 공지 · `디자인/SC-016` · 프레임 1920x1395 · 참조 `club-notice.png` (스펙 0020, 라우트 확정 `ROUTES.CLUB_ANNOUNCEMENTS`, 모임장 계정에서 [공지 쓰기] 를 펼친 상태로 렌더, 12_design_spec 22절) |
| `/clubs/[clubId]/bookshelf` | `2490-6666` | SC-014 책장(표지) · `디자인/SC-014` · 프레임 1920x1441 · 참조 `bookshelf.png` (스펙 0020, 라우트 확정 `ROUTES.BOOKSHELF`. '회차 노트 보기 ›' 는 스펙 0023, 12_design_spec 25-8) |
| `/clubs/[clubId]/bookshelf` | `2490-6883` | SC-014 책장(목록) · `디자인/SC-014 · 목록` · 프레임 1920x1508 · 참조 `bookshelf-list.png` (스펙 0020, 라우트 확정 `ROUTES.BOOKSHELF`, [목록] 을 고른 상태로 렌더. '회차 노트 보기 ›' 는 스펙 0023, 12_design_spec 25-8) |
| `/clubs/[clubId]/votes` | `2506-10723` | SC-031 투표 목록, 프레임 1920x940, 참조 `vote-list.png` |
| `/clubs/[clubId]/votes` | `2506-10886` | SC-031 처음, 프레임 1920x1130, 참조 `vote-list-empty.png` |
| `/clubs/[clubId]/votes` | `2506-11053` | SC-031-P01 투표 만들기, 프레임 1920x940, 참조 `vote-create.png` |
| `/clubs/[clubId]/votes` | `2528-16332` | SC-031-P01 후보 없음, 프레임 1920x940, 참조 `vote-create-empty.png` |
| `/clubs/[clubId]/votes/[voteId]` | `2507-11097` | SC-028 투표 상세, 프레임 1920x1452, 참조 `vote-detail.png` |
| `/clubs/[clubId]/votes/[voteId]` | `2507-11292` | SC-028 마감, 프레임 1920x1513, 참조 `vote-detail-closed.png` |
| `/clubs/[clubId]/votes/[voteId]` | `2507-11475` | SC-028 처음, 프레임 1920x1201, 참조 `vote-detail-empty.png` |
| `/clubs/[clubId]/votes/[voteId]` | `2508-11582` | SC-028-A01 투표 마감 알럿, 프레임 1920x1452, `--screen-height=1080`, 참조 `vote-close-alert.png` |
| `/clubs/[clubId]/votes/[voteId]` | `2508-11451` | SC-028-P01 후보 올리기, 프레임 1920x1452, `--screen-height=1071`, 참조 `vote-candidate-create.png` |
| `/clubs/[clubId]/photos` | `2511-12482` | SC-037 사진첩, 프레임 1920x1572, 참조 `photo-album.png` |
| `/clubs/[clubId]/photos` | `2511-12649` | SC-037 처음, 프레임 1920x1011, 참조 `photo-album-empty.png` |
| `/clubs/[clubId]/photos` | `2512-12687` | SC-037-P01 사진 올리기, 프레임 1920x1550, `--screen-height=1109`, 참조 `photo-upload.png` |
| `/clubs/[clubId]/photos` | `2512-12766` | SC-038 사진 보기, 프레임 1920x1080, 참조 `photo-view.png` |
| `/clubs/[clubId]/photos` | `2512-12830` | SC-038-A01 사진 지우기 알럿, 프레임 1920x1080, 참조 `photo-delete-alert.png` |
| `/clubs/[clubId]/meetings/[meetingId]/note` | `2513-13029` | SC-039 회차 노트, 프레임 1920x2437, 참조 `meeting-note.png` (스펙 0023, 모임장 계정, 12_design_spec 25절. 375 는 웹 시안이 없어 `디자인/SC-039 · 앱` 을 배치 참고로 씀) |
| `/clubs/[clubId]/meetings/[meetingId]/note` | `2513-13272` | SC-039 처음, 프레임 1920x1224, 참조 `meeting-note-empty.png` (스펙 0023, 참석한 모임장 계정) |
| `/clubs/[clubId]/chat` | `2510-11789` | SC-030 모임 채팅, 프레임 1920x1385, 참조 `chat.png` (스펙 0024, 모임장 계정, 12_design_spec 26절. 375 는 웹 시안이 없어 `디자인/SC-030 · 앱` 을 배치 참고로 씀) |
| `/clubs/[clubId]/chat` | `2510-12137` | SC-030 처음, 프레임 1920x1385, 참조 `chat-empty.png` (스펙 0024, 메시지가 없는 상태) |
| `/clubs/[clubId]/chat` | `2510-12343` | SC-030 나감, 프레임 1920x1385, 참조 `chat-left.png` (스펙 0024, 채팅방에서 나간 상태) |
| `/clubs/[clubId]/chat` | `2510-12593` | SC-030-A01 채팅방 나가기 알럿, 프레임 1920x1385, `--screen-height=1080`, 참조 `chat-leave-alert.png` (스펙 0024) |
| `/clubs/[clubId]/chat` | `2487-6640` | SC-013-P01 메시지 신고, 프레임 1920x2136, `--screen-height=1064`, 참조 `chat-message-report.png` (스펙 0024, 뒤 화면이 기록 상세라 팝업 상자끼리 대조, 12_design_spec 26-9) |
| `/clubs/[clubId]/manager-chat` | `2514-13287` | SC-042 관리자 톡방, 프레임 1920x1385, 참조 `manager-chat.png` (스펙 0025, 라우트 확정 `ROUTES.MANAGER_CHAT(clubId)`, 모임장 계정, 12_design_spec 27절. 375 는 웹 시안이 없어 `디자인/SC-042 · 앱` 을 배치 참고로 씀) |
| `/clubs/[clubId]/manager-chat` | `2514-13611` | SC-042 처음, 프레임 1920x1385, 참조 `manager-chat-empty.png` (스펙 0025, 라우트 확정 `ROUTES.MANAGER_CHAT(clubId)`, 부모임장도 메시지도 없는 모임장 계정) |
| `/records/me` | `2496-10239` | SC-018 내 기록, 프레임 1920x1145, 참조 `my-records.png` (스펙 0026, 12_design_spec 28절. 375 는 웹 시안이 없어 `디자인/SC-018 · 앱` 을 배치 참고로 씀) |
| `/records/me/reading-statistics` | `2503-10488` | SC-029 독서 통계, 프레임 1920x1407, 참조 `reading-stats.png` (스펙 0026, 올해를 고른 상태, 막대 높이는 12_design_spec D68) |
| `/records/me/meetings/[meetingId]/book-record` | `2504-10576` | SC-040 책 기록, 프레임 1920x1815, 참조 `book-record.png` (스펙 0026, 두 번 읽은 책, 12_design_spec 28-7) |
| `/clubs/[clubId]/records/[recordId]` | `2487-7074` | SC-013 읽기 전용, 프레임 1920x587, 참조 `record-detail-readonly.png` (스펙 0026, 모임을 나간 작성자 계정, 12_design_spec 28-8) |
| `/account` | `2496-10453` | SC-019 내 정보, 프레임 1920x1682, 참조 `account-settings.png` (스펙 0027, 사진 없는 카카오 가입 계정, 12_design_spec 29-1. 375 는 웹 시안이 없어 `디자인/SC-019 · 앱` 을 배치 참고로 씀) |
| `/account/withdrawal` | `2502-10163` | SC-020 회원 탈퇴, 프레임 1920x1136, 참조 `account-withdrawal.png` (스펙 0027, 모임장인 모임이 하나이고 체크하지 않은 상태, 12_design_spec 29-1. 375 는 웹 시안이 없어 `디자인/SC-020 · 앱` 을 배치 참고로 씀) |
| `/` | `2037-1871` | SC-001 서비스 소개(비로그인) · `화면 원본` 페이지의 와이어프레임 `화면/SC-001` · 프레임 1440x1504 · 참조 `service-intro-wireframe.png` (스펙 0028, 디자인 시안이 없어 칸 순서와 내용만 대조, 12_design_spec 30-5) |
| `/inquiries` | `2502-10261` | SC-021 문의하기 · `디자인/SC-021` · 프레임 1920x1341 · 참조 `inquiry.png` (스펙 0028, 새 문의를 펼친 상태, 12_design_spec 30-7) |
| `/service-notices` | `2502-10406` | SC-022 서비스 공지 · `디자인/SC-022` · 프레임 1920x1011 · 참조 `service-notice.png` (스펙 0028, 첫 공지를 펼친 상태, 12_design_spec 30-8) |
| `/terms` | `2502-10566` | SC-023 약관·정책 · `디자인/SC-023` · 프레임 1920x1012 · 참조 `terms.png` (스펙 0028, 12_design_spec 30-6) |
| `/team` | `2504-10801` | SC-041 팀 소개 · `디자인/SC-041` · 프레임 1920x1069 · 참조 `team.png` (스펙 0028, 12_design_spec 30-9) |
| `/` | `2665-29743` | SC-003 홈의 공지 띠 · `디자인/SC-003 · 처음` 안의 띠 · 프레임 1920x2093 · 참조 `home-empty.png` 안의 같은 자리 (스펙 0028, 12_design_spec 30-8) |
| `/clubs/[clubId]` | `2456-2794` | SC-006 '관리자 톡방 새 메시지 {n}' 줄 · `디자인/SC-006` 안의 줄 · 프레임 1920x2186 · 참조 `club-home.png` 안의 같은 자리 (스펙 0025, 모임 관리자에게 안 읽은 메시지가 있을 때만, 12_design_spec 27-9) |

### 공통 요소 ↔ 노드

라우트가 아니라 컴포넌트라서 위 표(`design-check` 가 라우트로 읽는 표)에 넣지 않는다.

| 요소 | 노드 | 비고 |
|---|---|---|
| 헤더 | `2424:880` | 컴포넌트 `header`. 로그인 전·후 |
| 푸터 | `2424:891` | 컴포넌트 `footer` |
| 모바일 헤더 | `2437:1799` | `디자인/SC-004 · 모바일` 안의 프레임. 375 폭 (슬라이스 0009) |
| 모바일 푸터 | `2437:1893` | `디자인/SC-004 · 모바일` 안의 프레임. 375 폭 (슬라이스 0009) |

토스트·연결 끊김 띠·없는 페이지는 Figma 에 프레임이 없다. 토큰 안에서 임의로 정했다 (슬라이스 0006, 스펙 `0006-email-signup-login`).
홈(`/`)과 모임 홈(`/clubs/[clubId]`)은 스펙 0013 에서 프레임이 생겨 위 화면 ↔ 노드 표에 등록했다.
홈과 모임 홈의 보기 화면 실패(SC-C12)와 자리 표시(SC-C11)도 프레임이 없어 토큰 안에서 정했다 (스펙 0013).


### 공통 컴포넌트 ↔ 노드

`components/common/` 의 Figma 매핑이다. `link-component` 가 행을 더하고 `code-connect-check` 가 이 등록을 본다. 슬라이스 0009 에서 더했다. 노드가 `-` 인 행은 Code Connect 매핑이 없는 공통 컴포넌트다.

| 컴포넌트 | 노드 | 비고 |
|---|---|---|
| `ChoiceCard` | `2436-1534` | Code Connect `components/common/choice-card-group/choice-card.figma.ts` |
| `ChipGroup` | `2423-817` | Code Connect `components/common/chip-group/chip-group.figma.ts` |
| `SettingCard` | `2653-31267` | Code Connect `components/common/setting-card/setting-card.figma.ts` |
| `SettingRow` | `2653-31223` | Code Connect `components/common/setting-card/setting-row.figma.ts` |
| `ImageOption` | `2495-9626` | Code Connect `components/common/image-option/image-option.figma.ts`. 모임 이미지 고르기의 기본 이미지 격자와 [사진첩에서] 격자가 쓴다. 그림을 받기 전이거나 받지 못하면 `src` 에 null 을 주어 빈 칸으로 둔다(스펙 0022) |
| `SocialButton` | `2463-2909` | Code Connect `components/common/social-button/social-button.figma.ts`. 로그인 · 초대 공유 팝업 · 회차 옆 패널이 쓴다(스펙 0011) |
| `ClubMemberRoleBadge` | `2424-772` | Code Connect `components/common/club-member-role-badge/club-member-role-badge.figma.ts` |
| `SectionEmpty` | `2461-2773` | Code Connect `components/common/section-empty/section-empty.figma.ts`. 스펙 0013. 투표 화면은 큰 변형 `variant="large"` 를 쓴다(스펙 0021, 12_design_spec K321). 사진첩의 처음 화면도 큰 변형을 쓴다(스펙 0022, 12_design_spec K341) |
| `ClubSearchCard` | `2456-2666` | Code Connect `components/common/club-search-card/club-search-card.figma.ts`. 찾기 · 홈 추천이 쓴다(스펙 0015) |
| `SearchField` | `2446-2718` | Code Connect `components/common/search-field/search-field.figma.ts`. 찾기 · 책장이 쓴다(스펙 0020) |
| `ViewTypeGroup` | `2446-2366` | Code Connect `components/common/view-type-group/view-type-group.figma.ts`. 홈의 다가오는 모임 · 책장이 쓴다(스펙 0020) |
| `DtField` | `-` | 날짜 칸 `components/common/dt-field/dt-field.tsx`(트리거 `DtTrigger` 포함). 모양은 `components/ui/select.tsx` 의 트리거와 같다. 회차 폼에서 옮겼고 투표 만들기의 마감 칸이 함께 쓴다(스펙 0021) |
| `TmSelect` | `-` | 시각 칸 `components/common/tm-select/tm-select.tsx`. 회차 폼에서 옮겼고 투표 만들기의 마감 칸이 함께 쓴다(스펙 0021) |
| `UnreadCountBadge` | `-` | 안 읽은 수 배지 `components/common/unread-count-badge/unread-count-badge.tsx`. 디자인 노드는 count-badge `2540-17216` 이다. 모임 탭·내 모임 카드·홈의 내 모임 카드가 쓴다(스펙 0024, 12_design_spec 26-10). 수를 더하지 않고 채팅방마다의 수 목록 `unreadCountList` 로 받는다(스펙 0025) |
| `ReportDialog` | `-` | 신고 팝업 `components/common/report-dialog/report-dialog.tsx`. 디자인 노드는 modal `2487-6700`·modal-header `2480-4397`·radio `2423-803` 이다. 제목·사유 목록·글자 수 상한을 밖에서 받고 채팅의 메시지 신고가 쓴다(스펙 0024, 12_design_spec 26-9) |
| `SettingSectionCard` | `-` | 제목이 있는 설정 카드 `components/common/setting-section-card/setting-section-card.tsx`. 디자인 노드는 settings-card `2496-10590` 이고 화면 안의 프레임이라 Figma 컴포넌트 정의가 없다. 모임 설정과 내 정보가 쓴다. `SettingCard` 와는 다른 컴포넌트다(스펙 0027, 12_design_spec 29-3) |
| `SettingSectionRow` | `2493-8075` | Code Connect `components/common/setting-section-card/setting-section-row.figma.ts` · 설정 카드의 줄 `components/common/setting-section-card/setting-section-row.tsx`. 디자인 노드는 setting-row `2493-8075` 이다(스펙 0027) |
| `ProfileAvatar` | `-` | 사진 또는 첫 글자 원 `components/common/profile-avatar/profile-avatar.tsx`. 디자인 노드는 avatar `2496-10594` 이고 화면 안의 프레임이라 Figma 컴포넌트 정의가 없다. 헤더와 내 정보가 쓴다(스펙 0027) |
| `SideMenu` | `-` | 왼쪽 메뉴 `components/common/side-menu/side-menu.tsx`. 디자인 노드는 side-menu-item `2496-10238` 이다(스펙 0027) |
| `SideMenuItem` | `2496-10238` | Code Connect `components/common/side-menu/side-menu-item.figma.ts` · 왼쪽 메뉴의 줄 `components/common/side-menu/side-menu-item.tsx`. 디자인 노드는 side-menu-item `2496-10238` 이다(스펙 0027) |
| `ExpandableRow` | `2492-7944` | Code Connect `components/common/expandable-row/expandable-row.figma.ts`. 펼치는 줄. 모임 공지 · 문의 · 서비스 공지가 쓴다. 문의와 서비스 공지는 `variant="badgeTop"` 이고, 줄의 선은 부모가 그린다(스펙 0028) |
| `Pagination` | `2446-2750` | Code Connect `components/common/pagination/pagination.figma.ts`. 쪽 번호. 찾기와 서비스 공지가 쓴다. 서비스 공지는 `align="start"` 다(스펙 0028) |
| `SideMenuFrame` | `-` | 제목과 왼쪽 메뉴의 화면 틀 `components/common/side-menu/side-menu-frame.tsx`. 내 정보 · 약관 · 서비스 공지 · 문의가 쓴다. `hasSession` 이 참이면 `SideMenu` 를 그리고 세션 조회를 실행한다(스펙 0028) |
| `ServiceNoticeBody` | `-` | 서비스 공지의 본문 `components/common/service-notice-body/service-notice-body.tsx`. 굵게와 `https:` 링크만 그린다(BE ADR 0188, 스펙 0028) |

규격(토큰·간격·타이포·상태 변형)은 **복제하지 않는다** — 위 소스가 SSOT 다.
추출은 메인/오케스트레이터 단계에서 하고 **확정 텍스트로 하달한다** (로스터 서브에이전트는
도구 목록이 고정이라 MCP 를 못 부른다 — ADR 0021). 에셋만 예외로 `public/design/` 에
**바이트 고정**한다 — 피그마 에셋 URL 은 만료된다(실측 7일).

