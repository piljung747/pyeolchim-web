# e2e/ — Playwright 시나리오

`{여정|도메인}.spec.ts` 를 여기 만든다 — 규칙은 `claude_docs/conventions/frontend.md` E2E 절.
전 정적 라우트의 스모크(HTTP·JS 오류·빈 렌더)는 `e2e-check` 가 파일 없이도 판정한다 —
여기는 **동적 라우트와 사용자 여정**(입력→이동→확인)의 자리다.
페어 백엔드가 필요한 테스트는 `test.skip(process.env.E2E_BACKEND !== 'live', '페어 백엔드 필요')`.

## 환경변수

| 이름 | 값 | 없을 때 |
|---|---|---|
| `E2E_BACKEND` | `live` 면 페어 백엔드가 떠 있다는 뜻이다 | 페어 백엔드가 필요한 테스트가 skip 한다 |
| `E2E_USER_EMAIL`, `E2E_USER_PASSWORD` | 시드 계정. 페어 백엔드 저장소 `_workspace/smoke.env` 의 값과 같다 | 시드 계정이 필요한 테스트가 사유와 함께 skip 한다 |
| `E2E_MAILPIT_URL` | 로컬 메일 수신기 Mailpit 의 HTTP 주소다. 기본 포트는 8025 이므로 `http://localhost:8025` 이다 | 정답 인증번호가 필요한 테스트만 사유와 함께 skip 한다 |

- `E2E_MAILPIT_URL` 이 있는데 연결되지 않으면 skip 이 아니라 실패다. 설정한 수신기가 죽은 것은 환경 결함이기 때문이다.
- 시드 계정으로 틀린 비밀번호를 연달아 시도하지 않는다. 5회 실패하면 10분 잠겨 병렬 워커의 다른 테스트가 함께 실패한다.
- 근거는 페어 백엔드 저장소의 스펙 0001 과 `_workspace/10_fullstack_contract.md` `### 6` 이다.
