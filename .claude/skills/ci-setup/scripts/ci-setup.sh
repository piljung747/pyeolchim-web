#!/usr/bin/env bash
# CI 게이트·릴리스 워크플로를 대상에 렌더한다 (ADR 0019 게이트 · ADR 0020 릴리스 — 생성기).
#
# 사용법: ci-setup.sh <대상> [--stack=backend|frontend] [--release] [--no-review]
#   기본       : 게이트 워크플로 두 벌을 렌더한다 (ADR 0019) — harness-gate.yml 이
#                코드 변경을, harness-gate-base-change.yml 이 base 브랜치 변경을
#                받는다. 트리거가 워크플로 단위라 한 파일에 두면 제목·본문 편집이
#                실행을 만들어 직전 성공을 skipped 로 덮는다 (이슈 #127)
#   --release  : 릴리스 한 벌(harness-release.yml + release-please 설정·매니페스트 +
#                BE 서비스별 version.txt 시드)도 렌더. 게이트가 이미 있으면 게이트는
#                건너뛰고 릴리스만 얹는다 (ADR 0020)
#   --add-review: **이미 있는** harness-gate.yml 에 컨벤션 리뷰 잡만 덧붙인다. 나머지
#                내용은 건드리지 않는다 — 대상이 손본 러너·브랜치 필터·실기동 잡이
#                남는다. 이미 리뷰 잡이 있으면 거부한다 (ADR 0047 · 스펙 0019)
#   --no-review: 리뷰 잡을 아예 렌더하지 않는다. 컨벤션 리뷰를 쓰지 않기로 한 저장소의
#                통로다 — 잡이 없으면 체크도 코멘트도 생기지 않는다. 나중에 켜는 것은
#                --add-review 이므로 둘이 짝을 이룬다. 기본값은 렌더하는 쪽이다 (이슈 #106).
#                **신규 렌더에만 적용된다** — 게이트가 이미 있으면 이 옵션과 무관하게
#                거부한다(남의 CI 를 덮지 않는다). 이미 깔린 리뷰 잡을 빼는 것은
#                사람이 harness-gate.yml 에서 지우는 일이고, 이 생성기가 하지 않는다
#   스택을 안 주면 대상 실물에서 감지한다 (settings.gradle / package.json / 스킬 실존).
#
# 종료 코드: 0 적용 / 1 거부(사유 출력)
#
# 하는 일: GitHub Actions 워크플로 렌더 (근거는 conventions/build.md §Git/CI 실측).
#   이미 있는 파일은 **덮지 않고 거부한다** — 남의 CI 를 조용히 바꾸지 않는다 (ADR 0009 저울).
# 하지 않는 일: install.sh 배선(갱신이 대상 CI 를 바꾸면 안 된다) · 커밋(사람 몫 —
#   ADR 0004) · CI 도입 결정(ADR 0005 그대로 대상 팀 몫) · 태그·릴리스 생성(릴리스
#   PR 머지는 사람이다 — ADR 0020).
set -euo pipefail

SELF_DIR="$(cd "$(dirname "$0")" && pwd)"
TPL_DIR="$SELF_DIR/../templates"

DST=""; STACK=""; RELEASE=0; ADD_REVIEW=0; NO_REVIEW=0
for a in "$@"; do
  case "$a" in
    --stack=*) STACK="${a#--stack=}" ;;
    --release) RELEASE=1 ;;
    --add-review) ADD_REVIEW=1 ;;
    --no-review)  NO_REVIEW=1 ;;
    -h|--help) sed -n '2,26p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a" >&2; exit 1 ;;
    *)         DST="$a" ;;
  esac
done
[ -n "$DST" ] || { echo "오류: 대상 경로가 필요하다 — ci-setup.sh <대상>" >&2; exit 1; }
# 한 번의 실행이 리뷰 잡을 붙이면서 동시에 빼는 것은 뜻이 서지 않는다.
[ "$ADD_REVIEW" = 1 ] && [ "$NO_REVIEW" = 1 ] && {
  echo "오류: --add-review 와 --no-review 를 함께 줄 수 없다 — 하나는 켜고 하나는 끈다" >&2; exit 1; }
cd "$DST" 2>/dev/null || { echo "오류: 대상 디렉토리 없음 — $DST" >&2; exit 1; }

# 스택 감지 — 실물에서 읽는다 (포트·경로·로그인 모양 감지와 같은 규율)
if [ -z "$STACK" ]; then
  if [ -f settings.gradle ] || [ -d .claude/skills/new-backend-api ]; then STACK=backend
  elif [ -f package.json ] || [ -d .claude/skills/new-frontend-domain ]; then STACK=frontend
  else
    echo "거부: 스택을 감지할 수 없다 (settings.gradle 도 package.json 도 없다) — --stack= 로 지정한다" >&2
    exit 1
  fi
fi
case "$STACK" in backend|frontend) ;; *) echo "오류: --stack 은 backend|frontend — '$STACK'" >&2; exit 1 ;; esac

# 게이트가 부를 정의가 있어야 한다 — 하네스 미설치 대상에 워크플로만 깔면
# ci-gate 가 매 PR 미실행으로 끝나는 죽은 게이트가 된다.
[ -f .claude/skills/graph-check/graph.yaml ] || {
  echo "거부: graph.yaml 이 없다 — 하네스가 설치된 프로젝트가 아니다 (harness-install 먼저)" >&2
  exit 1; }

DONE=""

RTPL_JOB="$TPL_DIR/review-job.yml"
REVIEW_MARK="  review:"

# ── 트리거 갱신 (ADR 0047 개정 · 이슈 #127) ──────────────────────
# 드래프트를 해제한 순간(ready_for_review)에도 판정이 다시 돌아야 한다. 기본 트리거
# 세 가지만으로는 그 이벤트가 오지 않는다.
#
# base 브랜치를 바꾼 순간(edited + changes.base)은 **같은 워크플로 파일에 두지 않는다.**
# 트리거는 워크플로 단위라, `edited` 를 받아 두고 잡 수준 `if` 로 제목·본문 편집을 거르면
# 실행은 이미 만들어진 뒤여서 잡이 skipped 로 끝난다. PR 의 Checks 목록은 같은 워크플로의
# 가장 최근 실행을 보여주므로, 제목만 고쳐도 직전 성공이 그 skipped 로 덮인다 (이슈 #127).
# 그래서 base 변경은 harness-gate-base-change.yml 이 따로 받는다.
#
# 신규 렌더는 템플릿이 이미 이 모양을 갖고 있고, 아래 함수들은 **이미 깔린 대상**의
# 워크플로를 고친다. 하네스가 렌더한 기본 모양일 때만 고친다 — 대상이 손댄 `on:` 이나
# 조건은 건드리지 않고 사람이 할 일로 안내한다 (ADR 0009 저울: 남의 CI 를 조용히 바꾸지
# 않는다).
TRIGGER_TYPES="    types: [opened, synchronize, reopened, ready_for_review]"
# 1.12.1~1.14.1 이 렌더한 모양 — 이 세 줄이 이슈 #127 의 증상을 만든다.
OLD_TRIGGER_TYPES="    types: [opened, synchronize, reopened, ready_for_review, edited]"
OLD_GATE_GUARD="    if: github.event.action != 'edited' || github.event.changes.base != null"
OLD_REVIEW_GUARD="      (github.event.action != 'edited' || github.event.changes.base != null)"
BASE_OUT=".github/workflows/harness-gate-base-change.yml"

# 0 = 고쳤다 / 1 = 고칠 자리가 아니다(이미 있거나 모양이 다르다)
patch_on_types() {
  f="$1"
  grep -qE '^[[:space:]]+types:' "$f" && return 1
  grep -qE '^on:[[:space:]]*$' "$f" || return 1
  grep -qE '^  pull_request:[[:space:]]*$' "$f" || return 1
  awk -v t="$TRIGGER_TYPES" '
    /^  pull_request:[[:space:]]*$/ && !d {
      print
      print "    # ready_for_review — 드래프트를 해제한 순간."
      print "    # base 변경(edited)은 harness-gate-base-change.yml 이 받는다."
      print t
      d = 1
      next
    }
    { print }
  ' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
}

# 이미 `edited` 를 받고 있는 워크플로에서 그 트리거를 걷어낸다 (이슈 #127).
strip_edited_type() {
  f="$1"
  grep -qxF "$OLD_TRIGGER_TYPES" "$f" || return 1
  awk -v old="$OLD_TRIGGER_TYPES" -v new="$TRIGGER_TYPES" '
    /^jobs:[[:space:]]*$/ { j = 1 }
    !j && /^    #/ && /edited/ { next }
    $0 == old {
      print "    # base 변경(edited)은 harness-gate-base-change.yml 이 받는다."
      print new
      next
    }
    { print }
  ' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
}

# 잡 수준 가드는 실행 생성 자체를 막지 못하므로 남겨 둘 이유가 없다 (이슈 #127).
strip_gate_guard() {
  f="$1"
  grep -qxF "$OLD_GATE_GUARD" "$f" || return 1
  awk -v old="$OLD_GATE_GUARD" '
    /^    # 제목·본문만 고친 PR 은 다시 판정하지 않는다/ { next }
    $0 == old { next }
    { print }
  ' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
}

strip_review_guard() {
  f="$1"
  grep -qxF "$OLD_REVIEW_GUARD" "$f" || return 1
  awk -v old="$OLD_REVIEW_GUARD" '
    $0 == old { d = 1; next }
    d && /^      && github\.event\.pull_request\.draft == false$/ {
      print "      github.event.pull_request.draft == false"
      d = 0
      next
    }
    { print }
  ' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
}

# base 변경 전용 워크플로를 렌더한 게이트에서 파생시킨다 — 판정 본문은 한 벌만 적는다.
# 이미 있으면 덮지 않는다 (남의 CI 를 덮지 않는다 · ADR 0009).
render_base_change() {
  src="$1"
  [ -f "$BASE_OUT" ] && return 1
  grep -qE '^name: harness-gate$' "$src" || return 1
  awk '
    BEGIN {
      print "# base 브랜치 변경 전용 게이트다 — 본문은 harness-gate.yml 과 같은 판정을 돌린다."
      print "#"
      print "# 두 파일로 가른 이유는 트리거가 워크플로 단위이기 때문이다. base 변경은 `edited`"
      print "# 이벤트로 오는데 같은 이벤트가 제목·본문 편집에도 오고, `on:` 에서는 둘을 가려낼 수"
      print "# 없다. 한 파일에 두면 제목만 고쳐도 실행이 만들어져 잡이 skipped 로 끝나고, PR 의"
      print "# Checks 목록은 같은 워크플로의 가장 최근 실행을 보여주므로 직전 성공이 덮인다."
      print "#"
      print "# 이 워크플로의 체크는 브랜치 보호의 필수 항목으로 걸지 않는다 — base 를 바꾸지 않은"
      print "# PR 에서는 영영 돌지 않으므로, required 로 걸면 모든 PR 이 오지 않는 체크를 기다린다."
      print "#"
      print "# harness-gate.yml 을 손보면(러너·브랜치 필터·실기동 잡) 이 파일도 같이 손본다."
      print "# 생성기는 렌더 시점에 같은 내용을 파생시킬 뿐, 그 뒤의 편집을 따라오지 않는다."
    }
    /^name: harness-gate$/ && !n { print "name: harness-gate-base-change"; n = 1; next }
    /^on:[[:space:]]*$/ { inon = 1; print; next }
    /^jobs:[[:space:]]*$/ { inon = 0 }
    inon && /^    types:/ {
      print "    # base 를 바꾼 순간에만 판정을 다시 돌린다. edited 는 제목·본문을 고칠 때도"
      print "    # 오므로 잡마다 changes.base 로 거른다 — 그때 이 워크플로의 잡은 skipped 가"
      print "    # 되지만, 코드 변경을 판정하는 harness-gate.yml 의 실행은 만들어지지 않으므로"
      print "    # 그쪽 체크의 직전 결과는 그대로 남는다."
      print "    types: [edited]"
      next
    }
    inon && /^    #/ { next }
    /^  gate:[[:space:]]*$/ {
      print
      print "    if: github.event.changes.base != null"
      next
    }
    /^      github\.event\.pull_request\.draft == false$/ {
      print "      github.event.changes.base != null"
      print "      && github.event.pull_request.draft == false"
      next
    }
    { print }
  ' "$src" > "$BASE_OUT"
}

# 리뷰 스텝의 미실행 접기 (이슈 #106) — 증상이 나는 곳은 **이미 잡을 받은 저장소**이고
# 워크플로 파일은 하네스 갱신이 덮지 않는다. 그래서 트리거 갱신과 같은 통로로 고친다.
#
# 종료 코드를 그대로 스텝 결과로 넘기면 설정에 따른 미실행(2)까지 스텝 실패가 되고,
# `continue-on-error` 는 워크플로 전체 결론만 성공으로 유지할 뿐 그 잡의 체크 런은
# `failure` 로 남는다 — 자격증명 없는 저장소의 PR 마다 빨간 X 가 뜬다.
# 3(모델 호출 실패)은 접지 않는다. 사람이 볼 수 있어야 조치가 일어난다.
patch_review_step() {
  f="$1"
  grep -q 'pr-review\.sh' "$f" || return 1
  # 이미 접고 있으면 손대지 않는다.
  grep -qE '^ +\[ "\$rc" = 2 \] && exit 0$' "$f" && return 1
  # 하네스가 렌더한 기본 모양일 때만 고친다 — 대상이 인자를 바꿨으면 사람 몫이다.
  grep -qE '^ +--timeout=900$' "$f" || return 1
  grep -qE '^ +mkdir -p _workspace$' "$f" || return 1
  awk '
    /^ +mkdir -p _workspace$/ && !m {
      print; match($0, /^ +/); ind = substr($0, 1, RLENGTH)
      print ind "rc=0"
      m = 1
      next
    }
    /^ +--timeout=900$/ && m && !t {
      print $0 " || rc=$?"
      match($0, /^ +/); ind2 = substr($0, 1, RLENGTH)
      # 들여쓰기는 `bash` 줄 기준으로 돌린다 — 인자 줄은 두 칸 더 들어가 있다.
      base = substr(ind2, 1, length(ind2) - 2)
      print base "# 2 = 설정에 따른 미실행. 이 노드는 판정하지 않으므로 실패 상태가 없다."
      print base "# 3(모델 호출 실패)은 접지 않는다 — 사람이 봐야 조치가 일어난다."
      print base "[ \"$rc\" = 2 ] && exit 0"
      print base "exit \"$rc\""
      t = 1
      next
    }
    { print }
    END { exit (m && t) ? 0 : 1 }
  ' "$f" > "$f.tmp" || { rm -f "$f.tmp"; return 1; }
  mv "$f.tmp" "$f"
}

# 걷어낸 base 변경 대응을 별도 파일이 받는다. 이 파일이 없으면 base 를 바꿔도 재판정이
# 돌지 않으므로, 트리거 정리와 반드시 짝으로 간다. **리뷰 잡을 붙인 뒤에** 부른다 —
# 사본은 파생 시점의 게이트 본문을 그대로 뜬다.
base_change_step() {
  f="$1"
  if render_base_change "$f"; then
    TRIG_DONE="$TRIG_DONE
  - $BASE_OUT 신설 — base 변경만 받는 별도 워크플로 (이슈 #127)"
  elif [ ! -f "$BASE_OUT" ]; then
    TRIG_LEFT="$TRIG_LEFT
  - $BASE_OUT 을 사람이 만든다 — $f 의 모양이 하네스 기본과 달라 파생시키지 못했다.
    이 파일이 없으면 base 브랜치를 바꿔도 판정이 다시 돌지 않는다 (이슈 #127)"
  fi
}

# 갱신 함수를 돌리고 무엇이 남았는지 사람에게 알린다.
retrigger() {
  f="$1"
  TRIG_DONE=""; TRIG_LEFT=""
  # 이슈 #127 — edited 를 받는 동안에는 제목·본문 편집만으로 실행이 생성돼 잡이 skipped 가
  # 되고, 그 skipped 가 PR Checks 에서 직전 성공을 덮는다. 트리거와 잡 가드를 함께 걷어낸다.
  if strip_edited_type "$f"; then
    TRIG_DONE="$TRIG_DONE
  - on.pull_request.types 에서 edited 제거 — 제목·본문 편집이 실행을 만들지 않는다 (이슈 #127)"
  fi
  if patch_on_types "$f"; then
    TRIG_DONE="$TRIG_DONE
  - on.pull_request.types 에 ready_for_review 추가"
  elif ! grep -qxF "$TRIGGER_TYPES" "$f"; then
    TRIG_LEFT="$TRIG_LEFT
  - $f 의 \`on.pull_request\` 에 아래 한 줄이 있는지 사람이 확인한다
$TRIGGER_TYPES"
  fi
  if strip_gate_guard "$f"; then
    TRIG_DONE="$TRIG_DONE
  - gate 잡의 제목·본문 편집 제외 조건 제거 (이슈 #127)"
  fi
  if grep -qE '^  review:[[:space:]]*$' "$f"; then
    if patch_review_step "$f"; then
      TRIG_DONE="$TRIG_DONE
  - review 스텝이 설정에 따른 미실행(2)을 체크 실패로 표시하지 않게 수정 (이슈 #106)"
    elif ! grep -qE '^ +\[ "\$rc" = 2 \] && exit 0$' "$f"; then
      TRIG_LEFT="$TRIG_LEFT
  - $f 의 review 스텝이 종료 코드 2 를 성공으로 접는지 사람이 확인한다 (안 접으면
    자격증명 없는 저장소의 PR 마다 체크가 빨간 X 로 남는다 — 이슈 #106)
    rc=0; bash ... || rc=\$?; [ \"\$rc\" = 2 ] && exit 0; exit \"\$rc\""
    fi
    if strip_review_guard "$f"; then
      TRIG_DONE="$TRIG_DONE
  - review 잡의 제목·본문 편집 제외 조건 제거 (이슈 #127)"
    fi
  fi
  # 남은 조건이 있으면 증상이 그대로다 — 사람이 봐야 한다.
  if grep -q 'changes\.base' "$f"; then
    TRIG_LEFT="$TRIG_LEFT
  - $f 에 changes.base 조건이 남아 있다. 하네스가 렌더한 모양이 아니어서 걷어내지 못했다 —
    그대로 두면 제목·본문 편집이 실행을 만들어 직전 성공을 skipped 로 덮는다 (이슈 #127)"
  fi
}

# ── 리뷰 잡만 덧붙이는 모드 (ADR 0047) ───────────────────────────
# 기존 게이트를 덮지 않는다 — 대상이 손본 러너·브랜치 필터·실기동 잡이 남아야 한다.
if [ "$ADD_REVIEW" = 1 ]; then
  OUT=".github/workflows/harness-gate.yml"
  [ -f "$OUT" ] || {
    echo "거부: $OUT 이 없다 — 덧붙일 게이트가 없다. 게이트부터 렌더한다 (ci-setup.sh <대상>)" >&2
    exit 1; }
  [ -f "$RTPL_JOB" ] || { echo "오류: 템플릿이 없다 — $RTPL_JOB" >&2; exit 1; }
  if grep -q "^$REVIEW_MARK" "$OUT" || grep -q 'pr-review\.sh' "$OUT"; then
    # 리뷰 잡은 이미 있다. 잡을 두 벌로 만들지는 않되, 트리거는 갱신할 수 있다 —
    # 어제 배포된 저장소는 잡만 받았고 `on:` 은 기본 세 가지 그대로다.
    retrigger "$OUT"
    base_change_step "$OUT"
    if [ -n "$TRIG_DONE" ]; then
      echo "적용: $OUT 의 리뷰 잡은 그대로 두고 트리거만 갱신했다.$TRIG_DONE"
      echo
      echo "사람 몫이 남아 있다:$TRIG_LEFT"
      echo "  - 커밋·푸시 — 하네스는 git 에 쓰지 않는다 (ADR 0004)"
      exit 0
    fi
    echo "거부: $OUT 에 리뷰 잡이 이미 있고 트리거도 최신이다 — 두 벌로 만들지 않는다." >&2
    echo "      갱신하려면 사람이 기존 잡을 지우고 다시 실행한다 (diff 는 사람이 본다)." >&2
    exit 1
  fi
  retrigger "$OUT"
  cat "$RTPL_JOB" >> "$OUT"
  base_change_step "$OUT"
  echo "적용: $OUT 에 컨벤션 리뷰 잡을 덧붙였다 (조언 — 병합을 막지 않는다)$TRIG_DONE"
  echo
  echo "사람 몫이 남아 있다:"
  echo "  - 조직 또는 저장소 시크릿에 ANTHROPIC_API_KEY 등록 — 없으면 이 잡은 미실행으로 지나간다"
  echo "  - base 브랜치 목록(master·stage)이 이 저장소의 실제 흐름과 맞는지 확인"
  [ -n "$TRIG_LEFT" ] && echo "$TRIG_LEFT" | sed '/^$/d'
  echo "  - 커밋·푸시 — 하네스는 git 에 쓰지 않는다 (ADR 0004)"
  exit 0
fi

# ── 게이트 (ADR 0019) ────────────────────────────────────────────
OUT=".github/workflows/harness-gate.yml"
if [ -e "$OUT" ] && [ "$RELEASE" = 0 ]; then
  echo "거부: $OUT 이 이미 있다 — 남의 CI 를 덮지 않는다." >&2
  echo "      바꾸려면 기존 파일을 사람이 지우거나 고친다 (diff 는 사람이 본다)." >&2
  exit 1
fi
if [ -e "$OUT" ]; then
  echo "건너뜀: $OUT 이 이미 있다 — 게이트는 그대로 두고 릴리스만 얹는다."
else
  TPL="$TPL_DIR/harness-gate-$STACK.yml"
  [ -f "$TPL" ] || { echo "오류: 템플릿이 없다 — $TPL" >&2; exit 1; }
  # BE: Java 버전은 대상 실물에서 읽는다 (build-logic). 없으면 21 (스캐폴딩 기본).
  JAVA_V=21
  if [ "$STACK" = backend ]; then
    v=$(grep -rhoE 'JavaLanguageVersion\.of\([0-9]+\)' build-logic/src/main/groovy 2>/dev/null \
        | head -1 | grep -oE '[0-9]+' || true)
    [ -n "$v" ] && JAVA_V="$v"
  fi
  mkdir -p .github/workflows
  sed "s|@@JAVA_VERSION@@|$JAVA_V|g" "$TPL" > "$OUT"
  # 리뷰 잡은 템플릿에 복제하지 않고 조각 하나를 붙인다 — 두 스택 템플릿과
  # --add-review 가 같은 조각을 쓰므로 장부가 하나로 남는다 (ADR 0047).
  # --no-review 면 붙이지 않는다. 컨벤션 리뷰를 쓰지 않기로 한 저장소에서는 잡 자체가
  # 없어야 체크도 미실행 코멘트도 생기지 않는다 — 잡의 존재가 곧 "쓰기로 했다" 는
  # 기록이고, PR 이 열리는 순간에는 그 의도를 물어볼 사람이 없다 (이슈 #106).
  if [ "$NO_REVIEW" = 1 ]; then
    DONE="$DONE $OUT (게이트, 리뷰 잡 제외, stack=$STACK$([ "$STACK" = backend ] && echo " · java=$JAVA_V" || true))"
    echo "건너뜀: 컨벤션 리뷰 잡을 렌더하지 않았다 (--no-review) — 나중에 켜려면 ci-setup.sh <대상> --add-review"
  elif [ -f "$RTPL_JOB" ]; then
    cat "$RTPL_JOB" >> "$OUT"
    DONE="$DONE $OUT (게이트 + 리뷰 잡, stack=$STACK$([ "$STACK" = backend ] && echo " · java=$JAVA_V" || true))"
  else
    DONE="$DONE $OUT (게이트, stack=$STACK$([ "$STACK" = backend ] && echo " · java=$JAVA_V" || true))"
  fi
  # base 변경 전용 워크플로는 게이트 본문이 다 채워진 뒤에 파생시킨다 (이슈 #127).
  TRIG_DONE=""; TRIG_LEFT=""
  base_change_step "$OUT"
  [ -f "$BASE_OUT" ] && DONE="$DONE $BASE_OUT (base 변경 전용 · required 로 걸지 않는다)"
fi

# ── 릴리스 (ADR 0020 — 옵트인) ───────────────────────────────────
if [ "$RELEASE" = 1 ]; then
  ROUT=".github/workflows/harness-release.yml"
  RCFG="release-please-config.json"
  RMAN=".release-please-manifest.json"
  for f in "$ROUT" "$RCFG" "$RMAN"; do
    [ -e "$f" ] && { echo "거부: $f 이 이미 있다 — 릴리스 배선을 덮지 않는다. 갱신은 사람이 기존 파일을 보고 한다." >&2; exit 1; }
  done
  RTPL="$TPL_DIR/harness-release.yml"
  [ -f "$RTPL" ] || { echo "오류: 템플릿이 없다 — $RTPL" >&2; exit 1; }

  # 릴리스 브랜치는 대상의 현재 브랜치에서 읽는다 — git 이 없으면 main.
  BRANCH=$(git symbolic-ref --short HEAD 2>/dev/null || true)
  [ -n "$BRANCH" ] || BRANCH=main

  mkdir -p .github/workflows
  sed "s|@@BRANCH@@|$BRANCH|g" "$RTPL" > "$ROUT"

  if [ "$STACK" = backend ]; then
    # 서비스별 컴포넌트 — apps/* 실물 감지 (build.gradle 있는 디렉토리만).
    # 공유 모듈(common 등)은 컴포넌트가 아니다 — 버전 정책이 미결이다 (ADR 0020).
    SVCS=""
    for d in apps/*/; do
      [ -f "${d}build.gradle" ] || continue
      SVCS="$SVCS ${d%/}"
    done
    SVCS="${SVCS# }"
    [ -n "$SVCS" ] || { echo "거부: apps/ 에 서비스 모듈이 없다 — 컴포넌트로 만들 배포 단위가 없다." >&2; exit 1; }
    {
      echo '{'
      echo '  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",'
      echo '  "packages": {'
      first=1
      for p in $SVCS; do
        s=$(basename "$p")
        [ "$first" = 1 ] || echo ','
        first=0
        # release-type simple: version.txt·CHANGELOG.md 를 릴리스 PR 이 관리한다.
        # 태그는 컴포넌트 포함 기본값이라 {서비스}-v{semver} 가 된다 (build.md 확정 형식)
        printf '    "%s": { "release-type": "simple", "package-name": "%s" }' "$p" "$s"
      done
      echo ''
      echo '  }'
      echo '}'
    } > "$RCFG"
    {
      echo '{'
      first=1
      for p in $SVCS; do
        [ "$first" = 1 ] || echo ','
        first=0
        printf '  "%s": "0.1.0"' "$p"
      done
      echo ''
      echo '}'
    } > "$RMAN"
    for p in $SVCS; do
      [ -f "$p/version.txt" ] || echo "0.1.0" > "$p/version.txt"
    done
    DONE="$DONE $ROUT $RCFG $RMAN (서비스 $(echo "$SVCS" | wc -w | tr -d ' ')개 · 태그 {서비스}-v{semver})"
  else
    # 이름은 package.json 의 name 실물에서 — 없으면 디렉토리명
    NAME=$(sed -n 's/.*"name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' package.json 2>/dev/null | head -1)
    [ -n "$NAME" ] || NAME=$(basename "$(pwd)")
    {
      echo '{'
      echo '  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",'
      echo '  "packages": {'
      # release-type node: package.json 버전이 함께 오른다. 태그는 v{semver} (단일 앱)
      printf '    ".": { "release-type": "node", "package-name": "%s", "include-component-in-tag": false }\n' "$NAME"
      echo '  }'
      echo '}'
    } > "$RCFG"
    printf '{\n  ".": "0.1.0"\n}\n' > "$RMAN"
    DONE="$DONE $ROUT $RCFG $RMAN (단일 앱 · 태그 v{semver})"
  fi
fi

echo "적용:$DONE"
echo
echo "사람 몫이 남아 있다:"
echo "  - 러너(runs-on)·브랜치 필터·Java/Node 버전이 팀 표준과 맞는지 확인"
echo "  - 커밋·푸시 — 하네스는 git 에 쓰지 않는다 (ADR 0004)"
if [ "$RELEASE" = 1 ]; then
  echo "  - 이미 버전·태그가 있는 프로젝트면 매니페스트(.release-please-manifest.json)를 실제 버전으로 맞춘다"
  echo "  - 릴리스는 release-please 가 만든 **릴리스 PR 을 사람이 머지**해야 확정된다 (ADR 0020)"
  echo "  - 릴리스 PR 위에서 게이트를 돌리려면 PAT/App 토큰이 필요하다 (GITHUB_TOKEN 제약 — 팀 결정)"
else
  echo "  - 실기동 게이트(Tier 2)가 필요하면 환경을 갖춘 뒤 --live 잡을 별도로 얹는다"
  # 안내는 렌더한 실물과 맞아야 한다 — 리뷰 잡을 빼 놓고 키를 등록하라고 적으면 거짓이다.
  if [ "$NO_REVIEW" = 1 ]; then
    echo "  - 컨벤션 리뷰 잡은 렌더하지 않았다 — 나중에 켜려면 ci-setup.sh <대상> --add-review (ADR 0047)"
  else
    echo "  - 컨벤션 리뷰를 켜려면 ANTHROPIC_API_KEY 시크릿을 등록한다 — 없으면 그 잡은 미실행으로 지나간다 (ADR 0047)"
  fi
fi
exit 0
