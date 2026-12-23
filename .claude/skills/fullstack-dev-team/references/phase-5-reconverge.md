<!-- `fullstack-dev-team` 절차의 한 절이다. 목차와 공통 규칙은 `../SKILL.md` 에 있다 (ADR 0084). -->

## Phase 5: 재수렴 — 기계 판정

병렬이 끝났다고 완료가 아니다. **판정하지 않은 것을 통과로 세지 않는다** (전 도구 공통).

**판정기 실행은 graph-run 경유가 기본이다** (ADR 0038 — 경유가 gate-runs.jsonl 적재를 겸한다:
`bash .claude/skills/graph-run/scripts/graph-run.sh <노드> [--project=<저장소>] [-- <인자>]`.
graph-run 이 없는 설치본이면 판정기 직접 호출로 폴백하고 그 사실을 머지 계획에 적는다).

| 순서 | 판정 | 도구 |
|---|---|---|
| 1 | BE 미커밋 변경·컴파일 | `graph-run check` (BE 저장소 대상 — `harness check` 를 경유 실행) |
| 2 | FE 정적 규약 | `graph-run fe-check -- --json=<파일>` + `graph-run code-connect-check` (`*.figma.ts` 가 있는 FE 만 — ADR 0028) |
| 3 | BE 실기동 | `graph-run smoke` (BE 저장소 대상) — BE 트랙의 `16_verify_scope.md` 등급이 4 이거나 `runtime-verifier` 표에 걸릴 때. 등급 ≤3 이면 "범위 밖" 으로 적고 4 의 계약 실측은 BE 트랙이 띄운 서버로 (ADR 0064) |
| 4 | **계약 실측** — BE 서버 기동 상태에서 FE 선언 대조 | `graph-run contract-check` — **이것만이 계약의 확정이다.** list 없는 도메인·필수 파라미터가 있으면 알려진 표본을 `-- --sample=<도메인>:<값>` 로 **기본으로** 명시한다 (ADR 0039 의 옵트인을 팀 실행에서는 기본으로 켠다 — 스펙 0016: 벤치마크 실행의 실호출 축이 이 옵션이다. 단건 실호출이 벤더 경유 5xx 를 잡는 유일한 게이트 자리다. 값의 출처는 스펙·시드 데이터 — 지어내지 않고, 출처가 없으면 SKIP 사유를 기록에 남긴다) |
| 5 | **화면 실기동** — FE 를 띄워 브라우저 판정 (라우트 스모크·시나리오) | `graph-run e2e-check -- --keep` (ADR 0016) — Playwright 배선이 있는 FE 만. 3·4 의 BE 기동 상태를 그대로 재사용하므로 이 순서다. 미배선이면 미실행(2)으로 보고하고, 화면 확인은 사람 육안 몫으로 명시한다. **스펙 §3 이 이름 붙인 `e2e/*.spec.ts` 가 없으면** 그 수용 기준은 미판정이고 그 파일은 FE 트랙의 남은 범위다 — 재작업으로 되돌린다(MVP 10 슬라이스에 수단 파일 2/10 실측) |
| 5-2 | **Figma 대조** — 오케스트레이터가 `render-shot.sh` 로 프레임 viewport 스크린샷 · `.compare.png` · `.hints/` 를 만들고, 재료 목록만 넘겨 `design-comparer` 를 부른다. **입력에 구현 보고서를 넣지 않는다** (기계 게이트가 아니다) | `render-shot.sh` + `design-comparer` → `13_design_compare.md` (`conventions/frontend.md` `### 대조 결과 양식`, ADR 0027 · 스펙 0035) — 5 의 `--keep` 서버에 붙는다. 치명·주요는 FE 트랙 재작업이고, 남으면 머지 계획에 "완료"를 적지 않고 사용자에게 올린다. 경미는 남은 차이로 적는다. 최종 육안은 사람 |
| 5-2b | **`design-check`** — 5-2 가 실제로 이루어졌는지 기계가 본다 | `graph-run design-check -- --json=_workspace/13_design_check.json` (ADR 0031 — 지정한 보고서가 적재에 재사용된다, ADR 0038). `exit 1` 이면 **머지 계획에 "완료"를 적지 않는다** — 재료가 없으면 5-2 의 비교는 일어나지 않았거나 다른 그림을 본 것이다. `exit 2`(디자인 소스 미등록·작업 앱이 디자인 소스의 대상 앱이 아님)는 "판정 밖"으로 적는다. 모노레포면 작업 앱을 `--app=<앱>` 으로 넘긴다 (이슈 #144) |
| 6 | **보안 검사** (ADR 0082, 스펙 0070) — 두 저장소 각각 | `graph-run security-check --project=<저장소> -- --mode=changed`. 그 저장소에서 의존성 파일(`build.gradle`·`settings.gradle`·`gradle/libs.versions.toml`·`pom.xml`·`package.json`·lockfile)이 바뀌었으면 `--mode=changed,dependency` 로 돌린다. FAIL·WARN 이면 `security-audit` 스킬을 사용자에게 제안만 하고 스스로 부르지 않으며, FAIL 때문에 재수렴을 멈추지 않는다. 미실행(2)은 사유와 함께 머지 계획에 적는다 |
| 7 | **산출물 품질 검증** (ADR h0185, 스펙 0234). 두 저장소 각각 | `ai-slop-review` 스킬의 `## 자동 실행` 절을 따른다. `./harness slop-check --mode` 가 `off`·`manual` 이면 건너뛴다. `advisory`·`enforce` 이면 그 저장소에서 이번 실행이 만들거나 고친 문서를 검증하고 `./harness slop-check --verdict=_workspace/21_slop_review.json` 의 종료 코드를 읽는다. `enforce` 에서 1(CRITICAL 발견)이나 2(미판정)면 사용자에게 올리고 머지 계획에 "완료"를 적지 않는다 |

- 실패는 해당 트랙 오케스트레이터의 재작업 규칙(최대 2회)으로 되돌린다
- 미실행(2)은 사유와 함께 보고한다. 통과로 적지 않는다
- `contract-check` 어긋남은 **FE 선언이 아니라 계약 문서부터** 되짚는다 — 문서와 서버가
  다르면 Phase 2 산출이 틀린 것이고, 양쪽 수정이 필요할 수 있다
