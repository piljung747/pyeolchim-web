#!/usr/bin/env bash
# 프론트 타입 검사 + 프로덕션 빌드를 한 번에 돈다. 빌드에 필요한 NEXT_PUBLIC_API_BASE_URL 이 없으면
# 임시 .env.production.local 로 채우고 끝나면(실패·중단 포함) 지운다 — 작업 트리에 env 파일을 남기지 않는다.
# --be 를 주면 페어 백엔드 시험을 먼저 돈다. 백엔드로 cd 하지 않는다 — 세션의 작업 디렉터리가 be 에 남으면
# 뒤의 상대 경로 프론트 검사가 전부 깨진다(Harness² 풀스택 실측).
# 사용법: build-check.sh [<프로젝트 경로>] [--be <백엔드 경로> --module <gradle 모듈>] [--offline]
#   예: build-check.sh . --be ../be --module :apps:example-service --offline
# 종료 코드: 0 통과 / 1 BE 시험·tsc·빌드 중 실패 / 2 미실행(환경 문제: package.json·node_modules·gradlew 없음)
set -u
dir="." be="" module="" offline=""
while [ $# -gt 0 ]; do
  case "$1" in
    --be) be="$2"; shift 2 ;;
    --module) module="$2"; shift 2 ;;
    --offline) offline="--offline"; shift ;;
    *) dir="$1"; shift ;;
  esac
done

be_rc=0
if [ -n "$be" ]; then
  [ -x "$be/gradlew" ] || [ -f "$be/gradlew" ] || { echo "미실행: $be/gradlew 없음"; exit 2; }
  task="${module:+$module:}test"
  echo "== BE $task ($be) =="
  bash "$be/gradlew" -p "$be" "$task" $offline -q 2>&1 | tail -30
  be_rc=${PIPESTATUS[0]}
fi

cd "$dir" 2>/dev/null || { echo "미실행: 경로 없음 $dir"; exit 2; }
[ -f package.json ] && [ -d node_modules ] || { echo "미실행: package.json 또는 node_modules 없음"; exit 2; }

tmp_env=""
cleanup() { [ -n "$tmp_env" ] && rm -f "$tmp_env"; }
trap cleanup EXIT INT TERM

if [ -z "${NEXT_PUBLIC_API_BASE_URL:-}" ] && [ ! -e .env.production.local ] && [ ! -e .env.local ] && [ ! -e .env.production ]; then
  tmp_env=".env.production.local"
  echo "NEXT_PUBLIC_API_BASE_URL=http://localhost:8080" > "$tmp_env"
  echo "(임시 $tmp_env 로 NEXT_PUBLIC_API_BASE_URL 을 채운다 — 끝나면 지운다)"
fi

echo "== tsc --noEmit =="
npx tsc --noEmit 2>&1 | tail -30
tsc_rc=${PIPESTATUS[0]}
echo "== npm run build =="
npm run build 2>&1 | tail -30
build_rc=${PIPESTATUS[0]}

echo "== 결과: ${be:+be=$be_rc }tsc=$tsc_rc build=$build_rc =="
[ "$be_rc" -eq 0 ] && [ "$tsc_rc" -eq 0 ] && [ "$build_rc" -eq 0 ] && exit 0
exit 1
