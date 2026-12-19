# 0104. 화면 의존성으로 pretendard · radix-ui · sonner 를 들인다

<!-- 본문의 산문은 `conventions/prose.md` 를 따른다. -->

| | |
|---|---|
| 상태 | 수용 |
| 날짜 | 2026-12-19 |
| 관련 | 스펙 0001(이메일 가입·로그인), `_workspace/12_design_spec.md`, `components.json`(shadcn new-york · neutral), ADR 0027(Figma 재현 루프) |

## 맥락

스펙 0001 은 이 저장소의 첫 화면인 가입과 로그인을 만든다. 시작할 때 `package.json` 에는 Next·React·TanStack Query·zod·Tailwind 만 있었고, 화면 부품과 글꼴과 알림을 맡을 라이브러리가 없었다.

선택지를 좁힌 제약은 셋이다.

- 디자인 규격(`12_design_spec.md`)은 글꼴을 Pretendard 로 정한다. Pretendard 는 Google Fonts 에 없으므로 `next/font/google` 로 불러올 수 없다.
- 이 저장소의 부품 생성기는 shadcn(`components.json` 의 new-york 스타일)이다. 현행 shadcn 이 내는 Button·Checkbox·Label·Separator 는 통합 패키지 `radix-ui` 를 import 한다.
- 스펙은 가입 완료를 짧은 알림(토스트)으로 보이게 하고, 그 위치는 디자인 규격이 정한다. 네트워크 실패를 같은 토스트로 보이는 것은 구현에서 정했다. 현행 shadcn 이 내는 토스트 부품은 `sonner` 를 감싼다.

## 결정

다음 세 패키지를 `dependencies` 에 둔다.

| 패키지 | 판 | 라이선스 | 쓰는 곳 |
|---|---|---|---|
| `pretendard` | `^1.3.9` | OFL-1.1 | `app/layout.tsx` 가 `next/font/local` 로 가변 글꼴 woff2 한 파일을 읽는다 |
| `radix-ui` | `^1.9.1` | MIT | `components/ui/` 의 shadcn 부품이 접근성 원시 부품으로 쓴다 |
| `sonner` | `^2.0.8` | MIT | `components/ui/sonner.tsx` 의 `Toaster` 와 화면의 `toast()` 호출 |

글꼴 파일은 빌드할 때 `node_modules` 에서 읽어 앱과 같은 출처로 내보낸다. 그래서 실행할 때 외부 글꼴 서버를 부르지 않는다.

shadcn CLI 가 부품을 더하면서 함께 설치한 `cn` 패키지와 `next-themes` 는 들이지 않았다. `cn` 은 이미 있는 `@/lib/utils` 의 `cn` 과 이름이 겹쳐 import 가 그쪽으로 바뀌었고, `next-themes` 는 다크 모드를 다루지 않는 이번 범위에서 쓰는 곳이 없었다.

## 고려한 대안

| 대안 | 기각 사유 |
|---|---|
| Pretendard 를 CDN `<link>` 로 불러온다 | 실행할 때 외부 서버를 부르게 되고, 그 서버가 느리거나 막히면 글꼴이 바뀌어 Figma 대조가 흔들린다. 의존성 하나를 줄이는 대신 외부 출처를 하나 늘린다 |
| 글꼴 파일을 `public/` 에 직접 복사한다 | 판 갱신을 손으로 해야 하고, 어느 판을 복사했는지 `package.json` 에 남지 않는다 |
| 시스템 글꼴만 쓴다 | 디자인 규격이 Pretendard 를 정했고, OS 마다 글자 폭이 달라 1440 대조에서 줄바꿈이 어긋난다 |
| `@radix-ui/react-*` 개별 패키지를 쓴다 | 현행 shadcn 생성물이 통합 패키지를 import 하므로, 개별 패키지를 쓰려면 부품을 더할 때마다 생성물을 손으로 고쳐야 한다 |
| 토스트를 직접 만든다 | 쌓임·자동 닫힘·스크린리더 알림을 새로 짜야 하고, shadcn 이 감싸는 부품을 두고 같은 일을 다시 하는 셈이다 |

## 되돌리는 비용

| 시점 | 비용 |
|---|---|
| 지금 (화면 셋) | 글꼴은 `app/layout.tsx` 와 `app/globals.css` 두 곳만 고치면 된다. `radix-ui` 와 `sonner` 는 `components/ui/` 부품 다섯과 `toast()` 를 부르는 화면 셋을 고쳐야 한다 |
| 화면이 늘어난 뒤 | 글꼴 비용은 그대로다. 반면 `radix-ui` 를 빼려면 shadcn 부품 전부를 다시 써야 하고, `sonner` 를 빼려면 `toast()` 를 부르는 모든 화면을 고쳐야 한다 |

DB 스키마와 공개 계약에는 걸리지 않는다.

## 결과

- 반영할 문서: `package.json` 과 `package-lock.json` 이 판을 고정한다. 이번 결정으로 바뀌는 코딩 규칙은 없어서 `conventions/` 는 고치지 않는다.
- 이 결정 때문에 할 수 없게 된 것: 토스트는 `sonner` 의 `toast()` 하나로만 띄운다. 다른 알림 라이브러리를 함께 들이지 않는다.
- 이 결정이 미루는 것: 다크 모드와 `next-themes` 는 다크 모드를 다루는 스펙이 생길 때 다시 정한다.

## 확정하지 않은 것

- Pretendard 의 부분 집합(subset) 글꼴로 바꿀지는 정하지 않았다. 가변 글꼴 한 파일의 전송 크기가 첫 화면 성능 목표를 넘는지 측정한 뒤에 다시 본다.
