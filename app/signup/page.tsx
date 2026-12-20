import { RETURN_TO_PARAM, SIGNUP_VARIANT_PARAM, resolveReturnTo, resolveSignupVariant } from '@/features/auth';

import { SignupContent } from './_components/signup-content';
import { SocialSignupContent } from './_components/social-signup-content';

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // 소셜 가입은 제공자 왕복 전에 저장한 돌아갈 화면을 쓰므로 쿼리의 returnTo 를 받지 않는다
  if (resolveSignupVariant(params[SIGNUP_VARIANT_PARAM]) === 'social') return <SocialSignupContent />;
  return <SignupContent returnTo={resolveReturnTo(params[RETURN_TO_PARAM])} />;
}
