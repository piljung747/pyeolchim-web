# 공개 계약

부모 인덱스: `AGENTS.md` 문서 인덱스

**이 저장소가 남에게 약속한 것, 그리고 남에게서 약속받은 것**을 기록한다.

## 왜 필요한가

응답 DTO의 필드명은 곧 **JSON 키**다. 바꾸면 그걸 읽는 쪽이 조용히 깨진다. 즉 예외도, 로그도, 실패한 테스트도 없다. **제공 측 테스트는 전부 통과한다.** 소비자가 다른 저장소에 있으면 빌드도 안 깨진다.

실제로 그렇게 됐다. 백엔드에서 `createdAt` → `registerDtm` 개명이 들어갔고, 그 서비스의 테스트 17건이 전부 통과했다. 감사자가 잡았을 때 근거로 삼을 게 없었다 — **누가 이 엔드포인트를 읽는지 적힌 곳이 없었기 때문이다.**

그래서 이 문서가 담는 것은 필드 목록이 아니라 **소비자가 있는가**다.

## 무엇을 적지 않는가

| 적지 않는다 | 이유 |
|---|---|
| 응답 DTO의 전체 필드 목록 | 코드가 SSOT다. 복제하면 반드시 낡고, 낡은 계약서는 없느니만 못하다 |
| 요청 검증 규칙 | 같은 이유. DTO 어노테이션이 SSOT |
| 엔드포인트 전수 | 소비자가 없는 것은 계약이 아니라 그냥 API다 |

**소비자가 있는 것만 적는다.** 표가 짧아야 읽힌다.

## 이 저장소가 제공하는 계약

바꾸면 남이 깨지는 것. 소비자를 아는 만큼 적는다. 모르면 `미확인`으로 두되, 그건 **"없다"가 아니라 "확인 안 했다"**는 뜻이다.

| 엔드포인트 | 소비자 | 확인일 | 비고 |
|---|---|---|---|
| *(없음 — 첫 소비자가 생기면 등록한다)* | - | - | - |

## 이 저장소가 소비하는 계약

남이 바꾸면 내가 깨지는 것.

| 엔드포인트 | 제공자 | 우리가 읽는 필드 | 비고 |
|---|---|---|---|
| `/v1/auth/email-verifications` | pyeolchim-server `auth-service` | `data.expiresInSeconds`, `data.resendAvailableInSeconds`, 실패 `code`, 100005 실패의 `data.resendAvailableInSeconds` | POST. 공개 경로 |
| `/v1/auth/email-verifications/confirm` | pyeolchim-server `auth-service` | 실패 `code` (성공 `data` 는 `null`) | POST. 공개 경로 |
| `/v1/auth/signup` | pyeolchim-server `auth-service` | `data.accessToken`, `data.accessExpiresInSeconds`, 실패 `code`·`errors[].field` | POST. 본문에 `signupReqId`. 리프레시·마커 쿠키를 굽는다 |
| `/v1/auth/login` | pyeolchim-server `auth-service` | `data.accessToken`, `data.accessExpiresInSeconds`, 실패 `code` | POST. 100007 은 401 이므로 리프레시 트리거에서 뺀다 |
| `/v1/auth/refresh` | pyeolchim-server `auth-service` | `data.accessToken`, `data.accessExpiresInSeconds` | POST. 401 응답이 두 쿠키를 지운다 |
| `/v1/auth/logout` | pyeolchim-server `auth-service` | 없음 (성공 여부만) | POST, Bearer 필요 |
| `/v1/auth/social/{provider}/authorization` | pyeolchim-server `auth-service` | `data.authorizationUri` | POST. 공개 경로. 응답이 인가 상태 쿠키를 굽는다 |
| `/v1/auth/social/{provider}/login` | pyeolchim-server `auth-service` | `data.accessToken`, `data.accessExpiresInSeconds`, 실패 `code`, 100014 `data.nickname`, 100015 `data.signupMethod`·`data.email` | POST, `X-Requested-With` 필요. 100014 는 HTTP 200 |
| `/v1/auth/social/signup` | pyeolchim-server `auth-service` | `data.accessToken`, `data.accessExpiresInSeconds`, 실패 `code`·`errors[].field`, 100015 `data` | POST, `X-Requested-With` 필요 |
| `/v1/session/me` | pyeolchim-server `auth-service` | `data.nickname`, `data.userId` | GET, Bearer 필요. `/contract-check` 대상. `userId` 는 계정 ID 를 문자열로 내린 값이고, 앱이 숫자로 바꿔 헤더 아바타 색을 고른다(슬라이스 0012). 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/auth/password-resets/email-verifications` | pyeolchim-server `auth-service` | `data.expiresInSeconds`, `data.resendAvailableInSeconds`, 실패 `code`, 100005 `data.resendAvailableInSeconds`, 100015 `data.signupMethod` | POST. 공개 경로. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/auth/password-resets/email-verifications/confirm` | pyeolchim-server `auth-service` | 실패 `code` (성공 `data` 는 `null`) | POST. 공개 경로. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/auth/password-resets` | pyeolchim-server `auth-service` | 실패 `code`·`errors[].field` (성공 `data` 는 `null`) | POST. 공개 경로. 성공 응답이 두 인증 쿠키를 지운다. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs` | pyeolchim-server `club-service` | `data.clubId`, 실패 `code`·`errors[].field` | POST. 본문에 `clubRegisterReqId` 와 `clubType`(슬라이스 0011 이 고정값에서 폼 값으로 바꿨다). 한 번 모임은 정기 일정을 null 로 보낸다. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}` | pyeolchim-server `club-service` | `data.clubName`, `data.visibility`, `data.memberCount`, `data.representativeImage`, `data.coverImage`, `data.myMemberRole`, `data.clubType`, `data.regularSchedule`(null 가능), `data.maxMemberCount`, `data.leaderNickname`(null 가능), `data.clubClosed`, `data.clubCloseDt`(null 가능), GET 실패 `code` 200003, DELETE 실패 `code` 200014·900005 | GET·DELETE. DELETE 는 E80(모임 삭제, 성공 `data` 는 `null`)이다. `regularSchedule` 부터의 다섯 칸과 E80 은 스펙 0017 이 더했다(실측 전). GET 은 `/contract-check` 대상. `myMemberRole` 은 슬라이스 0010 이 더했고, [초대하기] 표시와 모임원 화면의 줄 메뉴 항목, 관리자 조회(신청 목록 · 내보낸 사람 · 모임 소개)를 부를지를 정하는 데 쓴다. `clubType` 은 슬라이스 0011 이 더했고 회차 목록의 [회차 만들기] 표시에 쓴다. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/me/participation` | pyeolchim-server `club-service` | `data.participatingClubCount`, `data.maxParticipatingClubCount` | GET. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/public/regions` | pyeolchim-server `club-service` | `data[].sidoName`, `data[].sigunguNameList` | GET(E59). 공개 경로. 옛 경로 `/v1/clubs/regions` 를 슬라이스 0015 가 이 경로로 옮겼다. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/regular-schedules/next-dts` | pyeolchim-server `club-service` | `data.nextDtList` | GET. 질의 `repeatType`·`dayOfWeek`·`weekOfMonth`. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/files/tus` | pyeolchim-server `file-service` | 응답 헤더 `Location`, 실패 봉투 `code` | TUS 1.0(POST·HEAD·PATCH). 성공 응답은 봉투가 아니다. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/files/public/{fileId}` | pyeolchim-server `file-service` | 이미지 바이트 | GET, 공개 경로. FE 코드가 파일 ID 로 주소를 직접 만든다. 확정 계약 문서 기준(실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/public/invite-links/{inviteLinkToken}` | pyeolchim-server `club-service` | `data.clubId`, `data.clubName`, `data.introduction`, `data.visibility`, `data.joinRequestRequired`, `data.joinQuestion`, `data.memberCount`, `data.regularSchedule`, `data.leaderNickname`, `data.coverImage`, `data.joinAvailability`(`RECRUIT_CLOSED_BY_MANAGER` 포함), `data.clubType`, `data.nextMeeting`(null 가능)의 `startDtm`·`bookTitle`·`bookAuthor`·`bookCoverUri`·`meetingMethod`·`regionName`, 실패 `code` 200004 | GET. 공개 경로. `/contract-check` 대상(E21). 초대 링크 화면과 공유 팝업이 읽는다. 신청과 참여는 `joinRequestRequired` 로만 가르고 `joinApprovalEnabled` 는 읽지 않는다. `representativeImage` 와 `nextMeeting.bookIsbn` 도 읽지 않는다. `bookCoverUri` 는 서버가 내린 외부 이미지 URL 을 `<img>` 로 여는 간접 소비다(제공자가 호스트를 바꾸면 표지가 조용히 깨진다). `JOIN_APPROVAL_REQUIRED` 는 표시에서 나오지 않는다. 칸과 값의 변화는 스펙 0010·0011·0012·0015·0016·0017 에 있다. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/invite-links/{inviteLinkToken}` | pyeolchim-server `club-service` | `data.clubId`, `data.clubName`, `data.introduction`, `data.visibility`, `data.joinRequestRequired`, `data.memberCount`, `data.regularSchedule`, `data.leaderNickname`, `data.coverImage`, `data.joinAvailability`(`REMOVED_MEMBER_JOIN_BLOCKED`·`RECRUIT_CLOSED_BY_MANAGER` 포함), `data.joinQuestion`, `data.requestDtm`(null 가능), `data.hasJoinAnswer`, `data.clubType`, `data.nextMeeting`(null 가능)의 `startDtm`·`bookTitle`·`bookAuthor`·`bookCoverUri`·`meetingMethod`·`regionName`, 실패 `code` 200004 | GET. `/contract-check` 대상(E22). E21 처럼 `joinApprovalEnabled`·`representativeImage`·`nextMeeting.bookIsbn` 은 읽지 않고, `bookCoverUri` 는 간접 소비이며, `JOIN_APPROVAL_REQUIRED` 는 표시에서 나오지 않는다. 칸과 값의 변화는 스펙 0010·0011·0012·0015·0016·0017 에 있다. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/invite-links/{inviteLinkToken}/join` | pyeolchim-server `club-service` | `data.clubId`, `data.nextMeetingId`(null 가능), 실패 `code` 200004·200001·200011·200012·200013·200026·200037 | POST. 200026(모집 마감)은 슬라이스 0012 가 더했다. 성공하면 `nextMeetingId` 가 있을 때 회차 상세로, 없으면 모임 홈으로 간다(슬라이스 0011). 응답 없음이면 같은 요청을 다시 보낸다(요청 번호 없음). 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/invite-codes/confirm` | pyeolchim-server `club-service` | `data.clubId`, `data.clubName`, `data.joinAvailability`, `data.joinQuestion`, 실패 `code` 200005~200009·900004 | POST. 본문 `inviteCode`. `joinAvailability` 의 새 값 `RECRUIT_CLOSED` 는 슬라이스 0012 가 더했다. 슬라이스 0015 가 `data.joinQuestion`(늘 null)을 더했다. 슬라이스 0016 은 `joinAvailability` 에 `REMOVED_MEMBER_JOIN_BLOCKED` 를 더했고, 함께 온 `joinRequestRequired`(늘 false)는 읽지 않는다. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/invite-codes/join` | pyeolchim-server `club-service` | `data.clubId`, `data.nextMeetingId`(null 가능), 실패 `code` 200005~200009·900004·200001·200011·200012·200013·200026·200037 | POST. 본문 `inviteCode`. 200026(모집 마감)은 슬라이스 0012 가 더했다. 성공하면 `nextMeetingId` 로 E23 과 같이 이동한다(슬라이스 0011). 응답 없음이면 같은 요청을 다시 보낸다(요청 번호 없음). 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/invite-link` | pyeolchim-server `club-service` | `data.inviteLinkToken` | GET. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/invite-codes` | pyeolchim-server `club-service` | GET `data.unusedInviteCodeCount`, `data.maxUnusedInviteCodeCount`, `data.unusedInviteCodeList[]`, `data.usedInviteCodeList[]`, `data.endedInviteCodeList[]`(원소 `InviteCodeResponse` 전체), POST 실패 `code` 200010 | GET·POST. 한 행에 두 메서드를 담는다. POST 는 스펙 0017 부터 200039 도 받는다. GET 은 `/contract-check` 대상(E27). 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/invite-codes/{inviteCodeId}/cancel` | pyeolchim-server `club-service` | 실패 `code` 200005·200006·200007·200039 | POST. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/me` | pyeolchim-server `club-service` | `data[].clubId`, `data[].clubName`, `data[].visibility`, `data[].clubType`, `data[].myMemberRole`, `data[].regularSchedule`, `data[].representativeImage`, `data[].memberCount`, `data[].pendingJoinRequestCount`(null 가능), `data[].nextMeeting`(null 가능)의 `startDtm`·`bookTitle`, `data[].clubClosed`(스펙 0017), `data[].preparingMeetingStartDtm`(null 가능, 스펙 0018) | GET. `/contract-check` 대상(E30). `nextMeeting` 과 정렬(가까운 다음 회차 순)은 슬라이스 0011 이 바꿨다. 스펙 0018 부터 다음 회차가 없는 모임은 준비 중 회차의 시작 일시를 다음 회차의 날짜처럼 세어 정렬하며, 화면은 서버 순서를 그대로 쓴다. `memberCount` 는 슬라이스 0013 이 더했고 홈의 '내 모임' 카드가 읽는다. 홈과 내 모임이 캐시를 함께 쓴다. `pendingJoinRequestCount`(null 가능)는 슬라이스 0015 가 더했다. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/home` | pyeolchim-server `club-service` | `data.nextMeeting`(null 가능)의 `meetingId`·`clubId`·`clubName`·`clubType`·`meetingNo`·`meetingStat`·`bookTitle`·`bookAuthor`·`bookCoverUri`·`startDtm`·`rsvpDeadlineDtm`·`place`·`attendeeCount`·`maxAttendeeCount`·`myRsvp`, `data.meetingRegisterAvailability`(`CLUB_CLOSED` 포함, 스펙 0017), `data.memberList[].accountId`·`nickname`(null 가능), `data.preparingMeeting`(null 가능, 스펙 0018)의 `startDtm`·`meetingId`(모임 관리자만 값이 있다), `data.recentRecordList[]`(스펙 0019)의 `recordId`·`meetingNo`·`recordType`·`bookTitle`·`recordDtm`·`nickname`(null 가능)·`questionCount`·`answerCount`·`commentCount`, `data.pinnedAnnouncement`(null 가능, 스펙 0020, 실측 전)의 `announcementTitle`·`nickname`(null 가능)·`announcementDtm`, `data.openVoteCount`, `data.nextClosingVote`(null 가능)의 `voteId`·`voteType`·`voteQuestion`·`voteDeadlineDtm`·`memberCount`·`voterCount`·`voted`·`candidateCount`(두 칸은 스펙 0021, 실측 전), 실패 `code` 200014 | GET(E42). `recentRecordList` 는 확정 계약 문서 기준, 실측 전. 모임원만. SC-006 모임 홈이 부르고 `/contract-check` 대상. 화면은 `endDtm`·`meetingMethod` 를 읽지 않는다. `bookCoverUri` 는 E33 과 같은 간접 소비다. 슬라이스 0013 이 더했다. 확정 계약 문서 기준(2026-12-21, 실측 전. BE 병행 구현 중, 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/me/meetings` | pyeolchim-server `club-service` | `data.rsvpTargetMeetingIdList`, `data.upcomingMeetingList[]` 의 E42 `nextMeeting` 과 같은 필드, `data.preparingMeetingList[]`(스펙 0018)의 `meetingId`·`clubId`·`clubName`·`meetingNo`·`startDtm`·`rsvpDeadlineDtm` | GET(E43). `preparingMeetingList` 의 `endDtm` 은 읽지 않는다. 모임 관리자가 아닌 모임의 준비 중 회차는 오지 않는다. 로그인한 사람. SC-003 홈이 E30 과 함께 부르고 `/contract-check` 대상. 참여한 모임이 없으면 빈 목록 셋이다. `bookCoverUri` 는 E33 과 같은 간접 소비다. 슬라이스 0013 이 더했다. 확정 계약 문서 기준(2026-12-21, 실측 전. BE 병행 구현 중, 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/meetings/form` | pyeolchim-server `club-service` | `data.clubType`, `data.maxMemberCount`, `data.nextMeetingNo`, `data.meetingMethod`, `data.startDtm`, `data.endDtm`, `data.place`, `data.upcomingMeetingList[].meetingId`·`meetingNo`·`startDtm`, `data.presenterCandidateList[].accountId`·`nickname`·`myself`, 실패 `code` 200014·900005 | GET. 관리자만 부른다. `/contract-check` 대상(E31). `nextMeetingNo` 는 제목에만 쓰고 저장 번호는 서버가 정한다. 스펙 0018 부터 `upcomingMeetingList` 에 준비 중 회차도 온다. 일시는 한국 벽시계 19자 문자열이다(ADR 0135). 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/meetings` | pyeolchim-server `club-service` | GET `data.list[].meetingId`·`meetingNo`·`meetingStat`·`bookTitle`·`bookCoverUri`·`startDtm`·`attendeeCount`·`recordCount`(스펙 0019, 확정 계약 문서 기준, 실측 전), `data.pagination.page`·`totalPage`, 실패 `code` 200014. POST `data.meetingId`, 실패 `code` 200014·900005·200016·200039·900002·900004 | GET·POST. 한 행에 두 메서드를 담는다. GET 은 질의 `meetingPeriod`·`page` 이고 `/contract-check` 대상(E33). 스펙 0018 부터 모임 관리자의 [예정] 에 `meetingStat` 이 `PREPARING` 이고 `bookTitle` 이 null 인 행이 온다(파괴적 변경). POST 는 E32 이고 본문에 `meetingRegisterReqId`. 목록은 `endDtm` 을 읽지 않는다. `bookCoverUri` 는 서버가 내린 외부 이미지 URL 을 `<img>` 로 여는 간접 소비다(제공자가 호스트를 바꾸면 표지가 조용히 깨진다). 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/meetings/count` | pyeolchim-server `club-service` | `data.upcomingCount`, `data.pastCount`, `data.hasNotCancelledMeeting`, 실패 `code` 200014 | GET. `/contract-check` 대상(E38). 스펙 0018 부터 모임 관리자의 `upcomingCount` 는 준비 중 회차를 센다. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/meetings/{meetingId}` | pyeolchim-server `club-service` | GET `data.clubId`·`meetingId`·`meetingNo`·`meetingStat`·`bookTitle`·`bookAuthor`·`bookIsbn`·`bookCoverUri`·`publisherName`·`startDtm`·`endDtm`·`rsvpDeadlineDtm`·`meetingMethod`·`place`·`onlineUri`·`maxAttendeeCount`·`attendeeCount`·`rsvpCount`·`presenterAccountId`·`presenterNickname`·`notice`·`cancelDtm`, 슬라이스 0012 가 더한 `waitingCount`·`myRsvp.rsvpStat`·`waitingNo`·`nextRsvpReqSeq`·`memberRsvpList[].accountId`·`nickname`·`myself`·`memberRole`(null 가능, 스펙 0016)·`rsvpStat`·`waitingNo`·`nextRsvpReqSeq`·`reminderAvailability`, 실패 `code` 200014·200015. PUT 실패 `code` 200014·900005·200015·200017·200018·200039·900004. DELETE 실패 `code` 900004·200014·900005·200015·200039·200043 | GET·PUT·DELETE. 한 행에 세 메서드를 담는다. DELETE 는 E83(준비 중 회차 지우기, 질의 `deleteRegularSchedule` 을 늘 보낸다, 성공 `data` 는 `null`, 200015 는 성공과 같이 다룬다). 스펙 0018 이 `meetingStat` 에 `PREPARING` 을 더했고 준비 중 회차는 `bookTitle`·`presenterAccountId` 가 null 이다(파괴적 변경). GET 은 E34 이고 `/contract-check` 대상이다. PUT 은 E35 이고 성공 `data` 는 `null`. 장소·링크·안내문은 모임원에게만 실린다. `bookCoverUri` 는 E33 과 같은 간접 소비다. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/meetings/{meetingId}/cancel` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200015·200017·200039 (성공 `data` 는 `null`) | POST(E36). 취소 결과를 모르면 일반 실패 토스트이고 다시 누르면 200017 로 상세에 간다. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/meetings/{meetingId}/open-rsvp` | pyeolchim-server `club-service` | `data.meetingId`, 실패 `code` 900004·900002·200014·900005·200015·200039·200043 | POST(E82). 준비 화면(회차 수정 라우트)의 [응답 받기 시작]. 본문은 E32 와 같은 `MeetingRegisterRequest`(`meetingRegisterReqId` 포함). 결과를 모르면 같은 본문과 요청 번호로 다시 낸다. 스펙 0018. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/meetings/{meetingId}/rsvps/me` | pyeolchim-server `club-service` | `data.rsvpStat`·`waitingNo`·`nextRsvpReqSeq`, 실패 `code` 200020·200022·200014·200015·200039 | PUT(E39). 본문 `rsvpStat`·`rsvpReqSeq`. 성공하면 상세를 다시 받기 전에 응답 값으로 회차 상세의 `myRsvp` 를 바로 바꾼다(슬라이스 0012). 슬라이스 0013 부터 모임 홈(E42)과 홈(E43)도 같은 뮤테이션을 쓰고 그 둘의 `myRsvp` 도 바꾼다. 실서버 실측 일치(2026-12-21, 0012 범위) |
| `/v1/clubs/{clubId}/meetings/{meetingId}/rsvps/{accountId}` | pyeolchim-server `club-service` | `data.rsvpStat`, `data.waitingNo`, `data.nextRsvpReqSeq`, 실패 `code` 200021·200022·200023·900004·200014·200015·900005·200039 | PUT(E40). 본문 `rsvpStat`·`rsvpReqSeq`. 관리자가 모임원 응답을 대신 바꾼다(슬라이스 0012). 실서버 e2e 로 확인(2026-12-21) |
| `/v1/clubs/{clubId}/meetings/{meetingId}/reminders` | pyeolchim-server `club-service` | `data.reminderTargetCount`, 실패 `code` 200020·200024·200025·200014·200015·900005·200039 | POST(E41). 본문 없음. 슬라이스 0012 가 더했다. 실서버 실측 일치(2026-12-21) |
| `/v1/notifications` | pyeolchim-server `club-service` | `data.notificationList[].notificationId`·`notificationText`·`screenType`·`clubId`·`meetingId`·`recordId`(null 가능)·`voteId`(null 가능)·`notificationType`·`clubName`·`representativeImage`(`defaultImageId`·`fileId`)·`notificationDtm`·`read`, `data.hasNext`, 실패 `code` | GET(E44). 스펙 0017 이 `screenType` 에 `CLUB_SEARCH`·`CLUB_SETTING`·`MY_CLUB` 을 더했고, 삭제한 모임은 `clubName` 이 있고 `representativeImage` 가 null 이다. 스펙 0018 이 `screenType` 에 `MEETING_UPDATE`·`MEETING_LIST` 를 더했다. 질의 `lastNotificationId`(선택, 첫 요청은 보내지 않는다). 스펙 0019 가 `screenType` `RECORD`(`recordId` 로 기록 상세)를 더했다. `notificationType` 은 `MEETING_RECORD` 이동에서 `REFLECTION_NEEDED` 일 때 후기를 고르는 데 쓴다. 0019 추가분은 확정 계약 문서 기준, 실측 전. 스펙 0020 이 `screenType` `CLUB_ANNOUNCEMENT`(공지 화면, 실측 전)를 더했다. 스펙 0021 이 `screenType` `VOTE`(`voteId` 로 투표 상세, 실측 전)를 더했다. `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check) |
| `/v1/notifications/unread-count` | pyeolchim-server `club-service` | `data.unreadCount`, 실패 `code` | GET(E45). 로그인 헤더가 60초 주기·창 복귀·주소 변경 때 부른다. `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check) |
| `/v1/notifications/{notificationId}/read` | pyeolchim-server `club-service` | 실패 `code`(200027 포함, 갈래 없이 다시 받기만) | PUT(E46). 본문 없음, 성공 `data` 는 `null`. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check) |
| `/v1/notifications/read` | pyeolchim-server `club-service` | 실패 `code` | PUT(E47). 본문 없음, 성공 `data` 는 `null`. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check) |
| `/v1/clubs/public/search` | pyeolchim-server `club-service` | `data.list[]` 의 `clubId`·`clubName`·`clubType`·`recruitStat`·`representativeImage`·`regularSchedule`·`meetingMethod`·`regionName`·`memberCount`·`maxMemberCount`·`attendeeCount`·`joinBlocked`(E48 은 늘 false)·`nextMeeting`(null 가능)의 `bookTitle`·`startDtm`, `data.pagination.page`·`total`·`totalPage`, 실패 `code` 900004 | GET(E48). 공개 경로. 질의 `query`·`clubType`·`sidoName`·`sigunguName`·`online`·`dayOfWeekList`(반복 키)·`recruitOpenOnly`·`clubSort`·`page`. 봉투 `PaginatedData`(24개 고정). SC-025 찾기. 세션이 없을 때 부르며 E60 이 401 인 경우도 포함한다(스펙 0016, 세션 판정은 `project.md` 의 공개 라우트 문단). `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/public/{clubId}/introduction` | pyeolchim-server `club-service` | `data` 의 `ClubIntroductionResponse` 전 칸(`registerDtm`·`leaderNickname`·`joinQuestion`·`readBookCount`·`readBookList[]`·`joinAvailability`(스펙 0017 의 `RECRUIT_CLOSED_BY_MANAGER` 도 온다) 포함), 실패 `code` 200014 | GET(E49). 공개 경로. 세션이 없을 때 SC-026 소개가 부른다(세션 판정은 `project.md` 의 공개 라우트 문단). `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/introduction` | pyeolchim-server `club-service` | E49 와 같음(`joinAvailability` 에 `REMOVED_MEMBER_JOIN_BLOCKED`·`RECRUIT_CLOSED_BY_MANAGER` 포함), 실패 `code` 200014·900003 | GET(E50). 로그인. 세션이 있을 때 SC-026 소개가 부른다(세션 판정은 `project.md` 의 공개 라우트 문단). SC-015 모임원 화면은 모임 관리자일 때 `joinQuestion` 을 읽는다. `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/join-requests` | pyeolchim-server `club-service` | POST 본문 `joinAnswer`(null 가능), 성공 `data` 는 `null`, 실패 `code` 200011·200012·200026·200028·200029·200030·200001·200014·200037·200038. GET `data.joinRequestList[]` 의 `joinRequestId`·`nickname`·`requestDtm`·`joinAnswer`, `data.approveAvailability`, 실패 `code` 200014·900005 | POST(E51)·GET(E54). 한 행에 두 메서드를 담는다. GET 은 SC-015 모임원 화면의 신청 영역이 모임 관리자일 때만 부르고 `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/invite-links/{inviteLinkToken}/join-requests` | pyeolchim-server `club-service` | POST 본문 `joinAnswer`, 성공 `data` 는 `null`, 실패 `code` 는 E51 의 코드와 200004·200033 | POST(E52). 초대 링크 화면의 신청. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/join-requests/me` | pyeolchim-server `club-service` | 성공 `data` 는 `null`, 실패 `code` 200031 | DELETE(E53). 내 신청 취소. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/join-requests/{joinRequestId}/approve` | pyeolchim-server `club-service` | 성공 `data` 는 `null`, 실패 `code` 200032·200011·200026·200001·900005·200014 | POST(E55). 관리자 승인. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/join-requests/{joinRequestId}/reject` | pyeolchim-server `club-service` | 성공 `data` 는 `null`, 실패 `code` 200032·900005·200014 | POST(E56). 관리자 거절. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/me/join-requests` | pyeolchim-server `club-service` | `data[]` 의 `clubId`·`clubName`·`visibility`·`clubType`·`memberCount`·`regularSchedule`·`representativeImage`·`nextMeeting`·`requestDtm` | GET(E57). 평평한 배열. 내 모임의 신청한 모임 탭이 부른다. `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/recommended` | pyeolchim-server `club-service` | `data[]` 는 E48 원소와 같은 칸, `nextMeeting.bookCoverUri` | GET(E58). 평평한 배열, 최대 3개. 홈 추천이 부른다. `joinBlocked` 는 늘 false 이고 홈 카드는 막힘 줄을 그리지 않는다. `bookCoverUri` 는 E33 과 같은 간접 소비다. `/contract-check` 대상. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/books` | pyeolchim-server `club-service` | `data.bookList[].bookTitle`·`bookAuthor`·`publisherName`·`publishYear`·`bookCoverUri`·`bookIsbn`, `data.bookCount`, `data.hasNext`, 실패 `code` 200019·900004 | GET(E37). 질의 `query`·`page`. `/contract-check` 대상. 200019 는 직접 입력 안내로 넘기고 재시도하지 않는다. `bookCoverUri` 는 E33 과 같은 간접 소비다. 확정 계약 문서 기준(2026-12-21, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/search` | pyeolchim-server `club-service` | E48 행과 같은 칸(`data.list[].joinBlocked` 포함), 실패 `code` 900004·900003 | GET(E60). 로그인. 질의는 E48 과 같다. SC-025 찾기가 세션이 있을 때 부른다(세션 판정은 `project.md` 의 공개 라우트 문단). `/contract-check` 대상. 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/members` | pyeolchim-server `club-service` | `data.maxMemberCount`, `data.memberList[]` 의 `accountId`·`nickname`(null 가능)·`memberRole`·`joinDtm`·`recentlyJoinedByInviteCode`·`attendedMeetingCount`·`myself`, 실패 `code` 200014 | GET(E61). 모임원. SC-015 모임원 화면. `/contract-check` 대상. 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/members/{accountId}/role` | pyeolchim-server `club-service` | 실패 `code` 200034·900005·200014·200039 (성공 `data` 는 `null`) | PUT(E62). 본문 `memberRole`(`SUB_LEADER`·`MEMBER`). 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/members/{accountId}/transfer-leader` | pyeolchim-server `club-service` | 실패 `code` 200034·900005·200014 (성공 `data` 는 `null`) | POST(E63). 본문 없음. 900005 와 결과 모름이면 E61 로 결과를 확인한다. 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/members/{accountId}` | pyeolchim-server `club-service` | 실패 `code` 200035·900005·200014·200039 (성공 `data` 는 `null`) | DELETE(E64). 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/removed-members` | pyeolchim-server `club-service` | `data[]` 의 `removedMemberId`·`nickname`(null 가능)·`removeDtm`, 실패 `code` 200014·900005 | GET(E65). 모임 관리자. 평평한 배열. SC-015 '내보낸 사람' 묶음. `/contract-check` 대상. 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/removed-members/{removedMemberId}/release` | pyeolchim-server `club-service` | 실패 `code` 200036·900005·200014·200039 (성공 `data` 는 `null`) | POST(E66). 본문 없음. 스펙 0016. 확정 계약 문서 기준(2026-12-22, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/settings` | pyeolchim-server `club-service` | `data.clubName`·`introduction`·`meetingMethod`·`sidoName`·`sigunguName`·`maxMemberCount`·`occupiedCount`·`visibility`·`pendingJoinRequestCount`·`recruitUpdateAvailability`·`joinApprovalEnabled`·`joinQuestion`·`chatEnabled`·`openChatUri`·`regularSchedule`(`defaultPlace`·`nextDtList` 포함, `startTm`·`endTm` 은 `HH:mm:ss`)·`clubCloseAvailability`, 실패 `code` 200014·900005 | GET(E67). 모임 관리자일 때만 부른다. `/contract-check` 대상. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 contract-check·e2e) |
| `/v1/clubs/{clubId}/basic-info` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·200040·900004(`errors[].field`) (성공 `data` 는 `null`) | PUT(E68). 본문 `clubName`·`introduction`·`meetingMethod`·`sidoName`·`sigunguName`·`maxMemberCount`. 200040 은 정원을 바꿀 때만 온다. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/visibility` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·900004(`errors[].field`) (성공 `data` 는 `null`) | PUT(E69). 모임장. 본문 `visibility`. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/recruit` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·200026·200011·900004 (성공 `data` 는 `null`) | PUT(E70). 본문 `recruitClosedByManager`. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/chat-enabled` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·900004 (성공 `data` 는 `null`) | PUT(E71). 모임장. 본문 `chatEnabled`. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/open-chat-uri` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·900004(`errors[].field`) (성공 `data` 는 `null`) | PUT(E72). 본문 `openChatUri`(null 가능). 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/join-setting` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·900004 (성공 `data` 는 `null`) | PUT(E73). 본문 `joinApprovalEnabled`·`joinQuestion`. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/regular-schedule` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·900004(`errors[].field`, PUT) (성공 `data` 는 `null`) | PUT(E74)·DELETE(E75). 한 행에 두 메서드를 담는다. PUT 본문은 `RegularScheduleRequest` 이고 `startTm`·`endTm` 을 `HH:mm` 으로 보낸다. 응답(E67)의 두 값은 `HH:mm:ss` 다(실측이 아니라 BE `RegularScheduleSettingResponse` 의 `LocalTime` 과 `RegularScheduleTest` 근거). 스펙 0017. 스펙 0018 부터 서버가 준비 중 회차를 함께 고치거나 지워, 성공하면 회차 · 모임 홈 · 홈 캐시도 무효화한다. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/invite-link/reissue` | pyeolchim-server `club-service` | `data.inviteLinkToken`, 실패 `code` 200014·900005·200039 | POST(E76). 본문 없음. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/representative-image` | pyeolchim-server `club-service` | 실패 `code` 200002·200014·900005·200039·900004 (성공 `data` 는 `null`) | PUT(E77). 본문 `clubImage`. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/cover-image` | pyeolchim-server `club-service` | 실패 `code` 200002·200014·900005·200039·900004 (성공 `data` 는 `null`) | PUT(E78). 본문 `clubImage`. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/close` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200041·900004 (성공 `data` 는 `null`) | POST(E79). 모임장. 본문 없음. 스펙 0017. 스펙 0018 부터 서버가 준비 중 회차를 지워, 성공하면 회차 · 모임 홈 · 홈 캐시도 무효화한다. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/members/me` | pyeolchim-server `club-service` | 실패 `code` 200035·200042·200014 (성공 `data` 는 `null`) | DELETE(E81). 모임 나가기. 200014·200035 는 이미 나간 것이라 FE 가 성공과 같이 내 모임으로 보낸다. 스펙 0017. 확정 계약 문서 기준(2026-12-23, 실측 전. 실측은 Phase 5 e2e) |
| `/v1/clubs/{clubId}/meetings/{meetingId}/records` | pyeolchim-server `club-service` | GET `data.recordList[]` 의 `recordId`·`recordType`·`nickname`(null 가능)·`myself`·`previewQuestionTextList`·`previewRecordText`(null 가능)·`questionCount`·`answerCount`·`commentCount`·`recordDtm`, `data.availableRecordTypeList`·`recordRegisterAvailability`·`recordDeadlineDtm`(null 가능), 실패 `code` 200014·200015. POST `data.recordId`, 실패 `code` 900004·900002·200014·200015·200039·200045·200046·200047 | GET(E84)·POST(E85). 본문 `recordRegisterReqId`·`recordType`·`recordText`·`quoteText`·`quotePageNo`·`questionList`. 결과를 모르면 같은 본문과 요청 번호로 다시 낸다. GET 은 `/contract-check` 대상. GET 원소의 `accountId` 는 받지만 읽지 않는다. 스펙 0019. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/records/{recordId}` | pyeolchim-server `club-service` | GET `data.recordId`·`meetingId`·`meetingNo`·`bookTitle`·`recordType`·`accountId`·`nickname`(null 가능)·`myself`·`recordDtm`·`recordText`·`quoteText`·`quotePageNo`·`writable`·`questionList[]` 의 `questionId`·`questionNo`·`questionText`·`answerList[]`(`answerId`·`accountId`·`nickname`·`myself`·`answerText`·`answerDtm`·`questionUpdated`), 실패 `code` 200014·200044. PUT·DELETE 실패 `code` 900005·200014·200039·200044·200047, PUT 은 900004·200048 도 | GET(E86)·PUT(E87)·DELETE(E88). 성공 `data` 는 PUT·DELETE 가 `null`. PUT 본문 `recordText`·`quoteText`·`quotePageNo`·`questionList`. DELETE 의 200044 는 성공으로 본다. PUT 의 결과를 모르면 같은 본문을 바로 다시 내지 않고 E86 을 다시 받아 저장됐는지 확인한다(2026-12-24 요청자 결정). GET 은 `/contract-check` 대상. 스펙 0019. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/records/{recordId}/questions/{questionId}/answers` | pyeolchim-server `club-service` | 실패 `code` 900004·200014·200039·200044·200047·200049·200050 (성공 `data.answerId` 는 읽지 않는다) | POST(E89). 본문 `answerText`. 200050 이면 E86 을 다시 받아 확인한다. 스펙 0019. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/records/{recordId}/answers/{answerId}` | pyeolchim-server `club-service` | 실패 `code` 900004(PUT)·900005·200014·200039·200044·200047·200051 (성공 `data` 는 `null`) | PUT(E90)·DELETE(E91). PUT 본문 `answerText`. PUT 의 200051 은 토스트를 띄우고 쓰던 글을 새 답 입력칸으로 옮긴다(2026-12-24 요청자 결정). DELETE 의 200051 은 성공으로 본다. 스펙 0019. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/records/{recordId}/comments` | pyeolchim-server `club-service` | GET `data.commentList[]` 의 `commentId`·`accountId`·`nickname`(null 가능)·`myself`·`commentText`·`commentDtm`, 실패 `code` 200014·200044. POST 실패 `code` 900004·900002·200014·200039·200044·200047 (성공 `data.commentId` 는 읽지 않는다) | GET(E92)·POST(E93). POST 본문 `commentRegisterReqId`·`commentText`. 결과를 모르면 같은 본문과 요청 번호로 다시 낸다. GET 은 `/contract-check` 대상. 스펙 0019. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/records/{recordId}/comments/{commentId}` | pyeolchim-server `club-service` | 실패 `code` 900005·200014·200039·200044·200047·200052 (성공 `data` 는 `null`) | DELETE(E94). 200052 는 성공으로 본다. 스펙 0019. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/announcements` | pyeolchim-server `club-service` | GET `data.pinnedAnnouncement`(null 가능)·`data.announcementList[]` 의 `announcementId`·`announcementTitle`·`announcementText`·`nickname`(null 가능)·`announcementDtm`·`writable`·`pinNotificationSent`, `data.hasNext`·`announcementRegisterable`, 실패 `code` 900004·200014. POST `data.announcementId`, 실패 `code` 900004·900002·200014·900005·200039 | GET(E95)·POST(E96). GET 질의 `lastAnnouncementId`, `/contract-check` 대상. POST 본문 `announcementRegisterReqId`·`announcementTitle`·`announcementText`·`pinned`. 결과를 모르면 같은 본문과 요청 번호로 다시 낸다. 스펙 0020. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/announcements/{announcementId}` | pyeolchim-server `club-service` | 실패 `code` 900004(PUT)·200014·900005·200039·200053 (성공 `data` 는 `null`) | PUT(E97)·DELETE(E98). PUT 본문 `announcementTitle`·`announcementText`·`pinned`. DELETE 의 200053 은 성공으로 본다. 스펙 0020. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/bookshelf` | pyeolchim-server `club-service` | `data.readBookCount`, `data.bookshelfItemList[]` 의 `meetingId`·`meetingNo`·`startDtm`·`bookTitle`·`bookAuthor`(null 가능)·`bookCoverUri`(null 가능)·`recordCount`, 실패 `code` 900004·200014 | GET(E99). 질의 `query`(빈 값이면 보내지 않는다). `/contract-check` 대상. `bookCoverUri` 는 E33 과 같은 간접 소비다. 스펙 0020. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/votes` | pyeolchim-server `club-service` | GET `data.openVoteList[]`·`closedVoteList[]` 의 `voteId`·`voteType`·`voteQuestion`·`voteStat`·`voteDeadlineDtm`·`voteCloseDtm`(null 가능)·`memberCount`·`voterCount`·`voted`, `data.closedVoteCount`·`hasNext`·`voteRegisterAvailability`, 실패 `code` 900004·200014. POST `data.voteId`, 실패 `code` 900004·900002·200014·900005·200039·200057 | GET(E100)·POST(E101). GET 질의 `lastVoteId`, `/contract-check` 대상. POST 본문 `voteRegisterReqId`·`voteType`·`voteQuestion`·`candidateList`·`candidateRegisterScope`·`multipleBallotEnabled`·`voteDeadlineDtm`. 결과를 모르면 같은 본문과 요청 번호로 다시 낸다. 스펙 0021. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/votes/{voteId}` | pyeolchim-server `club-service` | E100 원소의 칸, `data.nickname`(null 가능)·`voteOpenDtm`·`multipleBallotEnabled`·`candidateRegisterAvailability`·`voteClosable`·`voteResultType`(null 가능)·`topCandidateIdList`·`topBallotCount`(null 가능)·`meetingRegisterable`·`preparingMeetingId`(null 가능), `data.candidateList[]` 의 `candidateId`·`bookTitle`·`bookAuthor`·`bookIsbn`·`bookCoverUri`·`candidateText`(앞의 다섯 칸은 null 가능)·`nickname`·`recommendReason`(둘 다 null 가능)·`myself`·`voted`·`ballotCount`(null 가능)·`deletable`, 실패 `code` 200014·200054 | GET(E102). `/contract-check` 대상. `ballotCount` 의 null 은 볼 수 없는 값이고 0표는 0 이다. `bookCoverUri` 는 E33 과 같은 간접 소비다. 회차 만들기·준비 화면도 질의 `voteId`·`candidateId` 가 있으면 부른다. 스펙 0021. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/votes/{voteId}/close` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·200054·200056·200061 (성공 `data` 는 `null`) | POST(E103). 본문 없음. 스펙 0021. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/votes/{voteId}/candidates` | pyeolchim-server `club-service` | 실패 `code` 900004·200014·900005·200039·200054·200056·200058·200059 (성공 `data.candidateId` 는 훅이 읽지 않는다) | POST(E104). 본문 `bookTitle`·`bookAuthor`·`bookIsbn`·`candidateText`·`recommendReason`. 요청 번호는 없고, 결과를 모르면 E102 를 다시 받아 `myself` 인 같은 후보가 있는지 본다. 스펙 0021. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/votes/{voteId}/candidates/{candidateId}` | pyeolchim-server `club-service` | 실패 `code` 200014·900005·200039·200054·200055·200056·200060 (성공 `data` 는 `null`) | DELETE(E105). 200055 는 성공으로 본다. 스펙 0021. 확정 계약 문서 기준, 실측 전 |
| `/v1/clubs/{clubId}/votes/{voteId}/candidates/{candidateId}/ballots/me` | pyeolchim-server `club-service` | `data.memberCount`·`voterCount`·`voted`, `data.candidateBallotList[]` 의 `candidateId`·`voted`·`ballotCount`(null 가능)·`deletable`, 실패 `code` 200014·200039·200054·200055·200056 | PUT(E106, 투표하기와 옮기기)·DELETE(E107, 거두기). 본문 없음. 요청을 낸 뒤 상세가 새로 받아졌으면 응답으로 덮지 않고 E102 를 다시 받는다(다시 받지 못하면 응답을 합치고 낡음 표시를 남긴다). 그 밖에는 응답을 E102 의 캐시에 합치고, 갖고 있는 상세가 없거나 후보 ID 가 다르거나 돌던 조회를 끊었거나 낡음 표시가 있던 때에 E102 를 다시 받는다. 스펙 0021. 확정 계약 문서 기준, 실측 전 |

슬라이스 0006 근거는 페어 백엔드의 스펙 `0006-email-signup-login` 이다. 현재 코드는 `accessExpiresInSeconds` 를 아직 읽지 않지만 e2e 가 읽을 예정이라 표에 둔다. 소셜 로그인 세 행의 근거는 슬라이스 0007 이다. 비밀번호 재설정 세 행의 근거는 슬라이스 0008(페어 백엔드 스펙 `0008-password-reset`, BE ADR 0111·0112)이다. 모임 만들기 일곱 행의 근거는 슬라이스 0009(페어 백엔드 스펙 `0009-club-create`)이다. 초대 링크·코드·내 모임 열 행과 `/v1/clubs/{clubId}` 의 `data.myMemberRole` 의 근거는 슬라이스 0010(페어 백엔드 스펙 `0010-invite-link-code-my-clubs`)이다. 이 열 행은 확정 계약 문서 기준이고 실서버 실측 전이다.

회차 여섯 행(E31~E38 의 여덟 엔드포인트를 경로로 묶었다)과 모임 만들기 · 모임 조회 · 초대 · 내 모임 행의 `clubType`·`nextMeeting`·`nextMeetingId` 의 근거는 슬라이스 0011(페어 백엔드 스펙 `0011-meeting-create-list-detail`)이다. 이 행들도 확정 계약 문서 기준이고 실서버 실측 전이다. 목록 응답의 쪽 정보는 봉투 공통 형식 `data.list`·`data.pagination` 이다.

참석 응답 세 행(E39~E41)과 회차 상세 · 초대 · `/v1/session/me` 행의 슬라이스 0012 추가분의 근거는 슬라이스 0012(페어 백엔드 스펙 `0012-attendance-response-reminder`)이다. 2026-12-21 에 실서버 응답과 대조해 필드 유무 · 타입 · 봉투가 모두 맞았다(E40 의 성공 응답은 e2e 로만 봤다).

모임 홈과 홈 두 행(E42 · E43)과 `/v1/clubs/me` 의 `memberCount` 의 근거는 슬라이스 0013(페어 백엔드 스펙 `0013-club-home-and-home`)이다. 이 행들은 확정 계약 문서 기준이고 실서버 실측 전이다.

알림 네 행(E44~E47)의 근거는 슬라이스 0014(페어 백엔드 스펙 `0014-notification-center-mail`)이다. 이 행들은 확정 계약 문서 기준이고 실서버 실측 전이다.

찾기·소개·신청 열 행(E48~E58 의 열한 엔드포인트를 경로로 묶었다)과 지역 목록 새 경로 행(E59)의 근거는 슬라이스 0015(페어 백엔드 스펙 `0015-club-search-join-request`)이다. 초대 링크·코드 확인·내 모임 행의 0015 추가분도 같다. 이 행들은 확정 계약 문서 기준이고 실서버 실측 전이다.

모임원 관리 일곱 행(E60~E66)의 근거는 슬라이스 0016(페어 백엔드 스펙 `0016-club-member-management`)이다. 초대 · 회차 상세 · 찾기 · 소개 · 참여 신청 행의 0016 추가분도 같다. 이 행들과 추가분은 확정 계약 문서 기준이고 실서버 실측 전이다.

모임 설정 열세 행(E67~E79 · E81 을 경로로 묶었다)과 `/v1/clubs/{clubId}` 의 E80 · 새 칸의 근거는 슬라이스 0017(페어 백엔드 스펙 `0017-club-settings`)이다. 다른 행에 더한 칸 · 값 · 200039 · 200038 도 같다. 이 행들과 추가분은 확정 계약 문서 기준이고 실서버 실측 전이다. 0017 은 기존 칸의 뜻도 다음과 같이 넓혔다.

- 모임 관리자가 모집을 닫은 모임도 `recruitStat` 이 `CLOSED` 다(E48 · E49 · E50 · E58 · E60).
- 끝난 정기 모임도 `joinAvailability` 가 `RECRUIT_CLOSED` 다.
- `/v1/clubs/me/participation` 의 `participatingClubCount` 는 끝난 모임을 세지 않는다.

응답 받기 시작 행(E82)과 회차 상세 행의 E83 의 근거는 슬라이스 0018(페어 백엔드 스펙 `0018-meeting-auto-prepare`)이다. 다른 행에 더한 칸 · 값도 같다. 이 행과 추가분은 확정 계약 문서 기준이고 실서버 실측 전이다. 준비 중 회차의 E34 `rsvpDeadlineDtm` 은 저장한 값이 아니라 서버가 조회 시각으로 계산한 기본값이다.

기록 여섯 행(E84~E94 의 열한 엔드포인트를 경로로 묶었다)의 근거는 슬라이스 0019(페어 백엔드 스펙 `0019-record-answer-comment`)다. 회차 목록(E33) · 모임 홈(E42) · 알림(E44) 행의 0019 추가분도 같다. 이 행들과 추가분은 2026-12-24 에 실서버 응답과 대조했다(보조 대조 73건, 어긋남 0건).

공지 두 행과 책장 행(E95~E99 를 경로로 묶었다)의 근거는 슬라이스 0020(페어 백엔드 스펙 `0020-club-notice-bookshelf`)이다. 모임 홈(E42) · 알림(E44) 행의 0020 추가분도 같다. 이 행들과 추가분은 확정 계약 문서 기준이고 실서버 실측 전이다.

투표 여섯 행(E100~E107 의 여덟 엔드포인트를 경로로 묶었다)의 근거는 슬라이스 0021(페어 백엔드 스펙 `0021-club-vote`)이다. 모임 홈(E42) · 알림(E44) 행의 0021 추가분도 같다. 이 행들과 추가분은 확정 계약 문서 기준이고 실서버 실측 전이다.

`fe-check` 는 이 표 행의 **첫 칸(엔드포인트)** 만 소비 계약으로 센다. 비고·표 밖 각주의 경로와 취소선(`~~…~~`)으로 남긴 삭제 행은 세지 않는다.

**간접 소비는 비고 칸을 `[간접 소비]` 로 시작한다.** 간접 소비는 앱 코드가 경로를 만들지 않고, 서버가 응답에 내려준 URL(`imageUrl` 등)을 `<img src>` 같은 자리에 그대로 넣어 여는 계약이다. 이 행도 이 표에 둔다. 제공자가 경로를 바꾸면 이미지가 조용히 깨지므로 통지를 받아야 하는 소비이기 때문이다. `fe-check` 는 이 행을 '표가 낡았다' 대조에서만 빼고, 미등록 대조에서는 다른 행과 같이 센다. 앱 코드(`services/*/constants.ts`)가 같은 경로를 직접 쓰면 표식이 낡았다는 뜻이므로 FAIL 한다. 이 경우에는 표식을 지운다 (ADR h0108). 예를 들어 파일 서빙 경로 행의 비고는 `[간접 소비] 배너 응답의 imageUrl 을 <img src> 로 연다` 처럼 적는다.

소비 측은 **읽는 필드**를 적는다. 여기는 복제가 아니다. 전체 응답 중 **우리가 의존하는 부분**만 적으므로 오히려 좁다. 제공자가 나머지를 바꿔도 우리는 안 깨진다는 뜻이기도 하다.

## 계약을 바꿀 때

### 파괴적 변경

필드명 변경·삭제, 타입 변경, 경로 변경, 필수 여부 강화, 에러코드 변경.

1. 위 표에서 **소비자를 확인한다.** 비어 있으면 그 사실 자체를 확인한다. 표가 빈 것이 "소비자 없음"인지 "아무도 안 적었음"인지는 다르다
2. 소비자가 있으면 **ADR을 쓴다** (`decisions/`). 되돌리는 비용에 **소비자 쪽 수정**을 포함한다
3. 저장소가 갈리면 배포 순서를 정한다. 대개 **소비자 먼저 양쪽 다 읽게 → 제공자 변경 → 소비자 정리**

### 비파괴적 변경

필드 추가, 선택 필드 완화, 새 엔드포인트. 표 갱신만 한다.

**소비자가 모르는 필드를 무시하는지**가 전제다. 그렇지 않으면 추가도 파괴적이다. 그래서 소비 측 DTO가 unknown field 에 예외를 던지지 않는지 확인한다.

## 저장소가 갈릴 때 (지금 상태)

제공자와 소비자가 다른 저장소면 **이 문서도 양쪽에 따로 존재한다.** 한쪽을 고쳐도 다른 쪽은 모른다.

표를 자동으로 **맞춰주지는** 않는다. 다만 각 방향에 기계 수단이 하나씩 있다:

| 방향 | 수단 | 무엇을 한다 |
|---|---|---|
| 소비 측 — 선언이 실제와 같은가 | `/contract-check` (프론트) | 등록된 페어 서버에 GET 실호출해 `types.ts` 선언과 필드·타입·봉투를 대조한다. **표를 고치지는 않는다** — 어긋남을 보고할 뿐이다 |
| 제공 측 — 바꾸면 누가 깨지는가 | `harness check` (백엔드 엔진) | 위 제공 표에 소비자가 등록된 도메인을 건드리면 변경분 판정에 통지 대상으로 표시한다. **차단하지 않는다** — 파괴적인지는 diff 를 읽어야 아는 판단이다 |

남은 빈틈은 여전히 적어둔다:

- 제공 측이 파괴적 변경을 하면 **사람이** 소비 측에 알린다. 위 수단은 "누구에게 알릴지"를 눈에 띄게 할 뿐이고, 알리는 것도 표를 갱신하는 것도 사람 몫이다
- **양쪽 표가 서로 어긋나는지**(제공 표의 소비자 ↔ 소비 표의 제공자)는 아직 아무도 검사하지 않는다. 저장소가 갈려 있어 한쪽에서 양쪽을 볼 수단이 없기 때문이다
- 실측 판정은 표본 1건의 필드 유무·원시 타입까지다. 값 규칙·변이 경로는 판정 대상이 아니다
- 더 줄이려면 OpenAPI 스펙을 생성물로 두고 소비 측이 그걸 참조하는 방향이 있다 — 결정되면 ADR로 남긴다

**모르는 것을 아는 척하지 않는다.** 이 절이 없으면 다음 사람이 이 문서를 실제보다 믿는다.
