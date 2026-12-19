import { RETURN_TO_PARAM } from '@/constants/routes';

import { SignupContent } from './_components/signup-content';

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <SignupContent returnTo={params[RETURN_TO_PARAM]} />;
}
