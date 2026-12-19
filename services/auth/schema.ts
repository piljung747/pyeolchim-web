import { z } from 'zod';

const notBlank = (value: string) => value.trim().length > 0;

export const loginSchema = z.object({
  email: z.string().refine(notBlank),
  password: z.string().refine(notBlank),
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

export type LoginFormValues = z.infer<typeof loginSchema>;
export type VerificationCodeFormValues = z.infer<typeof verificationCodeSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;
