// e2e-check 의 시나리오 집계 — Playwright JSON 보고서와 종료 코드에서 판정 근거를 낸다.
//
// 사용법: node scenario-eval.cjs <playwright.json> <Playwright 종료 코드> <범위 지정 여부 0|1>
//
// 별도 파일인 이유: 집계는 e2e-check 전체 실행(next build·브라우저)이 있어야만 닿는 자리라
// selftest 가 가짜 보고서와 종료 코드로 직접 구동할 수 있어야 한다 (이슈 #445).
//
// 출력은 KEY=VALUE 행이다. 보고서를 읽지 못하면 `P=ERR` 한 줄만 낸다.
//   P·F·S    통과(expected·flaky)·실패·건너뜀 테스트 수
//   NAMES    실패한 테스트 제목(5건까지)
//   ERRN     보고서 최상위 errors 배열의 길이 — spec 로드 오류·globalSetup 실패가 여기에 담긴다.
//            이 경우 테스트가 시작되기 전에 깨졌으므로 집계 P·F·S 는 0 이다
//   ERRMSG   errors[0] 메시지의 첫 줄
//   RC       받은 종료 코드
//   VERDICT  errors     errors 가 비어 있지 않다 → 집계와 무관하게 FAIL
//            scope0     범위를 주었는데 집계가 0/0/0 이다 → FAIL (이슈 #193)
//            exitcode   종료 코드가 0 이 아닌데 실패 집계가 0 이다 → FAIL
//            zero       집계 0/0/0 이고 종료 코드 0·errors 0 이다 → SKIP
//            ok         그 밖 (개별 테스트 실패는 F 로 따로 FAIL 이 된다)
//
// 종료 코드를 받지 못했으면(숫자가 아니면) exitcode 판정은 하지 않는다.
const fs = require('fs');
const [jsonPath, rcArg, scopedArg] = process.argv.slice(2);
try {
  const j = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  let p = 0, f = 0, s = 0;
  const names = [];
  const walk = (su) => {
    (su.suites || []).forEach(walk);
    (su.specs || []).forEach((sp) => {
      (sp.tests || []).forEach((t) => {
        const st = t.status || '';
        if (st === 'expected' || st === 'flaky') p++;
        else if (st === 'skipped') s++;
        else { f++; names.push(sp.title); }
      });
    });
  };
  (j.suites || []).forEach(walk);

  const errors = Array.isArray(j.errors) ? j.errors : [];
  const first = errors.length ? String(errors[0].message || errors[0].value || '') : '';
  const errmsg = first.replace(/\x1b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim()) || '';
  const rc = rcArg !== undefined && rcArg !== '' && Number.isInteger(Number(rcArg)) ? Number(rcArg) : null;
  const scoped = scopedArg === '1';

  let verdict = 'ok';
  if (errors.length) verdict = 'errors';
  else if (p + f + s === 0 && scoped) verdict = 'scope0';
  else if (rc !== null && rc !== 0 && f === 0) verdict = 'exitcode';
  else if (p + f + s === 0) verdict = 'zero';

  process.stdout.write(
    'P=' + p + '\nF=' + f + '\nS=' + s + '\nNAMES=' + names.slice(0, 5).join(' / ') + '\n' +
    'ERRN=' + errors.length + '\nERRMSG=' + errmsg.trim().slice(0, 160) + '\n' +
    'RC=' + (rc === null ? '' : rc) + '\nVERDICT=' + verdict + '\n');
} catch (e) {
  process.stdout.write('P=ERR\n');
}
