---
description: 개발 산출물 12종(ERD·테이블·API·시퀀스·용어사전·에러 코드·배치·모니터링·외부연동·배포·환경설정·구성도)과 운영 매뉴얼 입구 생성·갱신·정합성 판정 (harness dev-docs)
argument-hint: [build|check|flows-propose|status] [--fe=<프론트 경로>] [--only=…|--changed|--service=…]
disable-model-invocation: true
---

`dev-docs` 스킬을 실행한다. 절차 본문은 스킬에 있으므로 여기서 반복하지 않는다.
이 커맨드는 **인자를 받아 수동으로 트리거**하는 진입점일 뿐이다.

입력: `$ARGUMENTS`

## 처리 순서

**1. 실행**: 대상은 현재 작업 디렉토리(백엔드 저장소)다. 인자가 없으면 `build` 다.

```bash
bash .claude/skills/dev-docs/scripts/dev-docs.sh <동작> [옵션]
```

**2. 보고**: 종료 코드를 그대로 읽는다. `0` 통과 / `1` 판정 실패·거부(항목을 그대로 옮긴다) /
`2` 미실행(사유를 명시한다. **통과로 적지 않는다**).

## 주의

- ERD 는 HTML 캔버스다. 관계 안내 문구는 생성 전에 사람에게 묻고, FK 제약 없는 관계의 근거는 `erd/erd-guides.json` 에 적는다 (스펙 0079).
- 시퀀스는 `sequences/flows.json` 에서 사람이 확정한 흐름만 생성한다. 후보는 `flows-propose` 가 만든다.
