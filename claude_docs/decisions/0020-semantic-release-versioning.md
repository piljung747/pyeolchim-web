# 0020. 시멘틱 릴리즈 — release-please 릴리스 PR 방식, 태그는 서비스별 `{service}-v{semver}`

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-08-22 |
| 관련 | ADR 0004, ADR 0019, `conventions/build.md` §버전 관리·§Git/CI |

## 맥락

요청자가 CI 게이트(ADR 0019)에 이어 **시멘틱 릴리즈 기반 버전 관리**를 지시했다.
`conventions/build.md` 가 미뤄둔 자리다 — 서비스별 SemVer 원칙은 있는데 Git tag 형식
(`{service}-v{semver}`)이 "확정 전"이고, CI 이미지 태그는 `v${{ github.run_number }}`
로 버전과 무관하게 돌고 있다. 버전을 올리는 주체·시점·근거가 없어서 실행마다 갈린다.

선택지를 좁힌 제약:

- **서비스별 SemVer 가 기존 규칙이다** (`build.md` Do not: "모노레포 루트 단일 버전으로
  전 서비스를 묶지 않는다"). BE 는 Gradle 멀티모듈이라 저장소 하나에 배포 단위가
  여럿이다 — 단일 패키지 전제의 도구는 그대로 안 맞는다.
- **커밋·태그는 검토 경계다** (ADR 0004) — 개발 중 git 쓰기는 사람 몫이다. 릴리스
  자동화가 이 선을 넘으려면, 최소한 **사람의 승인 지점이 릴리스 확정 앞에** 있어야 한다.
- **GitHub Actions 전제** (ADR 0019 와 같은 실측 근거 — `v${{ github.run_number }}`).
- **커밋 메시지가 이미 Conventional Commits 다** — 이 저장소와 페어 프로젝트의 이력이
  전부 `feat(...)`·`fix(...)`·`chore(...)` 모양이다. 버전 산정의 입력이 이미 실천되고
  있고 문서만 없다 (`selectSum`·번호 대역과 같은 부류).
- **BE 저장소에 Node 런타임을 도입하지 않는다** — 엔진이 표준 라이브러리만 쓰는 Python
  인 것과 같은 저울. 릴리스 도구가 저장소에 devDependency 로 들어오면 그 순간 BE 도
  npm 생태계를 끌고 다닌다.

## 결정

넷을 정한다.

**1. 도구는 release-please (매니페스트 모드, GitHub Action)다.** 동작: Conventional
Commits 를 읽어 다음 버전을 산정하고(feat→MINOR · fix→PATCH · `!`/BREAKING→MAJOR)
**릴리스 PR**(버전·CHANGELOG 갱신)을 만들어 유지한다. **사람이 그 PR 을 머지해야**
태그와 GitHub Release 가 생긴다 — 릴리스 확정 앞에 사람의 승인 지점이 서고, 이것이
ADR 0004 의 검토 경계와 정합하는 유일한 모양이다. 시멘틱 릴리즈의 실천(커밋 규약 →
자동 버전 산정 → 태그·체인지로그)은 동일하다.

**2. 버전 단위와 태그 형식.** BE 는 **서비스별 컴포넌트**(`apps/*` 실물 감지) — 태그
`{service}-v{semver}` 로 `build.md` 의 "확정 전" 후보를 확정한다. 버전 산정은 그
서비스 디렉토리를 건드린 커밋만 반영된다 (release-please 매니페스트 모드의 경로
필터). FE 는 단일 컴포넌트 — 태그 `v{semver}`, `package.json` 버전이 함께 오른다
(release-type: node). **공유 모듈(common·internal-client·external-client)은 컴포넌트로
만들지 않는다** — 그 버전 정책은 `build.md` 미결 그대로다 (모르는 것을 규칙으로
만들지 않는다).

**3. Conventional Commits 를 버전 산정의 공식 입력으로 확정한다** (`conventions/build.md`
에 명문화). 이미 실천되던 관례의 문서화다 — 새 규칙이 아니라 규칙의 실재를 적는 것.

**4. 도입 통로는 CI 게이트와 같다 (ADR 0019 결정 5).** `ci-setup.sh` 에 `--release`
모드를 얹는다 — `harness-release.yml` 워크플로 + `release-please-config.json` +
`.release-please-manifest.json`(전 컴포넌트 0.1.0 시드)을 렌더한다. 기존 릴리스
파일이 있으면 덮지 않고 거부한다. 신규 프로젝트는 스캐폴딩 `--release`, 기존
프로젝트는 `/ci-setup --release`. 워크플로에 버전 로직을 적지 않는다 — 액션 호출
한 번뿐이고, 컴포넌트 구성은 config JSON 이 담는다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| semantic-release (npm 도구) | ①태그·CHANGELOG 를 CI 봇이 **사람 승인 없이 직접 푸시** — 릴리스 확정 앞에 검토 지점이 없다 (ADR 0004 의 선과 충돌) ②단일 패키지 전제라 BE 서비스별 SemVer 에는 monorepo 플러그인 + 서비스마다 package.json 스텁이 필요하다 — Gradle 저장소에 이질 구조 강요 ③BE 저장소에 Node 런타임·devDependency 도입. FE 한정으로는 자연스럽지만 그러면 두 스택의 릴리스 모양이 갈라진다 |
| 수동 태깅 + Gradle 플러그인(axion 등) | 버전 산정이 다시 사람 판단이 된다 — "시멘틱 릴리즈 적용" 요청이 자동화하려는 바로 그 자리. 커밋 규약이 이미 있는데 안 읽는 셈 |
| 루트 단일 버전 (저장소당 태그 하나) | `build.md` Do not 위반 — 서비스 하나의 fix 가 무관한 서비스 전부의 버전을 올린다. breaking 판정이 서비스 경계와 어긋난다 |
| 릴리스 워크플로에 버전 산정 스크립트 자작 | Conventional Commits 파싱·merge-base·모노레포 경로 필터를 전부 재발명 — 유지 비용이 도구 채택보다 크고, 자작 파서의 엣지가 곧 오탐이다 |
| 공유 모듈도 컴포넌트로 | 버전 정책(독립 SemVer vs 소비 서비스 종속)이 `build.md` 미결이다 — 정책 없이 태그부터 만들면 지우는 게 더 비싸다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (렌더 전) | 0. ADR 폐기 + ci-setup `--release` 코드 제거 |
| 대상 채택 후 · 첫 릴리스 전 | 렌더된 파일 3개 삭제 — 대상 영향 그것뿐 |
| 태그가 쌓인 후 | 태그 형식이 소비자(배포·이미지 태깅)와 계약이 된다 — 형식 변경은 소비자 전부 수정. 도구 교체는 가능하되 기존 태그·매니페스트 버전을 새 도구가 이어 읽어야 한다 |

## 결과

- 반영할 문서: `conventions/build.md` (태그 형식 확정 · Conventional Commits 명문화 ·
  릴리스 절), `ci-setup` SKILL.md·`commands/ci-setup.md`, 스캐폴딩 2종 문서,
  `harness_docs/04·10`, selftest 회귀 (⑮-2aq)
- 이 결정 때문에 **할 수 없게 된 것**: 사람 승인 없는 자동 릴리스 (릴리스 PR 머지가
  필수 관문이다) · 루트 단일 버전
- 이 결정이 **미루는 것**: 이미지 태그의 `v${{ github.run_number }}` → SemVer 전환
  (태그가 생겼으니 소비할 수 있게 됐다 — 배포 배선은 ADR 0019 가 미룬 것과 같은 자리) ·
  공유 모듈 버전 정책 (`build.md` 미결 그대로)

## 확정하지 않은 것

- **릴리스 PR 위에서 CI 게이트가 안 돈다** — `GITHUB_TOKEN` 이 만든 PR 은 다른
  워크플로를 트리거하지 않는 GitHub 제약. PAT/GitHub App 토큰 도입은 시크릿 운영이
  걸린 팀 결정이라 템플릿 주석과 사람 몫 안내로 남긴다.
- 매니페스트 시드는 전 컴포넌트 `0.1.0` 이다 — 이미 태그·버전이 있는 프로젝트는
  사람이 매니페스트를 실제 버전으로 맞춘 뒤 커밋한다 (도구가 추측하지 않는다).
- release-please 액션 버전 고정(v4) — 액션 생태계의 breaking 은 팀이 갱신 시점을
  정한다 (템플릿 주석).
