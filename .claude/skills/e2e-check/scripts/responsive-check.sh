#!/usr/bin/env bash
# 브레이크포인트 기반 반응형 디자인 검증의 브라우저 쪽 실행기 (스펙 0037 · ADR 0070). render-shot.sh 를 viewport 마다 돌려
# 렌더·DOM 측정·overlay·difference 를 모으고 viewport 별 판정표를 만든다. Figma MCP 는 부르지 않는다: 참조 고정은 호출자 몫이다.
#
# 사용법: responsive-check.sh [<프로젝트>] --route=<경로>[,…] [옵션]
#   --route=<경로>[,…]         대상 화면. 없으면 --changed-since 가 있어야 한다. 화면을 지어내지 않는다
#   --profile=<이름>[,…]       all(기본) | mobile | tablet | desktop | none(사용자 viewport·경계값만)
#   --viewport=[이름=]<WxH>    사용자 viewport 추가 (반복 가능)
#   --boundary                 브레이크포인트 경계의 -1 · 기준 · +1 을 더한다
#   --frame=<프로파일>=<노드>:<WxH>[:<참조.png>]  명시 프레임. 화면이 하나일 때만 쓴다. 후보를 승인하는 통로이기도 하다
#   --component=<CSS 셀렉터>   측정을 그 요소로 좁힌다. 프레임 단위 비교가 아니므로 디자인은 NOT_VERIFIABLE 이다
#   --changed-since=<rev>      바뀐 화면만 고른다. 공통 소스가 바뀌면 전체다. 건너뛴 화면은 SKIPPED 이고 PASS 가 아니다
#   --no-visual / --no-layout  시안 비교 재료 / DOM 측정을 끈다
#   --mask=<CSS 셀렉터>        동적 요소 가림 (반복 가능). 보고서에 기록된다
#   --concurrency=<N>          동시 브라우저 수 (기본 2). 세션을 실으면 1 이다
#   --retry=<N>                실패한 viewport 재시도 횟수 (기본 1)
#   --resume                   직전 실행에서 끝난 viewport 를 건너뛴다
#   --plan                     실행하지 않고 계획만 낸다
#   --report-only              렌더 없이 측정 파일과 design-comparer 결과로 보고서를 다시 만든다
#   --previous=<디렉토리>      직전 대조의 --out. 보고서에 전후 건수와 해소·여전함·새로 발견을 낸다
#   --record-ref=<참조명>=<노드>[@<파일 키>]  받은 참조를 캐시 기록에 남긴다
#   --record-figma-failure=<사유>  Figma MCP 실패를 기록한다. 보고서가 사유를 낸다
#   --base=<URL> --app=<앱> --out=<디렉토리> --ref-dir=<디렉토리> --wait=<ms> --screen-height=<H>
#   --cookie=NAME=VALUE --storage-state=<파일> --local-storage=KEY=VALUE --hide=<셀렉터> --motion   render-shot 과 같다
#
# 설정: .harness/harness.yaml 의 design_compare.responsive. 산출: <out>/report.md · report.json · run-state.json
# 종료 코드: 0 FAIL 없음(NOT_VERIFIABLE 은 남을 수 있다) / 1 FAIL 또는 렌더 실패 / 2 미실행
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
case "${1:-}" in -h|--help) sed -n '2,27p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;; esac
command -v node >/dev/null 2>&1 || { echo "미실행: node 가 없다" >&2; exit 2; }
# 인자를 파일로 넘긴다. Git Bash 가 --route=/login 을 Windows 경로로 바꿔 넘기는 것을 막는다 (render-shot 과 같은 이유)
ARGF="$(mktemp)"
trap 'rm -f "$ARGF"' EXIT
# 파일로 넘기면 변환도 일어나지 않으므로 경로 인자는 여기서 node 가 읽는 형태로 바꾼다 (/tmp 처럼 드라이브 없는 MSYS 경로)
native() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else printf '%s' "$1"; fi; }
for a in "$@"; do
  case "$a" in
    --out=/*|--ref-dir=/*|--storage-state=/*|--previous=/*) printf '%s=%s\n' "${a%%=*}" "$(native "${a#*=}")" ;;
    -*) printf '%s\n' "$a" ;;
    *) native "$a"; printf '\n' ;;
  esac
done > "$ARGF"
node "$HERE/responsive-check.cjs" "$ARGF" "$HERE"
