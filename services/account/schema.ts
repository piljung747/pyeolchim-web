import { signupSchema } from '@/services/auth';

export const nicknameSchema = signupSchema.pick({ nickname: true });
