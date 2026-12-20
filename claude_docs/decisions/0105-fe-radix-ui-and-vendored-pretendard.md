# 0105. 화면 부품의 접근성 원시 부품으로 radix-ui 하나만 들이고, Pretendard 는 글꼴 파일 하나를 저장소에 두며, 토스트는 radix-ui 위에 직접 만든다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-12-20 |
| 관련 | 스펙 0006(BE 저장소), `_workspace/12_design_spec.md`, `components.json`(shadcn new-york), `conventions/lean.md` `## 새 의존성을 고를 때`, ADR 0026 · 0076, 폐기한 0001 브랜치의 ADR 0104 |

## 맥락

스펙 0006 은 이 저장소의 첫 화면(로그인 · 가입)과 모든 화면이 함께 쓰는 틀(헤더 · 푸터 · 토스트 · 연결 끊김 띠)을 만든다. 시작할 때 `package.json` 에는 Next · React · TanStack Query · zod · Tailwind 와 shadcn 이 쓰는 보조 패키지(`class-variance-authority` · `clsx` · `tailwind-merge` · `lucide-react` · `tw-animate-css`)만 있고, `components/ui/` 는 비어 있다.

선택지를 좁힌 제약은 다음 넷이다.

- 디자인 규격은 글꼴을 Pretendard 하나로 정했고(400 · 500 · 600 · 700), Pretendard 는 Google Fonts 에 없어서 `next/font/google` 로 불러올 수 없다.
- 디자인 규격 §5 는 버튼 · 입력칸 · 체크박스를 shadcn 부품의 변형으로 옮기라고 적는다. ADR 0026 도 컴포넌트는 디자인 시스템(`components/ui/`)을 먼저 찾게 한다. 현행 shadcn 생성물(CLI 4.24.1 기준)의 Button(Slot) · Checkbox · Label · DropdownMenu 는 통합 패키지 `radix-ui` 를 import 한다.
- 용어사전은 토스트를 컴포넌트 `Toast`, 훅 `useToast`, 갈래 `variant`(결과 모름은 `'unknownResult'`)로 확정했다. 스펙은 토스트를 화면 아래 가운데에 한 줄로 3초 보이고, 결과 모름 변형은 [다시 확인] 을 누를 때까지 남기라고 정한다(A16 · A44).
- 프로필 메뉴는 키보드 이동 · ESC 닫기 · 바깥 클릭 닫기 · 포커스 복귀가 필요한 메뉴 팝오버다. `conventions/frontend.md` 의 모달 절은 이런 접근성을 헤드리스 라이브러리에 맡기는 것을 기본 경로로 둔다.

## 결정

새 의존성은 `radix-ui` 하나만 들인다.

| 패키지 | 판 | 라이선스 | 쓰는 곳 |
|---|---|---|---|
| `radix-ui` | `^1.9.1` (dependencies) | MIT | shadcn 이 `components/ui/` 에 넣는 Button · Label · Checkbox · DropdownMenu · Field(Separator) 와, `components/common/toast/` 가 직접 감싸는 Toast 원시 부품 |

Pretendard 는 의존성으로 들이지 않는다. npm 패키지 `pretendard@1.3.9` 의 배포 파일 가운데 가변 글꼴 `dist/web/variable/woff2/PretendardVariable.woff2` 한 파일과 라이선스 파일만 저장소 `app/fonts/` 아래에 두고, `app/layout.tsx` 가 `next/font/local` 로 읽는다. 판(1.3.9)과 출처는 이 ADR 이 기록한다.

토스트는 `sonner` 를 들이지 않고 `radix-ui` 의 Toast 원시 부품 위에 직접 만든다. 표시 상태는 `ToastProvider` 의 React 상태 하나이고, 공개 이름은 용어사전의 `Toast` · `useToast` · `variant` 를 그대로 쓴다.

## 고려한 대안

후보 비교는 `conventions/lean.md` `## 새 의존성을 고를 때` 의 기준을 따른다. 확인 시점은 2026-12-20 의 npm 레지스트리다.

### 접근성 원시 부품

| 기준 | `radix-ui` 1.9.1 (채택) | `@radix-ui/react-*` 개별 패키지 | 직접 만든다 |
|---|---|---|---|
| 관리 상태 | 마지막 배포 2026-12-17 | 같은 저장소에서 함께 배포된다 | 해당 없음 |
| 호환 | peer `react ^19.0` 을 포함한다 | 같다 | 해당 없음 |
| 라이선스 | MIT | MIT | 해당 없음 |
| 보안 | `npm audit` 결과는 설치 때 구현자가 확인한다 [확인 필요] | 같다 | 해당 없음 |
| 기존 시스템과의 일치 | 현행 shadcn 생성물이 이 패키지를 import 한다 | 생성물을 부품마다 손으로 고쳐야 한다 | shadcn 생성기를 쓸 수 없다 |
| 되돌리는 비용 | `components/ui/` 부품 파일과 `components/common/toast/` 에 갇힌다 | 같다 | 메뉴 · 체크박스 · 토스트의 키보드 · 스크린리더 동작을 화면마다 다시 검증해야 한다 |

| 대안 | 기각 사유 |
|---|---|
| `@radix-ui/react-*` 개별 패키지 | shadcn 이 통합 패키지를 import 하므로 부품을 더할 때마다 생성물을 고쳐야 한다. 통합 패키지는 쓰지 않는 원시 부품을 함께 내려받지만, 번들에는 import 한 부품만 들어간다 |
| 체크박스 · 메뉴를 직접 만든다 | 체크박스는 네이티브 입력으로도 접근성을 지킬 수 있지만, 프로필 메뉴는 화살표 키 이동 · ESC · 바깥 클릭 · 포커스 복귀를 모두 새로 짜야 한다. 디자인 규격과 ADR 0026 이 shadcn 부품을 먼저 쓰게 하므로 생성기를 버릴 이유가 없다 |

### 글꼴

| 기준 | 파일 하나를 저장소에 둔다 (채택) | npm `pretendard` 1.3.9 를 의존성으로 | CDN `<link>` |
|---|---|---|---|
| 관리 상태 | 글꼴 파일은 고정된 자산이다 | 마지막 배포가 2023-11-05 로 1년이 넘었다 | 외부 서비스의 가용성에 달린다 |
| 크기 | 가변 글꼴 woff2 한 파일 | 설치 크기 약 97.7 MB, 파일 1,826 개 가운데 한 파일만 쓴다 | 없음 |
| 라이선스 | OFL-1.1. 라이선스 파일을 함께 둔다 | OFL-1.1 | OFL-1.1 |
| 보안 | 실행 코드가 없다 | 실행 코드는 없지만 설치 표면이 넓다 | 실행할 때 외부 출처를 부른다 |
| 되돌리는 비용 | `app/layout.tsx` 의 경로 한 줄과 파일 둘 | `app/layout.tsx` 의 경로 한 줄 | `app/layout.tsx` 와 CSP 설정 |

| 대안 | 기각 사유 |
|---|---|
| npm `pretendard` 를 의존성으로 둔다 (0001 브랜치의 선택) | 한 파일을 쓰려고 설치마다 약 98 MB 를 받는다. 마지막 배포가 1년을 넘어 판 갱신을 따라갈 이득도 없다. 판이 `package.json` 에 남지 않는 단점은 이 ADR 이 판과 경로를 적어서 메운다 |
| CDN `<link>` | 실행할 때 외부 서버를 부르고, 그 서버가 느리거나 막히면 글꼴이 바뀌어 Figma 대조가 흔들린다. `next.config.ts` 의 보안 헤더에 외부 글꼴 출처를 더해야 할 수도 있다 |
| 시스템 글꼴 | 디자인 규격이 Pretendard 를 정했고, OS 마다 글자 폭이 달라 대조에서 줄바꿈이 어긋난다 |

### 토스트

| 기준 | radix-ui Toast 위에 직접 만든다 (채택) | `sonner` 2.0.8 | 원시 부품 없이 직접 만든다 |
|---|---|---|---|
| 관리 상태 | `radix-ui` 와 같다 | 마지막 배포 2026-08-09 | 해당 없음 |
| 호환 | peer `react ^19.0` | peer `react ^19.0` | 해당 없음 |
| 라이선스 | MIT | MIT | 해당 없음 |
| 새 의존성 | 없음 (이미 들인 `radix-ui`) | 하나 더 | 없음 |
| 용어사전 이름과의 일치 | `Toast` · `useToast` · `variant` 를 그대로 만든다 | 공개 API 가 `Toaster` · `toast()` 라서 이름을 감싸는 래퍼가 하나 더 생긴다 | 일치한다 |
| 접근성 | 알림 영역(aria-live), 지속 시간, 마우스 · 포커스 중 일시 정지, 단축키 영역을 원시 부품이 맡는다 | 같은 수준을 제공한다 | 알림 영역과 타이머를 새로 짜고 검증해야 한다 |

| 대안 | 기각 사유 |
|---|---|
| `sonner` | 쌓기 · 밀어서 닫기처럼 이 스펙이 쓰지 않는 기능을 위해 의존성을 하나 더 들인다. 이미 들이는 `radix-ui` 에 Toast 원시 부품이 있으므로 `lean.md` 사다리 4번(이미 설치된 의존성)에서 멈춘다 |
| 원시 부품 없이 직접 만든다 | 스크린리더 알림과 일시 정지를 새로 짜야 하고, 같은 일을 하는 원시 부품이 이미 설치돼 있다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (미구현) | 이 문서와 `00_design.md` 만 고친다 |
| 구현 후 (화면 셋 · 공통 틀) | `radix-ui` 를 빼려면 `components/ui/` 부품 다섯 안팎과 `components/common/toast/` 를 다시 써야 한다. 글꼴 방식을 바꾸는 것은 `app/layout.tsx` 한 줄과 파일 둘이다. 토스트를 `sonner` 로 바꾸는 것은 `components/common/toast/` 안에 갇히고, 화면은 `useToast` 만 부르므로 고치지 않는다 |
| 화면이 늘어난 뒤 | `radix-ui` 를 빼는 비용이 shadcn 부품 수에 비례해 커진다. 글꼴과 토스트의 비용은 그대로다 |

DB 스키마와 공개 계약에는 걸리지 않는다.

## 결과

- 반영할 문서: `package.json` · `package-lock.json` 이 `radix-ui` 판을 고정한다. 코딩 규칙은 바뀌지 않으므로 `conventions/` 는 고치지 않는다.
- 이 결정 때문에 할 수 없게 된 것: 토스트는 `useToast` 하나로만 띄운다. 다른 알림 라이브러리를 함께 들이지 않는다.
- 이 결정이 미루는 것: 토스트 여러 개를 쌓아 보이는 기능은 그것을 요구하는 스펙이 생길 때 다시 정한다. 다크 모드는 다크 모드를 다루는 스펙이 생길 때 다시 정한다.

## 확정하지 않은 것

- 가변 글꼴 한 파일의 전송 크기가 첫 화면 성능 목표를 넘는지는 측정하지 않았다. 성능 목표가 생기거나 측정값이 나오면 부분 집합(subset) 글꼴로 바꿀지를 다시 본다.
- `radix-ui` 와 shadcn 생성물의 `npm audit` 결과는 설치 때 구현자가 확인한다. high 이상이 나오면 이 ADR 을 다시 연다.
- radix-ui Toast 는 마우스가 올라가 있거나 포커스가 있는 동안 타이머를 멈춘다. 스펙 A44 의 '3초 뒤 사라진다' 를 e2e 가 판정할 때 이 일시 정지가 흔들림을 만들면 다시 본다.
