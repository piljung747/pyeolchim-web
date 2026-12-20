import { z } from 'zod';

const notBlank = (value: string) => value.trim().length > 0;

// 업무 값의 최종 판정은 서버다. 여기 규칙은 계약 표를 옮긴 화면용 검사다
export const loginSchema = z.object({
  email: z.string().refine(notBlank),
  password: z.string().refine(notBlank),
});

export const emailSchema = z.object({
  email: z.string().trim().pipe(z.email().max(254)),
});

export const verificationCodeSchema = z.object({
  verificationCode: z.string().regex(/^[0-9]{6}$/),
});

export const signupSchema = z.object({
  password: z.string().regex(/^(?=.*[A-Za-z])(?=.*[0-9])[\x21-\x7E]{8,20}$/),
  nickname: z.string().regex(/^[가-힣A-Za-z0-9]{2,12}$/),
  ageOver14Agreed: z.literal(true),
  termsAgreed: z.literal(true),
  privacyAgreed: z.literal(true),
  emailNotificationAgreed: z.boolean(),
});
