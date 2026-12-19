# e2e/ — Playwright 시나리오

`{여정|도메인}.spec.ts` 를 여기 만든다 — 규칙은 `claude_docs/conventions/frontend.md` E2E 절.
전 정적 라우트의 스모크(HTTP·JS 오류·빈 렌더)는 `e2e-check` 가 파일 없이도 판정한다 —
여기는 **동적 라우트와 사용자 여정**(입력→이동→확인)의 자리다.
페어 백엔드가 필요한 테스트는 `test.skip(process.env.E2E_BACKEND !== 'live', '페어 백엔드 필요')`.
