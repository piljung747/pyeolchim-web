# h0115. React Native 를 세 번째 스택 `mobile` 로 신설한다 (frontend 변종으로 얹지 않는다)

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-11-10 |
| 관련 | `specs/0142-rn-stack-minimum.md` · ADR h0116(도구 구현 언어) · ADR 0003·0033(엔진 배포) · ADR 0008(front-dev-team) · `.harness/core/deploy.py` · `.harness/commands/install.py` |

## 맥락

하네스는 스택을 둘로 안다. 그 둘이 자료구조가 아니라 **분기문으로** 박혀 있다.

```python
STACKS = ("backend", "frontend")                                  # install.py:329
other = "frontend" if stack == "backend" else "backend"           # deploy.py:215
```

스택 감지, `graph.yaml` 의 `stack:` 값이 전부 이 2분법 위에 선다.

제약이 셋 있다.

- 대상 RN 저장소는 웹과 별도로 두기로 정해졌다(요청자 결정 2026-11-10).
- 프론트 전용 자산 중 RN 에 해로운 것이 있다. `story-check`(스토리북)·`link-design` 의
  브라우저 전제·`fe-check` 의 Tailwind 문자열 판정은 RN 저장소에서 오답이거나 미실행이다.
- `docs-router` 가 스택으로 문서를 고른다. 변종으로 얹으면 앱 작업에 웹 규약이 로드된다.

## 결정

**`mobile` 을 세 번째 스택으로 신설한다.** `deploy.py` 에 `MOBILE_*` 목록을 더하고,
`install.py`·`update.py`·`doctor.py`·`integrity_check.py`·`scan.py` 의 스택 2분기를 세 값을
의 뜻은 바꾸지 않는다.

`ci-gate.sh` 의 스택 감지는 **모바일을 먼저 본다.** RN 저장소에는 `package.json` 도
`android/settings.gradle` 도 있어서, 기존 순서(백엔드 → 프론트)로는 오판정한다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| 프론트 스택의 변종으로 얹는다 | 저장소가 별도라 한 설치본에 웹과 앱이 섞일 일이 없다. 변종의 유일한 이득(한 저장소에 둘 다 깔기)이 성립하지 않는 반면, 웹 전용 자산이 앱 저장소로 가고 `docs-router` 가 웹 규약으로 라우팅하는 손해는 그대로 남는다 |
| 스택을 자료구조로 일반화한다 (N 스택 지원) | 지금 필요한 것은 셋이고, 넷째의 실사례가 없다. 일반화는 배포 목록·마커·감지·검증을 전부 추상화해야 하는데 그 비용이 세 번째를 더하는 비용보다 크다. 넷째가 생기면 그때 일반화한다 |
| 앱용 하네스를 별도 저장소로 분리한다 | 공통 자산(에이전트 일곱·네이밍·감사·결함·스펙·ADR)이 두 벌이 된다. 이 저장소가 사본을 금하는 이유 그대로다 |
| 당분간 하네스 없이 RN 작업을 한다 | 규약도 판정기도 없이 쌓인 코드를 나중에 하네스에 맞추는 비용이 더 크다. 이 저장소가 반복해서 겪은 부류다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (미구현) | 이 ADR 폐기. 코드 변경 0 |
| `deploy.py`·`install.py` 를 고친 뒤 | 스택 분기 7개 파일 되돌리기와 회귀 케이스 삭제. 하루 안쪽 |
| 모바일 설치본이 생긴 뒤 | 그 저장소들의 `.claude/`·`.harness/` 를 프론트 스택으로 재설치해야 한다. `project.md`·`glossary.md`·`contracts.md` 는 PRESERVE 라 살아남지만, 스택 전용 자산의 교체는 사람이 확인해야 한다 |

## 결과

- 반영할 문서: `.harness/core/deploy.py`(목록) · `.harness/commands/install.py`(STACKS·마커) ·
  `.claude/skills/ci-setup/scripts/ci-gate.sh`(감지 순서) · `.claude/skills/graph-check/graph.yaml`(stack 값) ·
  `AGENTS.md`(배치 정책 표) · `README.md`(구성)
- 이 결정 때문에 **할 수 없게 된 것**: 한 저장소에 웹과 앱을 같이 두고 한 번에 설치하는 것.
  모노레포로 가려면 이 ADR 을 뒤집어야 한다.
- 이 결정이 **미루는 것**: 스택의 자료구조화(넷째가 생기면), 모바일 전용 플레이북,
  모바일 실기동·빌드 게이트. 전부 실사례가 조건이다.

## 확정하지 않은 것

- Expo 기반 RN 저장소의 감지 — 첫 대상이 bare 로 정해졌으므로(요청자 결정 2026-11-10)
  `ci-gate.sh` 는 `react-native.config.js` 와 `android/`·`ios/` 로 감지한다. Expo 저장소가
  생기면 `app.json` 의 `expo` 키를 함께 보도록 넓힌다.

  > **2026-12-08 개정 (병합 전 검토, 요청자 확정).** 감지 근거를 "RN 설정 파일(`react-native.config.*`)
  > 또는 `package.json` 의 `dependencies` 에 `react-native` 키" 로 바꾸고, `ios/`+`android/` 는 근거에서 뺀다.
  > Capacitor 처럼 웹 앱을 감싸는 저장소도 `ios/`·`android/` 를 함께 가져서, 코드 근거로 판정하는
  > `detect_stack` 이 그 웹 저장소를 mobile 로 뒤집었다. RN 앱은 설정 파일이 없어도 의존성에
  > `react-native` 가 반드시 있고, 웹 저장소에는 없다. 이 기준으로 Expo 저장소도 mobile 로 감지되므로
  > 위 `app.json` 확장은 필요 없어졌다. 판정은 Python(`core/project.py` 의 `is_rn_app`)과 셸
  > (`graph-parse.sh` 의 `graph_rn_app`) 두 곳이고, 회귀(`StackRuleSyncTest`)가 같은 입력에 같은 답을
  > 내는지 실행해 대조한다.
- 모바일 설치본에 엔진(`.harness/`)이 가는가 — 간다고 보지만 등재 커맨드 목록은
  ADR h0116 이 도구를 Python 으로 정했으므로 그 구현과 함께 확정한다.
