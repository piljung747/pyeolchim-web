#!/usr/bin/env bash
# 프론트 프로젝트에 **페어 백엔드 저장소**를 등록한다.
#
# 사용법: link-backend.sh <프론트-프로젝트> <백엔드-경로> [--dry-run]
#   <백엔드-경로>   프론트 프로젝트 루트 기준 상대 경로 권장 (예: ../demo-app)
#   --dry-run       변경 없이 기록할 절만 출력
#
# 왜 필요한가:
#   백엔드 선행 → 프론트 소비 페어 개발에서, 프론트 작업자(사람·에이전트)가
#   백엔드 산출물(응답 DTO·서비스 인벤토리·게이트웨이 포트)을 확인할 **경로가
#   기록된 곳이 없었다.** 매번 사용자가 구두로 알려줘야 했고, 모르면
#   front-dev-team 은 "계약 미확인" 으로 멈춘다 (그 멈춤 자체는 설계다).
#   이 스크립트는 그 경로를 project.md 에 한 번 등록해, 이후의 계약 확인이
#   등록된 경로에서 출발하게 한다.
#
# 등록이 대체하지 않는 것:
#   **계약 확인.** 제공자를 아는 것과 응답 모양을 확인한 것은 다르다 —
#   FE 선언 5필드 중 3필드가 어긋난 채 tsc·빌드·fe-check 전부 통과한 실측이
#   근거다 (크로스 스택 E2E). DTO 소스는 근거일 뿐, 확정은 실호출이다.
#
# 서비스 인벤토리를 복제하지 않는 이유:
#   백엔드 §5 표를 여기 복사하면 백엔드가 서비스를 추가할 때마다 낡는다.
#   경로만 기록하고 표는 **백엔드 project.md 를 직접 읽는다** — 이 저장소가
#   인벤토리에 적용하는 규칙(복제하지 않고 참조한다)과 같다.
#
# 이식성: sed -i 를 쓰지 않는다 (GNU/BSD 문법 불일치). 임시파일 + mv.
set -euo pipefail

usage() { sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }

FRONT=""; BEPATH=""; DRY=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    -h|--help) usage ;;
    -*)        echo "오류: 알 수 없는 옵션 — $a"; exit 1 ;;
    *)         if   [ -z "$FRONT" ];  then FRONT="$a"
               elif [ -z "$BEPATH" ]; then BEPATH="$a"
               else echo "오류: 인자가 너무 많다 — $a"; exit 1; fi ;;
  esac
done
[ -n "$FRONT" ] && [ -n "$BEPATH" ] || usage

cd "$FRONT" || { echo "오류: 프론트 프로젝트 디렉토리 없음 — $FRONT"; exit 1; }
PM="claude_docs/project.md"
[ -f "$PM" ] || { echo "오류: $FRONT 에 claude_docs/project.md 가 없다 — 하네스가 설치된 프론트 프로젝트가 대상이다"; exit 1; }

# ── 백엔드 경로 검증 ─────────────────────────────────────────────
#   틀린 페어는 없느니만 못하다 — 등록된 경로를 믿고 계약을 읽으러 갔는데
#   엉뚱한 저장소면, '미확인' 보다 나쁜 '틀린 확인' 이 된다.
BE_ABS="$(cd "$BEPATH" 2>/dev/null && pwd)" \
  || { echo "오류: 백엔드 경로가 없다 — $BEPATH (프론트 루트 기준으로 해석했다)"; exit 1; }
BE_SETTINGS=""
for f in settings.gradle settings.gradle.kts; do
  [ -f "$BE_ABS/$f" ] && { BE_SETTINGS="$BE_ABS/$f"; break; }
done
[ -n "$BE_SETTINGS" ] || {
  echo "오류: $BEPATH 는 백엔드 저장소로 보이지 않는다 — settings.gradle(.kts) 이 없다."
  echo "      이 하네스의 백엔드는 Spring Boot 멀티모듈(Gradle)이다. 경로를 확인한다."
  exit 1
}

# 저장소 식별자 — 빌드 파일이 선언한 이름이 우선, 없으면 디렉토리명 (scan.sh 와 같은 기준)
BE_REPO="$(grep -E "^rootProject\.name" "$BE_SETTINGS" 2>/dev/null \
  | head -1 | sed "s/.*=[[:space:]]*['\"]\([^'\"]*\)['\"].*/\1/")"
[ -n "$BE_REPO" ] || BE_REPO="$(basename "$BE_ABS")"

# ── 백엔드 인벤토리에서 게이트웨이 포트 도출 ─────────────────────
#   포트를 지어내지 않는다. 백엔드 project.md §5 에 api-gateway 행이 있으면
#   그 값을 옮기고, 없으면 '미확인' 으로 남기고 사유를 말한다.
BE_PM="$BE_ABS/claude_docs/project.md"
GW_PORT="미확인"; GW_NOTE=""
if [ -f "$BE_PM" ]; then
  P="$(awk -F'|' '/^\| `?api-gateway`? \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' "$BE_PM")"
  if [ -n "$P" ]; then GW_PORT="$P"
  else GW_NOTE="백엔드 project.md §5 에 api-gateway 행이 없다 — 게이트웨이 없는 프로젝트면 앱 포트를 §5 에서 직접 읽는다"; fi
else
  GW_NOTE="백엔드에 claude_docs/project.md 가 없다 (하네스 미설치) — 인벤토리를 자동으로 읽을 수 없어 포트는 미확인이다"
fi

# 절대 경로 경고 — project.md 는 커밋되는 파일이라 머신 종속 값이 박히면
# 다른 팀원 머신에서 등록이 통째로 틀린다.
ABS_WARN=0
case "$BEPATH" in /*|[A-Za-z]:[\\/]*) ABS_WARN=1 ;; esac

# ── 페어 절 구성 ─────────────────────────────────────────────────
SECF="$(mktemp)"
trap 'rm -f "$SECF"' EXIT
cat > "$SECF" <<EOF
## 페어 백엔드

이 프론트가 소비하는 백엔드 저장소. \`/link-backend\` 가 이 절을 통째로 갱신한다(upsert).

| 항목 | 값 |
|---|---|
| 저장소 | \`$BE_REPO\` |
| 경로 | \`$BEPATH\` |
| 게이트웨이 포트 | $GW_PORT |
| 등록일 | $(date +%Y-%m-%d) |

서비스·포트 인벤토리는 복제하지 않는다 — 위 경로의 \`claude_docs/project.md\` §5 가 SSOT 다.
계약(응답 모양)은 실호출로 판정한다 — DTO 소스는 근거일 뿐, 확정은 실측이다 (\`contracts.md\`).

EOF

if [ "$DRY" -eq 1 ]; then
  echo "계획 (dry-run — 쓰지 않았다): $PM 에 아래 절을 upsert 한다"
  echo
  cat "$SECF"
  [ -n "$GW_NOTE" ] && echo "참고: $GW_NOTE"
  exit 0
fi

# ── upsert ──────────────────────────────────────────────────────
#   절이 있으면 그 자리에서 교체, 없으면 말미에 추가. 누적되지 않는다 —
#   재실행이 상태를 갱신하는 통로다 (백엔드 경로·포트가 바뀔 수 있다).
if grep -q '^## 페어 백엔드' "$PM"; then
  awk '/^## 페어 백엔드$/ { print "@@PAIR_SECTION@@"; s=1; next }
       s && /^## /        { s=0 }
       s                  { next }
       { print }' "$PM" > "$PM.t"
  awk -v f="$SECF" '/^@@PAIR_SECTION@@$/ { while ((getline l < f) > 0) print l; close(f); next } { print }' \
    "$PM.t" > "$PM.t2" && mv "$PM.t2" "$PM" && rm -f "$PM.t"
  echo "  갱신  $PM: '페어 백엔드' 절 교체"
else
  # 개행 미종료 파일 보정 — 마지막 줄에 들러붙으면 절 머리가 헤더로 인식되지 않는다
  [ -n "$(tail -c1 "$PM")" ] && echo >> "$PM"
  { echo; cat "$SECF"; } >> "$PM"
  echo "  추가  $PM: '페어 백엔드' 절"
fi

# ── .env.development — 개발 서버가 부를 API 주소 (ADR 0078) ─────────
#   브라우저가 NEXT_PUBLIC_API_BASE_URL 로 게이트웨이를 직접 부른다(프록시 없음).
#   포트를 아는 경우에만 쓴다 — 모르는 값을 지어내 쓰면 틀린 주소로 조용히 실패한다.
#   Next 앱 디렉토리(next.config.* 가 있는 곳 — 루트 또는 apps/*)마다 그 줄 하나만 갱신한다(upsert).
ENV_DONE=""
if [ "$GW_PORT" != "미확인" ]; then
  for d in . apps/*; do
    [ -d "$d" ] || continue
    ls "$d"/next.config.* >/dev/null 2>&1 || continue
    EF="$d/.env.development"; EF="${EF#./}"
    LINE="NEXT_PUBLIC_API_BASE_URL=http://localhost:$GW_PORT"
    if [ -f "$EF" ] && grep -q '^NEXT_PUBLIC_API_BASE_URL=' "$EF"; then
      awk -v l="$LINE" '/^NEXT_PUBLIC_API_BASE_URL=/ { if (!d) print l; d=1; next } { print }' "$EF" > "$EF.t" && mv "$EF.t" "$EF"
    else
      [ -f "$EF" ] && [ -n "$(tail -c1 "$EF")" ] && echo >> "$EF"
      echo "$LINE" >> "$EF"
    fi
    echo "  갱신  $EF: $LINE"
    ENV_DONE="$ENV_DONE $EF"
  done
fi

echo
echo "등록 완료: $BE_REPO ($BEPATH)"
[ -n "$GW_NOTE" ]      && echo "  주의  $GW_NOTE"
[ "$ABS_WARN" -eq 1 ]  && echo "  주의  절대 경로다 — project.md 는 커밋되므로 다른 머신에서 틀린다. 형제 디렉토리 상대 경로(../$BE_REPO)를 권장한다."
echo
echo "다음 단계:"
if [ -n "$ENV_DONE" ]; then
  echo "  1) 개발 서버는 브라우저가 http://localhost:$GW_PORT 를 직접 부른다 (.env.development)."
  echo "     백엔드 CORS 허용 출처에 웹 dev 서버 출처가 있어야 한다 (local 기본: localhost:3000·3311)."
elif [ "$GW_PORT" != "미확인" ]; then
  echo "  1) next.config.* 가 있는 앱 디렉토리를 찾지 못했다 — 앱의 .env.development 에 직접 적는다:"
  echo "       NEXT_PUBLIC_API_BASE_URL=http://localhost:$GW_PORT"
else
  echo "  1) 게이트웨이 포트가 미확인이다 — 백엔드 기동 포트를 확인해 앱의 .env.development 에 적는다:"
  echo "       NEXT_PUBLIC_API_BASE_URL=http://localhost:<포트>"
fi
echo "  2) 이후 도메인 작업(/new-fe-domain·front-dev-team)은 이 절을 읽어"
echo "     백엔드 DTO·실호출로 계약을 확인한다. 등록은 확인 수단이지 확인 자체가 아니다 —"
echo "     types.ts 필드가 실서버 응답과 같은지는 여전히 실호출로만 판정된다."
