<!-- `front-dev-team` 절차의 한 절이다. 목차와 공통 규칙은 `../SKILL.md` 에 있다 (ADR 0084). -->

## 데이터 전달

**태스크 기반**(조율) + **파일 기반**(산출물) + **메시지 기반**(실시간 소통).

`_workspace/` 파일 규약 — 슬롯 번호는 `backend-dev-team` 과 같다 (역할 고정, 순서 아님):

| 파일 | 작성자 |
|---|---|
| `00_design.md` | solution-architect |
| `01_docs_brief.md` | docs-navigator |
| `02_naming_verdict.md` | naming-guardian |
| `03_impl_report.md` | frontend-implementer |
| `04_audit_report.md` | convention-auditor |
| `15_comment_report.md` · `15_comment_check.json` | comment-guardian (주석 축 — 04 와 합치지 않는다. 지적 주체와 제거 주체가 같아야 추적된다. ADR 0048) |
| `05_docs_sync.md` | docs-curator |
| `06_fecheck_report.md` | (오케스트레이터 — fe-check 종료 코드·출력. 백엔드의 `06_runtime_report.md` 자리) |
| `07_rootcause.md` | root-cause-analyst |
| `08_spec_report.md` | **오케스트레이터** (spec-check 기계 게이트 — 에이전트 아님) |
| `09_e2e_report.md` | **오케스트레이터** (e2e-check 기계 게이트 — Playwright 배선 프로젝트만. 미배선이면 만들지 않고 "미실행"으로 보고) |
| `14_defect_report.md` | defect-hunter (결함 축 — 04 와 합치지 않는다. ADR 0044) |
| `13_design_compare.md` | **design-comparer** (6-3 Figma 대조 — 대조 결과 양식대로. 머리의 `design-check` 종료 코드와 재작업 라운드는 오케스트레이터가 적는다. 화면이 안 걸리면 만들지 않는다 — ADR 0027 · 스펙 0035) |
| `13_design_check.json` | **오케스트레이터** (6-3b `design-check --json` — 대조가 실제로 이루어졌는지의 기계 판정. `exit 1` 이면 "완료" 금지 — ADR 0031) |
| `design-ref/{슬러그}.png` · `render/{슬러그}@{WxH}.png` · `.compare.png` · `.hints/` | 참조는 **오케스트레이터**(1-0b — Figma 프레임 PNG), 렌더·비교·힌트는 구현자·오케스트레이터(`render-shot.sh`). 그 재료를 읽는 것이 대조다 (ADR 0027 · 스펙 0035) |
| `12_design_spec.md` | **오케스트레이터** (1-0b 에서 확정한 디자인 규격 + 화면↔노드↔프레임 크기↔참조 파일 표(ADR 0027) + 토큰 대응·프로토타입 동작 힌트·컴포넌트 매핑·충돌 표(ADR 0026) — 서브에이전트는 MCP 를 못 부르므로 이 파일이 규격의 유일한 하달 통로다. 화면이 안 걸리면 만들지 않는다 — ADR 0021) |

중간 파일은 보존한다 (사후 검증·감사 추적). 최종 산출물은 실제 소스 파일과 `claude_docs/` 수정분이다.

**팀이 없을 때의 이중 모드와의 관계:** `frontend-implementer` 를 단독 호출하면 `_workspace/` 가 없는 것이 정상이고 보고는 반환 텍스트다. **이 오케스트레이터가 팀을 짜면 `_workspace/` 를 만들고**, 그때부터 팀원 보고는 파일이다. 단, **UI 가 바뀌는 단독 호출의 Figma 대조**는 파일 규약과 무관하게 호출자 의무다 — 참조 PNG 를 (임시 경로라도) 고정해 `--ref-dir` 로 넘기고 `.compare.png` 를 읽는다 (ADR 0027).
