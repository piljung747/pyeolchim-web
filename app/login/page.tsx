import { RETURN_TO_PARAM } from '@/constants/routes';

import { LoginContent } from './_components/login-content';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <LoginContent returnTo={params[RETURN_TO_PARAM]} />;
}
