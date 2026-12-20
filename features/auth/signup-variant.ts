export type SignupVariant = 'email' | 'social';

export function resolveSignupVariant(raw: string | string[] | undefined): SignupVariant {
  return raw === 'social' ? 'social' : 'email';
}
