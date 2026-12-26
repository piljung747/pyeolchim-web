export const SEED_SKIP_REASON = '시드 계정 없음 (E2E_USER_EMAIL · E2E_USER_PASSWORD 미설정)';

export function readSeedAccount(): { email: string; password: string } | null {
  const email = process.env.E2E_USER_EMAIL;
  const password = process.env.E2E_USER_PASSWORD;
  return email && password ? { email, password } : null;
}
