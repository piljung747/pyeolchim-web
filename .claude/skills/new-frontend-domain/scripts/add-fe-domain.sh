#!/usr/bin/env bash
# 프론트 앱에 도메인 한 벌(services + 쿼리 훅)을 추가한다.
#
# 사용법: add-fe-domain.sh <프로젝트> <앱> <도메인> --fields="..." [옵션]
#   --fields="accountId:number!,loginId:string!,registerDtm:string"
#                          이름:타입[!]  — `!` 는 필수(선택 필드는 `?`로 나간다)
#   --ops=list,detail,create,update,delete   **필수.** 서버에 실제로 있는 연산만
#   --readonly=f1,f2       서버가 채우는 필드 — 요청 타입·zod 에서 뺀다
#   --path=경로            API 경로 (기본: /v1/{도메인 복수형})
#   --paginated            목록 응답이 PaginatedData{list,pagination} 봉투 + page/perPage 쿼리일 때.
#                          **기본은 평평한 배열(data: T[])** — 백엔드 생성기(add-api.sh)의
#                          목록 응답이 그 모양이다. 봉투가 어긋나면 response.data.list 가
#                          undefined 로 목록이 조용히 비는데 tsc·빌드·fe-check 전부 통과한다
#   --dry-run              변경 없이 계획만 출력
#
# 왜 필요한가:
#   `conventions/frontend.md` 가 도메인 하나를 파일 넷으로 고정한다
#   (constants/types/schema/index). 손으로 만들면 넷이 어긋나고, 특히
#   **경로 문자열이 constants 밖으로 새면** 백엔드가 경로를 바꿨을 때
#   고칠 곳이 여러 군데가 된다.
#
#   그런데 진짜 값은 파일 생성이 아니라 **교차 등록 2곳**이다:
#     query-key-factory   — 안 하면 등록 후 목록이 갱신되지 않는다 (조용히)
#     contracts.md 소비 등록 — 안 하면 제공 측이 계약을 바꿔도 아무도 알려주지 않는다
#   둘 다 빠뜨려도 빌드가 통과하고 한참 뒤에야 드러난다.
#
# 템플릿을 별도 파일로 두지 않고 heredoc 으로 둔 이유:
#   파일이 작고 치환이 한 벌이라, templates/ 로 빼면 결정성은 그대로인데
#   간접 참조만 하나 늘어난다. 백엔드 생성기는 파일이 8개라 사정이 다르다.
#
# 이식성: sed -i 를 쓰지 않는다 (GNU/BSD 문법 불일치). 임시파일 + mv.
set -euo pipefail

usage() { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }

DST=""; APP=""; DOMAIN=""; FIELDS=""; APIPATH=""; DRY=0; OPS=""; RDONLY=""; PAGINATED=0
for a in "$@"; do
  case "$a" in
    --fields=*)   FIELDS="${a#--fields=}" ;;
    --ops=*)      OPS="${a#--ops=}" ;;
    --readonly=*) RDONLY="${a#--readonly=}" ;;
    --path=*)   APIPATH="${a#--path=}" ;;
    --paginated) PAGINATED=1 ;;
    --dry-run)  DRY=1 ;;
    -h|--help)  usage ;;
    -*)         echo "오류: 알 수 없는 옵션 — $a"; exit 1 ;;
    *)          if   [ -z "$DST" ];    then DST="$a"
                elif [ -z "$APP" ];    then APP="$a"
                elif [ -z "$DOMAIN" ]; then DOMAIN="$a"
                else echo "오류: 인자가 너무 많다 — $a"; exit 1; fi ;;
  esac
done
[ -n "$DST" ] && [ -n "$APP" ] && [ -n "$DOMAIN" ] && [ -n "$FIELDS" ] || usage

printf '%s' "$DOMAIN" | grep -qE '^[a-z][a-z0-9-]*$' \
  || { echo "오류: 도메인명은 소문자 [a-z0-9-] (단수형 권장) — '$DOMAIN'"; exit 1; }

cd "$DST" || { echo "오류: 대상 디렉토리 없음 — $DST"; exit 1; }
DST="$(pwd)"

# 레이아웃 판정 — 모노레포(apps/*)와 단일 앱(루트가 곧 앱) 둘 다 있다.
#   `apps/` 를 전제하면 단일 앱 프로젝트에서 첫 줄부터 막힌다. 실제로 그랬다
#   (`du-nbiz-admin-template` — services/·hooks/queries/ 관례는 같은데 apps/ 가 없다).
#   백엔드 scan.sh 가 `apps:` 접두만 보다가 단일 모듈에서 §5 를 통째로 비운 것과 같은 가정이다.
if [ -d apps ]; then
  [ -d "apps/$APP" ] || { echo "오류: apps/$APP 가 없다. 있는 앱: $(ls apps 2>/dev/null | tr '\n' ' ')"; exit 1; }
  BASE="apps/$APP"; LAYOUT="모노레포"
else
  case "$APP" in
    .|"$(basename "$DST")") ;;
    *) echo "오류: 이 프로젝트는 apps/ 가 없는 **단일 앱**이다 — 앱 자리에 '.' 를 준다."
       echo "      예: add-fe-domain.sh <프로젝트> . $DOMAIN --fields=\"…\""
       exit 1 ;;
  esac
  BASE="."; LAYOUT="단일 앱"
  # src/ 접두 단일 앱 — 기존 코드가 전부 src/ 아래면 계층도 거기 둔다.
  # 루트에 만들면 한 프로젝트의 코드 트리가 둘로 갈린다 (uniporm-web 온보딩 실측).
  if [ ! -d services ] && [ -d src ] \
     && { [ -d src/app ] || [ -d src/pages ] || [ -d src/services ]; }; then
    BASE="src"; LAYOUT="단일 앱 (src/ 접두)"
  fi
fi

SVC="$BASE/services/$DOMAIN"
HOOK="$BASE/hooks/queries/$DOMAIN"
[ -e "$SVC" ] && { echo "오류: $SVC 가 이미 있다"; exit 1; }

# 이름 파생 — kebab 도메인도 받는다 (admin-account → AdminAccount / adminAccount)
pascal() { printf '%s' "$1" | awk -F- '{ s=""; for(i=1;i<=NF;i++) s = s toupper(substr($i,1,1)) substr($i,2); print s }'; }
camel()  { local p; p=$(pascal "$1"); printf '%s' "$(printf '%s' "${p:0:1}" | tr 'A-Z' 'a-z')${p:1}"; }
Domain=$(pascal "$DOMAIN"); domainCamel=$(camel "$DOMAIN")
DOMAIN_UPPER=$(printf '%s' "$DOMAIN" | tr 'a-z-' 'A-Z_')
[ -n "$APIPATH" ] || APIPATH="/v1/${DOMAIN}s"

# ── 필드 파싱 ────────────────────────────────────────────────────
NAMES=(); TYPES=(); REQS=()
IFS=',' read -ra SPECS <<< "$FIELDS"
for spec in "${SPECS[@]}"; do
  spec="$(printf '%s' "$spec" | tr -d ' ')"; [ -n "$spec" ] || continue
  fname="${spec%%:*}"; ftype="${spec#*:}"
  req=0; case "$ftype" in *'!') req=1; ftype="${ftype%!}" ;; esac

  printf '%s' "$fname" | grep -qE '^[a-z][a-zA-Z0-9]*$' \
    || { echo "오류: 필드명은 lowerCamelCase 여야 한다 — '$fname'"; exit 1; }
  case "$ftype" in
    string|number|boolean) ;;
    *) echo "오류: 지원하지 않는 타입 — '$ftype' (string / number / boolean)"; exit 1 ;;
  esac
  # 시각 필드는 서버가 ISO 문자열로 준다. glossary 접미어 규칙과 짝을 맞춘다.
  case "$fname" in
    *Dtm|*Dt)
      [ "$ftype" = string ] || { echo "오류: '$fname' 은 시각 필드다 — 타입은 string 이어야 한다 (서버가 ISO 문자열로 준다)"; exit 1; } ;;
  esac
  NAMES+=("$fname"); TYPES+=("$ftype"); REQS+=("$req")
done
[ "${#NAMES[@]}" -gt 0 ] || { echo "오류: --fields 가 비었다"; exit 1; }

# ── 연산 선택 ────────────────────────────────────────────────────
# **없는 엔드포인트를 만들지 않는다.** 서버에 PUT/DELETE 가 없는데 훅을 만들면
# 컴파일도 타입체크도 통과하고, 그 버튼을 처음 누를 때 404/405 로 터진다.
# 제공자를 추정하지 않는 것과 같은 원칙이라 **추측하지 않고 요구한다.**
[ -n "$OPS" ] || {
  echo "오류: --ops 가 필요하다. 서버에 실제로 있는 연산만 만든다."
  echo "      --ops=list,detail,create,update,delete  중 있는 것만 콤마로 나열"
  echo "      예) 목록·상세·등록만 있으면  --ops=list,detail,create"
  echo "      없는 엔드포인트를 만들면 컴파일은 통과하고 호출 시점에 404 로 터진다."
  exit 1
}
HAS_LIST=0; HAS_DETAIL=0; HAS_CREATE=0; HAS_UPDATE=0; HAS_DELETE=0
IFS=',' read -ra OPARR <<< "$OPS"
for o in "${OPARR[@]}"; do
  case "$(printf '%s' "$o" | tr -d ' ')" in
    list)   HAS_LIST=1 ;;   detail) HAS_DETAIL=1 ;;  create) HAS_CREATE=1 ;;
    update) HAS_UPDATE=1 ;; delete) HAS_DELETE=1 ;;  "") ;;
    *) echo "오류: 알 수 없는 연산 — '$o' (list/detail/create/update/delete)"; exit 1 ;;
  esac
done
[ $((HAS_LIST+HAS_DETAIL+HAS_CREATE+HAS_UPDATE+HAS_DELETE)) -gt 0 ] \
  || { echo "오류: --ops 가 비었다"; exit 1; }

# ── 읽기 전용 필드 ───────────────────────────────────────────────
# 서버가 채우는 필드(등록 일시, 상태 등)를 요청 타입에 넣으면 **클라이언트가
# 보내야 하는 값으로 보인다.** 폼에 없는 필드를 zod 가 요구해 폼이 통과하지 못하거나,
# 보냈는데 서버가 무시해 아무도 눈치채지 못한다.
RO_LIST=" $(printf '%s' "$RDONLY" | tr ',' ' ') "
is_ro() { case "$RO_LIST" in *" $1 "*) return 0 ;; esac; return 1; }
for r in $(printf '%s' "$RDONLY" | tr ',' ' '); do
  [ -z "$r" ] && continue
  found=0; for n in "${NAMES[@]}"; do [ "$n" = "$r" ] && found=1; done
  [ "$found" -eq 1 ] || { echo "오류: --readonly=$r 가 --fields 에 없다"; exit 1; }
done
REQ_N=0
for n in "${NAMES[@]}"; do is_ro "$n" || REQ_N=$((REQ_N+1)); done
if [ $((HAS_CREATE+HAS_UPDATE)) -gt 0 ] && [ "$REQ_N" -eq 0 ]; then
  echo "오류: 요청에 담을 필드가 하나도 없다 — --readonly 가 전부를 덮었다"; exit 1
fi

echo "== 프론트 도메인 추가 =="
echo "   프로젝트 : $DST"
echo "   앱       : $APP  ($LAYOUT)"
echo "   도메인   : $DOMAIN → $Domain"
echo "   API 경로 : $APIPATH"
echo "   연산     :"
# --ops 는 이 생성기에서 **필수로 만든 옵션**이다 (없는 엔드포인트를 만들면 404).
# 그런데 계획에 안 보이면 오타·누락을 확인할 수단이 없다. 실제로 칠 요청을 적는다.
# 목록 응답 봉투는 백↔프 생성기가 갈라지는 유일한 지점이라 계획에 명시한다 —
# 어긋나면 조용히 비고 모든 검사를 통과한다 (실측 재현된 부류).
[ "$HAS_LIST"   -eq 1 ] && echo "     list     GET    $APIPATH  ($([ "$PAGINATED" -eq 1 ] && echo 'PaginatedData{list,pagination} + page/perPage' || echo '평평한 배열 data: T[] — add-api.sh 짝'))"
[ "$HAS_DETAIL" -eq 1 ] && echo "     detail   GET    $APIPATH/{id}"
[ "$HAS_CREATE" -eq 1 ] && echo "     create   POST   $APIPATH"
[ "$HAS_UPDATE" -eq 1 ] && echo "     update   PUT    $APIPATH/{id}"
[ "$HAS_DELETE" -eq 1 ] && echo "     delete   DELETE $APIPATH/{id}"
echo "     (여기 없는 연산은 훅도 경로 상수도 만들지 않는다)"
echo "   필드     :"
# 읽기 전용 필드를 '필수' 로 적으면 **계획이 생성물과 반대**를 말한다 —
# 그 필드는 요청 타입·zod 에서 빠지고 응답 타입에만 남는다.
for i in "${!NAMES[@]}"; do
  if is_ro "${NAMES[$i]}"; then mark="응답 전용 (요청·zod 에서 제외)"
  elif [ "${REQS[$i]}" -eq 1 ]; then mark="필수"
  else mark="선택"; fi
  printf '     %-18s %-8s %s\n' "${NAMES[$i]}" "${TYPES[$i]}" "$mark"
done
echo
echo "   교차 등록 (빠뜨리면 조용히 깨진다):"
echo "     - query-key-factory 의 $domainCamel 블록"
echo "     - claude_docs/contracts.md '소비하는 계약' 행"
echo

[ "$DRY" -eq 1 ] && { echo "--dry-run — 변경하지 않는다."; exit 0; }

mkdir -p "$SVC" "$HOOK"

# ── services/{domain}/constants.ts ───────────────────────────────
# 단건 경로는 그 연산이 있을 때만 만든다. 안 쓰는 상수를 두면 다음 사람이
# "이 엔드포인트가 있구나" 로 읽는다.
NEED_DETAIL_PATH=$((HAS_DETAIL + HAS_UPDATE + HAS_DELETE))
# 식별자 필드 — `--fields` 가 이미 선언했으면 만들지 않는다.
#   `id` 를 무조건 넣으면 `couponId` 를 선언한 도메인에 키가 **둘** 생긴다.
#   서버는 하나만 주므로 나머지는 런타임 undefined 인데 타입은 필수라 통과하고,
#   테이블 key 로 그걸 고른 화면은 전 행이 같은 키가 된다. contracts.md 에도
#   우리가 읽지 않는 필드를 "의존한다" 고 적게 된다 — 계약서가 사실이 아닌 것을 단언한다.
ID_FIELD="id"
for _n in "${NAMES[@]}"; do
  case "$_n" in id|"${domainCamel}Id") ID_FIELD=""; break ;; esac
done
{ echo "// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다"
  echo "export const ${DOMAIN_UPPER}_API = {"
  [ "$HAS_LIST" -eq 1 ] || [ "$HAS_CREATE" -eq 1 ] && echo "  LIST: '$APIPATH',"
  [ "$NEED_DETAIL_PATH" -gt 0 ] && echo "  DETAIL: (id: number) => \`$APIPATH/\${id}\`,"
  echo "} as const;"
  if [ "$HAS_LIST" -eq 1 ] && [ "$PAGINATED" -eq 1 ]; then
    echo
    echo "export const ${DOMAIN_UPPER}_LIST_DEFAULTS = {"
    echo "  PAGE: 1,"
    echo "  PER_PAGE: 20,"
    echo "} as const;"
  fi
} > "$SVC/constants.ts"

# ── services/{domain}/types.ts ───────────────────────────────────
{ echo "// 필드명은 서버 JSON 키 그대로라 임의로 개명하지 않는다"
  echo "export interface ${Domain}Item {"
  [ -n "$ID_FIELD" ] && echo "  $ID_FIELD: number;"
  for i in "${!NAMES[@]}"; do
    printf '  %s%s: %s;\n' "${NAMES[$i]}" "$([ "${REQS[$i]}" -eq 1 ] && echo '' || echo '?')" "${TYPES[$i]}"
  done
  echo "}"
  if [ "$HAS_LIST" -eq 1 ] && [ "$PAGINATED" -eq 1 ]; then
    echo
    echo "export interface ${Domain}ListParams {"
    echo "  page?: number;"
    echo "  perPage?: number;"
    echo "}"
  fi
  if [ $((HAS_CREATE + HAS_UPDATE)) -gt 0 ]; then
    echo
    echo "// 서버가 채우는 필드를 넣으면 폼이 그 값을 요구하고 보내도 무시되므로 클라이언트가 보내는 것만 담는다"
    echo "export interface ${Domain}CreateRequest {"
    for i in "${!NAMES[@]}"; do
      is_ro "${NAMES[$i]}" && continue
      printf '  %s%s: %s;\n' "${NAMES[$i]}" "$([ "${REQS[$i]}" -eq 1 ] && echo '' || echo '?')" "${TYPES[$i]}"
    done
    echo "}"
  fi
  if [ "$HAS_UPDATE" -eq 1 ]; then
    echo
    echo "export type ${Domain}UpdateRequest = ${Domain}CreateRequest;"
  fi
} > "$SVC/types.ts"

# ── services/{domain}/schema.ts ──────────────────────────────────
if [ $((HAS_CREATE + HAS_UPDATE)) -gt 0 ]; then
  { echo "import { z } from 'zod';"
    echo
    echo "// 서버가 항상 다시 검증하는 폼 검증용이라, 폼이 채울 수 없는 읽기 전용 필드는 뺀다"
    echo "export const ${domainCamel}CreateSchema = z.object({"
    for i in "${!NAMES[@]}"; do
      is_ro "${NAMES[$i]}" && continue
      # 숫자·불리언은 **coerce** 다. `<input>` 은 언제나 문자열을 주므로
      # `z.number()` 면 폼이 영원히 제출되지 않고, 그때 뜨는 메시지는 zod 기본 영문이라
      # 같은 폼에서 한국어/영어가 섞인다. 소비자가 매번 손으로 변환을 쓰게 만드는
      # 것이 기본값이어선 안 된다. (JSON 응답 파싱용이 아니라 폼 검증용 스키마다)
      case "${TYPES[$i]}" in
        number)  base="z.coerce.number({ message: '숫자를 입력하세요.' })" ;;
        boolean) base="z.coerce.boolean()" ;;
        *)       base="z.${TYPES[$i]}()" ;;
      esac
      [ "${TYPES[$i]}" = string ] && [ "${REQS[$i]}" -eq 1 ] && base="z.string().min(1, '필수 항목입니다.')"
      printf '  %s: %s%s,\n' "${NAMES[$i]}" "$base" "$([ "${REQS[$i]}" -eq 1 ] && echo '' || echo '.optional()')"
    done
    echo "});"
    echo
    echo "export type ${Domain}FormValues = z.infer<typeof ${domainCamel}CreateSchema>;"
  } > "$SVC/schema.ts"
fi

# ── services/{domain}/index.ts ───────────────────────────────────
PGLIST=$((HAS_LIST * PAGINATED))   # 페이지네이션 봉투 목록일 때만 1
{ echo "import { httpClient } from '@/shared/api';"
  if [ "$PGLIST" -eq 1 ]; then
    echo "import type { ApiResponse, PaginatedData } from '@/shared/api/types';"
  else
    echo "import type { ApiResponse } from '@/shared/api/types';"
  fi
  echo
  echo -n "import { ${DOMAIN_UPPER}_API"
  [ "$PGLIST" -eq 1 ] && echo -n ", ${DOMAIN_UPPER}_LIST_DEFAULTS"
  echo " } from './constants';"
  echo "import type {"
  [ "$HAS_CREATE" -eq 1 ] || [ "$HAS_UPDATE" -eq 1 ] && echo "  ${Domain}CreateRequest,"
  echo "  ${Domain}Item,"
  [ "$PGLIST" -eq 1 ]     && echo "  ${Domain}ListParams,"
  [ "$HAS_UPDATE" -eq 1 ] && echo "  ${Domain}UpdateRequest,"
  echo "} from './types';"
  echo
  echo -n "export { ${DOMAIN_UPPER}_API"
  [ "$PGLIST" -eq 1 ] && echo -n ", ${DOMAIN_UPPER}_LIST_DEFAULTS"
  echo " } from './constants';"
  echo "export type {"
  echo "  ${Domain}Item,"
  [ "$PGLIST" -eq 1 ]     && echo "  ${Domain}ListParams,"
  [ "$HAS_CREATE" -eq 1 ] || [ "$HAS_UPDATE" -eq 1 ] && echo "  ${Domain}CreateRequest,"
  [ "$HAS_UPDATE" -eq 1 ] && echo "  ${Domain}UpdateRequest,"
  echo "} from './types';"
  if [ $((HAS_CREATE + HAS_UPDATE)) -gt 0 ]; then
    echo "export { ${domainCamel}CreateSchema } from './schema';"
    echo "export type { ${Domain}FormValues } from './schema';"
  fi
  echo
  echo "// 봉투는 여기서 벗긴다 — 훅과 화면은 data 만 본다"

  if [ "$PGLIST" -eq 1 ]; then
    echo "export const get${Domain}List = async ("
    echo "  params: ${Domain}ListParams = {},"
    echo "): Promise<PaginatedData<${Domain}Item>> => {"
    echo "  const page = params.page ?? ${DOMAIN_UPPER}_LIST_DEFAULTS.PAGE;"
    echo "  const perPage = params.perPage ?? ${DOMAIN_UPPER}_LIST_DEFAULTS.PER_PAGE;"
    echo
    echo "  const response = await httpClient.get<ApiResponse<PaginatedData<${Domain}Item>>>("
    echo "    ${DOMAIN_UPPER}_API.LIST,"
    echo "    { params: { page, perPage } },"
    echo "  );"
    echo
    echo "  return response.data;"
    echo "};"
    echo
  elif [ "$HAS_LIST" -eq 1 ]; then
    echo "// 백엔드 List<T> 와 짝인 평평한 배열이다 — 서버가 PaginatedData 봉투를 주면 --paginated 로 생성해야 목록이 조용히 비지 않는다"
    echo "export const get${Domain}List = async (): Promise<${Domain}Item[]> => {"
    echo "  const response = await httpClient.get<ApiResponse<${Domain}Item[]>>(${DOMAIN_UPPER}_API.LIST);"
    echo "  return response.data;"
    echo "};"
    echo
  fi
  if [ "$HAS_DETAIL" -eq 1 ]; then
    echo "export const get${Domain} = async (id: number): Promise<${Domain}Item> => {"
    echo "  const response = await httpClient.get<ApiResponse<${Domain}Item>>(${DOMAIN_UPPER}_API.DETAIL(id));"
    echo "  return response.data;"
    echo "};"
    echo
  fi
  if [ "$HAS_CREATE" -eq 1 ]; then
    echo "export const create${Domain} = async (payload: ${Domain}CreateRequest): Promise<${Domain}Item> => {"
    echo "  const response = await httpClient.post<ApiResponse<${Domain}Item>>(${DOMAIN_UPPER}_API.LIST, payload);"
    echo "  return response.data;"
    echo "};"
    echo
  fi
  if [ "$HAS_UPDATE" -eq 1 ]; then
    echo "export const update${Domain} = async ("
    echo "  id: number,"
    echo "  payload: ${Domain}UpdateRequest,"
    echo "): Promise<${Domain}Item> => {"
    echo "  const response = await httpClient.put<ApiResponse<${Domain}Item>>("
    echo "    ${DOMAIN_UPPER}_API.DETAIL(id),"
    echo "    payload,"
    echo "  );"
    echo "  return response.data;"
    echo "};"
    echo
  fi
  if [ "$HAS_DELETE" -eq 1 ]; then
    echo "export const delete${Domain} = async (id: number): Promise<void> => {"
    echo "  await httpClient.delete<ApiResponse<void>>(${DOMAIN_UPPER}_API.DETAIL(id));"
    echo "};"
  fi
} > "$SVC/index.ts"

# ── hooks/queries/{domain} ───────────────────────────────────────
MUT=$((HAS_CREATE + HAS_UPDATE + HAS_DELETE))
TQ=""
[ $((HAS_LIST + HAS_DETAIL)) -gt 0 ] && TQ="queryOptions"
if [ "$MUT" -gt 0 ]; then
  [ -n "$TQ" ] && TQ="$TQ, "
  TQ="${TQ}useMutation"
  # useQueryClient 는 목록 무효화 헬퍼(HAS_LIST)뿐 아니라 update/delete 의
  # detail 무효화(HAS_DETAIL)에도 필요하다 — 목록 조건만 보면 ops=detail,update
  # 조합에서 컴파일이 깨진다.
  [ $((HAS_LIST + HAS_DETAIL)) -gt 0 ] && TQ="$TQ, useQueryClient"
fi
{ echo "import { $TQ } from '@tanstack/react-query';"
  echo
  echo "import {"
  [ "$HAS_CREATE" -eq 1 ] && echo "  create${Domain},"
  [ "$HAS_DELETE" -eq 1 ] && echo "  delete${Domain},"
  [ "$HAS_DETAIL" -eq 1 ] && echo "  get${Domain},"
  [ "$HAS_LIST" -eq 1 ]   && echo "  get${Domain}List,"
  [ "$HAS_UPDATE" -eq 1 ] && echo "  update${Domain},"
  [ "$PGLIST" -eq 1 ]     && echo "  ${DOMAIN_UPPER}_LIST_DEFAULTS,"
  [ "$HAS_CREATE" -eq 1 ] || [ "$HAS_UPDATE" -eq 1 ] && echo "  type ${Domain}CreateRequest,"
  [ "$PGLIST" -eq 1 ]     && echo "  type ${Domain}ListParams,"
  [ "$HAS_UPDATE" -eq 1 ] && echo "  type ${Domain}UpdateRequest,"
  echo "} from '@/services/$DOMAIN';"
  echo "import { queryKeys } from '@/shared/lib/query-key-factory';"
  echo

  if [ "$PGLIST" -eq 1 ]; then
    echo "export const ${domainCamel}ListQueryOptions = ({"
    echo "  page = ${DOMAIN_UPPER}_LIST_DEFAULTS.PAGE,"
    echo "  perPage = ${DOMAIN_UPPER}_LIST_DEFAULTS.PER_PAGE,"
    echo "}: ${Domain}ListParams = {}) =>"
    echo "  queryOptions({"
    echo "    queryKey: queryKeys.$domainCamel.list(page, perPage),"
    echo "    queryFn: () => get${Domain}List({ page, perPage }),"
    echo "  });"
    echo
  elif [ "$HAS_LIST" -eq 1 ]; then
    echo "export const ${domainCamel}ListQueryOptions = () =>"
    echo "  queryOptions({"
    echo "    queryKey: queryKeys.$domainCamel.list(),"
    echo "    queryFn: () => get${Domain}List(),"
    echo "  });"
    echo
  fi
  if [ "$HAS_DETAIL" -eq 1 ]; then
    echo "export const ${domainCamel}DetailQueryOptions = (id: number) =>"
    echo "  queryOptions({"
    echo "    queryKey: queryKeys.$domainCamel.detail(id),"
    echo "    queryFn: () => get${Domain}(id),"
    echo "  });"
    echo
  fi
  if [ "$MUT" -gt 0 ] && [ "$PGLIST" -eq 1 ]; then
    echo "// 파라미터가 붙은 키는 특정할 수 없어 상위 키로 목록 전체를 무효화한다"
    echo "const useInvalidate${Domain}List = () => {"
    echo "  const queryClient = useQueryClient();"
    echo "  return () => queryClient.invalidateQueries({ queryKey: queryKeys.$domainCamel.listRoot() });"
    echo "};"
    echo
  elif [ "$MUT" -gt 0 ] && [ "$HAS_LIST" -eq 1 ]; then
    echo "// 상세 무효화는 id 를 아는 update/delete 훅이 직접 한다"
    echo "const useInvalidate${Domain}List = () => {"
    echo "  const queryClient = useQueryClient();"
    echo "  return () => queryClient.invalidateQueries({ queryKey: queryKeys.$domainCamel.list() });"
    echo "};"
    echo
  fi
  if [ "$HAS_CREATE" -eq 1 ]; then
    echo "export const useCreate${Domain} = () => {"
    [ "$HAS_LIST" -eq 1 ] && echo "  const invalidate = useInvalidate${Domain}List();"
    echo "  return useMutation({"
    echo "    mutationFn: (payload: ${Domain}CreateRequest) => create${Domain}(payload),"
    [ "$HAS_LIST" -eq 1 ] && echo "    onSuccess: invalidate,"
    echo "  });"
    echo "};"
    echo
  fi
  # update/delete 는 id 를 아는 자리다 — detail 연산이 있으면 그 키까지 여기서
  # 무효화한다. 주석으로 "상세도 무효화해야 한다"고 사람에게 떠넘기던 것을
  # 생성기가 직접 낸다 (FE 팀 첫 완주에서 감사가 잡은 선재 결함 — 목록만
  # 무효화하면 방금 고친 항목의 상세 화면이 낡은 값을 보여준다).
  if [ "$HAS_UPDATE" -eq 1 ]; then
    echo "export const useUpdate${Domain} = () => {"
    [ "$HAS_DETAIL" -eq 1 ] && echo "  const queryClient = useQueryClient();"
    [ "$HAS_LIST" -eq 1 ] && echo "  const invalidate = useInvalidate${Domain}List();"
    echo "  return useMutation({"
    echo "    mutationFn: ({ id, payload }: { id: number; payload: ${Domain}UpdateRequest }) =>"
    echo "      update${Domain}(id, payload),"
    if [ "$HAS_DETAIL" -eq 1 ]; then
      echo "    // 목록만 갱신하면 상세 화면이 낡은 값을 보여주므로 상세도 무효화한다"
      echo "    onSuccess: (_data, { id }) => {"
      [ "$HAS_LIST" -eq 1 ] && echo "      invalidate();"
      echo "      queryClient.invalidateQueries({ queryKey: queryKeys.$domainCamel.detail(id) });"
      echo "    },"
    else
      [ "$HAS_LIST" -eq 1 ] && echo "    onSuccess: invalidate,"
    fi
    echo "  });"
    echo "};"
    echo
  fi
  if [ "$HAS_DELETE" -eq 1 ]; then
    echo "export const useDelete${Domain} = () => {"
    [ "$HAS_DETAIL" -eq 1 ] && echo "  const queryClient = useQueryClient();"
    [ "$HAS_LIST" -eq 1 ] && echo "  const invalidate = useInvalidate${Domain}List();"
    echo "  return useMutation({"
    echo "    mutationFn: (id: number) => delete${Domain}(id),"
    if [ "$HAS_DETAIL" -eq 1 ]; then
      echo "    // 상세 캐시를 남겨두면 뒤로가기가 유령 데이터를 보여주므로 함께 무효화한다"
      echo "    onSuccess: (_data, id) => {"
      [ "$HAS_LIST" -eq 1 ] && echo "      invalidate();"
      echo "      queryClient.invalidateQueries({ queryKey: queryKeys.$domainCamel.detail(id) });"
      echo "    },"
    else
      [ "$HAS_LIST" -eq 1 ] && echo "    onSuccess: invalidate,"
    fi
    echo "  });"
    echo "};"
  fi
} > "$HOOK/use-$DOMAIN-queries.ts"

echo "  생성  ${SVC#./}/constants.ts, types.ts$([ $((HAS_CREATE+HAS_UPDATE)) -gt 0 ] && echo ', schema.ts'), index.ts"
echo "  생성  ${HOOK#./}/use-$DOMAIN-queries.ts"

# ── 교차 등록 1: query-key-factory ───────────────────────────────
#   빠뜨리면 훅이 없는 키를 참조해 타입 오류가 난다. 그건 그나마 낫다 —
#   손으로 배열 리터럴을 쓰면 컴파일은 통과하고 invalidate 만 조용히 안 먹는다.
QK="$BASE/shared/lib/query-key-factory.ts"
if [ ! -f "$QK" ]; then
  echo "  경고  $QK 가 없다 — 쿼리 키를 등록하지 못했다. 훅이 컴파일되지 않는다"
elif grep -qE "^  $domainCamel:" "$QK"; then
  echo "  건너뜀 $QK — $domainCamel 블록이 이미 있다"
else
  # 앵커는 **여러 줄 객체의 여는 줄**이다. `= \{` 로만 보면
  # `export const queryKeys = {} as const;` (빈 팩토리) 에도 걸려서
  # 닫는 줄 **뒤에** 블록을 붙여 컴파일 안 되는 파일을 만든다.
  # 신규 프로젝트 스캐폴딩에서 실제로 그랬다. 줄 끝이 `{` 여야 한다.
  # 키 모양은 목록 봉투와 짝이다 — 평평한 목록은 파라미터가 없으므로 키에도 없다.
  awk -v d="$domainCamel" -v pg="$PAGINATED" '
    /^export const queryKeys = \{[[:space:]]*$/ && !done {
      print
      print "  " d ": {"
      print "    all: [\x27" d "\x27] as const,"
      if (pg == 1) {
        print "    list: (page: number, perPage: number) =>"
        print "      [...queryKeys." d ".all, \x27list\x27, { page, perPage }] as const,"
        print "    // 파라미터 키는 특정할 수 없어 목록 일괄 invalidate 에 쓴다"
        print "    listRoot: () => [...queryKeys." d ".all, \x27list\x27] as const,"
      } else {
        print "    list: () => [...queryKeys." d ".all, \x27list\x27] as const,"
      }
      print "    detail: (id: number) => [...queryKeys." d ".all, \x27detail\x27, id] as const,"
      print "  },"
      done = 1; next
    }
    { print }
    END { if (!done) exit 3 }
  ' "$QK" > "$QK.t" || QK_RC=$?
  # 앵커를 못 찾았으면 **쓰지 않는다.** 붙일 자리를 모르는 채로 덧붙이면
  # 컴파일 안 되는 파일이 남고, 그건 등록을 빠뜨린 것보다 나쁘다.
  #
  # `|| QK_RC=$?` 로 받는다. `set -e` 라 그냥 두면 awk 실패가 **스크립트를 끊어**
  # 경고도 못 찍고 뒤의 contracts.md 등록도 건너뛴다 (처음에 그렇게 짰다가 걸렸다).
  if [ "${QK_RC:-0}" -ne 0 ]; then
    rm -f "$QK.t"
    echo "  경고  $QK 에서 \`export const queryKeys = {\` 여는 줄을 찾지 못했다."
    echo "        $domainCamel 블록을 등록하지 못했다 — 손으로 추가한다. 훅이 컴파일되지 않는다."
  else
    mv "$QK.t" "$QK"
    echo "  추가  $QK: $domainCamel 블록"
  fi
fi

# ── 교차 등록 2: contracts.md 소비 등록 ──────────────────────────
#   등록하지 않으면 제공 측이 필드명을 바꿔도 아무도 우리에게 알리지 않는다.
#   오늘 실제로 그 사고가 났다 (createdAt → registerDtm).
CT="claude_docs/contracts.md"
# 페어 백엔드가 등록돼 있으면(link-backend — project.md '페어 백엔드' 절) 제공자를
# 자동 기재한다. **추정이 아니다** — 사용자가 등록한 사실을 옮길 뿐이다. 제공자를
# 알아도 계약 확인은 아니다: 필드가 실서버 응답과 같은지는 여전히 실호출로만 판정된다.
PAIR_REPO=""
if [ -f claude_docs/project.md ]; then
  PAIR_REPO=$(awk -F'|' '/^## 페어 백엔드/ { s=1 }
                         s && /^\| 저장소 \|/ { v=$3; gsub(/[` ]/,"",v); print v; exit }' \
              claude_docs/project.md)
fi
if [ -n "$PAIR_REPO" ]; then
  PROVIDER="$PAIR_REPO"; PROV_NOTE="제공자는 페어 등록에서 자동 기재 — 필드는 실호출로 확인한다"
else
  PROVIDER="미확인";     PROV_NOTE="제공자를 확인해 채운다"
fi
if [ ! -f "$CT" ]; then
  echo "  경고  $CT 가 없다 — 소비 등록을 하지 못했다. 계약 변경 통지를 받을 수 없다"
elif grep -qF "$APIPATH" "$CT"; then
  echo "  건너뜀 $CT — $APIPATH 가 이미 등록돼 있다"
else
  # 필드 목록은 **실제로 만든 타입과 같아야** 한다. `id` 를 무조건 적으면
  # 우리가 읽지도 않는 필드를 "의존한다" 고 계약서가 단언한다.
  FLDS=$(printf '%s, ' "${NAMES[@]}"); FLDS="${FLDS%, }"
  [ -n "$ID_FIELD" ] && FLDS="$ID_FIELD, $FLDS"
  # 단건 경로도 등록한다. 만들어놓고 등록하지 않으면 detail·update·delete 가
  # 통지 대상에서 빠진다 — 교차 등록의 값이 절반으로 준다.
  DETAIL_ROW=""
  [ "$NEED_DETAIL_PATH" -gt 0 ] \
    && DETAIL_ROW="| \`$APIPATH/{id}\` | $PROVIDER | $FLDS | 단건. $PROV_NOTE |"
  # 봉투 모양을 비고에 명시한다. contracts.md 가 필드만 기록하면 봉투 불일치
  # (평평한 배열 vs PaginatedData — 목록이 조용히 비는 부류)를 계약으로 못 잡는다.
  ENV_NOTE="목록 응답: $([ "$PAGINATED" -eq 1 ] && echo 'PaginatedData{list,pagination}' || echo '평평한 배열 data: T[]')"
  awk -v p="$APIPATH" -v f="$FLDS" -v d="$DETAIL_ROW" -v env="$ENV_NOTE" \
      -v prov="$PROVIDER" -v pn="$PROV_NOTE" '
    /^\| 엔드포인트 \| 제공자 \| 우리가 읽는 필드 \| 비고 \|$/ { print; inhdr = 1; next }
    inhdr && /^\|---/ {
      print
      print "| `" p "` | " prov " | " f " | 소비 시작. " env ". " pn " |"
      if (d != "") print d
      inhdr = 0; next
    }
    /^\| \*\(없음\)\* \| - \| - \| - \|$/ && !kept { kept = 1; next }
    { print }
  ' "$CT" > "$CT.t" && mv "$CT.t" "$CT"
  if [ -n "$PAIR_REPO" ]; then
    echo "  추가  $CT: $APIPATH 소비 등록 (제공자 '$PAIR_REPO' — 페어 등록에서 자동 기재)"
  else
    echo "  추가  $CT: $APIPATH 소비 등록 (제공자는 '미확인' — 사람이 채운다)"
  fi
fi

# ── 네이밍 SSOT 확인: glossary 미등록 용어 경고 ──────────────────
#   생성기는 도메인명을 인자로 받아 그대로 쓴다 — glossary.md 를 거치지 않아
#   네이밍 SSOT 가 생성 경로에서 우회된다 (FE 2차 완주 실측: coupon 도메인 한 벌이
#   용어 미등록인 채 생성·등록됐다). 경고만 한다 — 등록은 naming-check(판단 작업)의
#   몫이고, 생성을 막으면 초기 스캐폴딩 흐름(용어사전이 비어 있는 게 정상)이 다 막힌다.
GLOSS="claude_docs/glossary.md"
if [ -f "$GLOSS" ] && ! grep -qiw -- "$DOMAIN" "$GLOSS"; then
  echo "  경고  $GLOSS 에 '$DOMAIN' 이 없다 — 네이밍 SSOT 미등록 용어다."
  echo "        naming-check 로 판정·등록한다 (등록 전까지 후속 이름들이 근거 없이 갈린다)"
fi

echo
# 패키지 매니저는 lockfile 로 판정한다. `yarn` 을 박아두면 npm 프로젝트가
# 첫 안내부터 못 따라간다 — scan.sh 가 포트를 package.json 에서 읽는 것과 같은 원칙이다.
if   [ -f "$DST/pnpm-lock.yaml" ];    then BUILD="pnpm build"
elif [ -f "$DST/yarn.lock" ];         then BUILD="yarn build"
elif [ -f "$DST/package-lock.json" ]; then BUILD="npm run build"
else                                       BUILD="npm run build"; fi
echo "완료. 다음 단계:"
echo "  1) $BUILD   # 타입체크. @/services·@/shared 경로 별칭이 맞는지 여기서 드러난다"
echo "  2) types.ts 의 필드가 **서버 실제 응답과 같은지** 확인한다."
echo "     타입은 우리가 손으로 쓴 선언이라 타입체크가 계약을 검증하지 않는다."
if [ -n "$PAIR_REPO" ]; then
  echo "  3) claude_docs/contracts.md 제공자는 '$PAIR_REPO' 로 자동 기재됐다 (페어 등록 — link-backend)."
  echo "     필드가 그 서버의 실제 응답과 같은지는 실호출로 확인한다."
else
  echo "  3) claude_docs/contracts.md 의 '제공자' 열을 채운다 (지금 '미확인')."
  echo "     비워두면 제공 측이 바꿀 때 통지 대상이 없다. 페어 백엔드가 있으면 /link-backend 로 등록한다."
fi
echo "  4) 화면은 features/ 또는 app/ 에 만든다 — conventions/frontend.md 계층 순서"
exit 0
