export const ACCOUNT_API = {
  ME: '/v1/accounts/me',
  NICKNAME: '/v1/accounts/me/nickname',
  PROFILE_IMAGE: '/v1/accounts/me/profile-image',
  EMAIL_NOTIFICATION: '/v1/accounts/me/email-notification',
  WITHDRAWAL: '/v1/accounts/me/withdrawal',
  WITHDRAWAL_RESULT: (withdrawReqId: string) => `/v1/accounts/withdrawals/${withdrawReqId}`,
} as const;
