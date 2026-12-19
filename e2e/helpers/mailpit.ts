import { expect } from '@playwright/test';

const MAILPIT_URL = process.env.E2E_MAILPIT_URL;
const MAIL_SUBJECT = '[펼침] 인증번호를 확인해 주세요';
const VERIFICATION_CODE_PATTERN =/인증번호는 ([0-9]{6})예요/;
const WAIT_LIMIT_MS = 10_000;
const POLL_INTERVAL_MS = 500;

export const MAILPIT_SKIP_REASON = '로컬 메일 수신기 없음 (E2E_MAILPIT_URL 미설정)';

interface MailpitSearchResponse {
  messages: Array<{ ID: string }>;
}

interface MailpitMessage {
  Subject: string;
  Text: string;
}

export function isMailpitConfigured(): boolean {
  return Boolean(MAILPIT_URL);
}

// 설정한 수신기에 닿지 않는 것은 표본 부족이 아니라 환경 결함이라 skip 하지 않고 실패시킨다
async function getJson<T>(path: string): Promise<T> {
  const url = `${MAILPIT_URL}${path}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Mailpit 이 ${response.status} 를 돌려줬다: ${url}`);
  return (await response.json()) as T;
}

// 검색 결과는 받은 시각 내림차순이라 첫 통이 마지막 메일이다 — 마지막에 받은 번호만 유효하다는 서버 규칙과 맞는다
async function findLatestMessageId(email: string): Promise<string | null> {
  const query = encodeURIComponent(`to:"${email}"`);
  const result = await getJson<MailpitSearchResponse>(`/api/v1/search?query=${query}&limit=1`);
  return result.messages[0]?.ID ?? null;
}

export async function readVerificationCode(email: string): Promise<string> {
  if (!MAILPIT_URL) throw new Error(MAILPIT_SKIP_REASON);
  const deadline = Date.now() + WAIT_LIMIT_MS;
  let messageId = await findLatestMessageId(email);
  while (messageId === null && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    messageId = await findLatestMessageId(email);
  }
  if (messageId === null) throw new Error(`${email} 로 온 메일이 ${WAIT_LIMIT_MS / 1000}초 안에 없다`);

  const message = await getJson<MailpitMessage>(`/api/v1/message/${messageId}`);
  expect(message.Subject).toBe(MAIL_SUBJECT);
  const matched = VERIFICATION_CODE_PATTERN.exec(message.Text);
  if (!matched) throw new Error(`메일 본문에서 인증번호를 찾지 못했다: ${message.Text.slice(0, 200)}`);
  return matched[1];
}
