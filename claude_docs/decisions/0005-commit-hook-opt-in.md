# 0005. 커밋 게이트 훅은 옵트인 — 하네스가 설치하지 않는다

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-08-12 |
| 관련 | ADR 0003, ADR 0004, `.harness/README.md` (옵트인 레시피) |

## 맥락

검증 게이트(`harness check --strict`, `verify.sh`, `fe-check.sh`)는 전부 있는데
**부르는 것을 잊으면 그만**이다 — 강제 지점이 없다 (백로그 P2-5). 강제 지점
후보는 셋: git pre-commit 훅 / Claude Code hooks (`settings.json`) / CI.

선택지를 좁힌 제약:

- **설치 계약** — `harness-install` 은 문서·하네스 파일·jar 만 다룬다.
  `.git/hooks` 와 git config 는 대상 git 내부라 계약 밖이다.
- **`settings.json` 은 배포하지 않는다** — 대상의 플러그인·권한 설정 소유권이
  대상 팀에 있다 (install.sh 가 처음부터 제외).
- **훅 비용** — selftest 는 분 단위, smoke 는 실기동이라 커밋 빈도에 맞지 않는다.
  `check --strict --no-build`(정책·공유 파일 판정만, 컴파일 생략)가 훅 감의
  경로로 이미 존재한다. 실측(2026-08-12, scen-test — 3앱 멀티모듈): 변경 1건
  0.53s / 클린 트리 0.59s — 커밋 빈도에 충분히 가볍다.
- 훅은 팀 정책이다 — 도구가 강요하면 `--no-verify` 우회가 습관이 되고,
  우회가 습관이 되면 게이트 자체가 신뢰를 잃는다.

## 결정

훅을 하네스가 자동 설치하지 않는다. 대신 **옵트인 레시피를 문서화**한다
(`.harness/README.md`) — 원하는 팀이 대상 저장소에서 직접 건다:

```bash
printf '#!/bin/sh\n./harness check --strict --no-build\n' > .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

프론트 저장소는 엔진 미배포(ADR 0003)라 대응 게이트가 `fe-check.sh` 인데,
타입체크·빌드가 걸려 pre-commit 비용으로는 크다 — 훅이 아니라 CI 자리다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| `install.sh` 가 pre-commit 을 자동 설치 | 설치 계약 위반 — `.git/` 내부는 하네스 소유가 아니다. 팀 정책(훅 강제 여부)을 도구가 결정하게 된다 |
| `core.hooksPath` 를 하네스 디렉토리로 지정 | 자동 설치보다 침습적 — 대상의 **기존 훅 전부**를 가로챈다 |
| Claude Code hooks (`settings.json`) | `settings.json` 미배포(대상 소유). 하네스 저장소 자체용으로도 selftest 가 분 단위라 편집 단위 훅 비용이 안 맞고, 결정적 강제 지점은 세션 안이 아니라 커밋/CI 경계다 |
| CI 게이트를 하네스가 생성 | 정석 자리는 맞지만 대상마다 CI 스택이 달라 하네스가 만들 수 없다 (추측 금지). CI 도입 시 이 레시피의 명령을 그대로 게이트로 쓴다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (옵트인 유지) | 0 |
| 자동 설치로 바꾼다면 | `install.sh` 훅 설치 블록 + selftest 회귀 + `harness-install/SKILL.md` 계약 문구 개정 + 기존 훅 보유 대상과의 충돌 정책 |

## 결과

- 반영할 문서: `.harness/README.md` 옵트인 레시피 절 (실제로 반영), `harness_docs/10-CURRENT-STATE.md` §1 Hook 행
- 이 결정 때문에 **할 수 없게 된 것**: "모든 대상이 커밋 게이트를 가진다"는 보장 — 옵트인이므로 없는 대상이 존재한다
- 이 결정이 **미루는 것**: CI 도입 시 게이트 표준화 (그때 이 레시피의 명령이 CI 로 이사)

## 확정하지 않은 것

- ~~`check --strict --no-build` 의 실측 소요~~ **실측 완료 (2026-08-12)** —
  scen-test 에서 변경 1건 0.53s / 클린 트리 0.59s. 맥락 절에 반영했다.
- CI 도입 여부·시점 — 대상 팀 결정. 도입되면 훅이 아니라 CI 가 정석 강제 지점이다.
