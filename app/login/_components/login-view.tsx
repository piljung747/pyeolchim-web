import Link from 'next/link';
import type { FormEvent } from 'react';

import { AppHeader } from '@/components/common/app-header/app-header';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { LOGIN_TEXT } from '../constants';
import type { LoginViewProps } from '../types';

const ERROR_ID = 'login-error';
const SUBMIT_REASON_ID = 'login-submit-reason';

const styles = {
  root: 'flex min-h-dvh flex-col bg-muted',
  main: 'flex flex-1 flex-col items-center px-4 py-12 sm:px-0',
  card: 'flex w-full max-w-[480px] flex-col gap-4 rounded-2xl bg-card p-6 sm:p-10',
  title: 'text-[26px] leading-[1.5] font-bold text-foreground',
  form: 'flex flex-col gap-3',
  submitGroup: 'flex flex-col gap-1.5',
  links: 'flex justify-center gap-4',
};

export function LoginView({
  email,
  password,
  errorMessage,
  isSubmittable,
  isSubmitting,
  signupHref,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: LoginViewProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <div className={styles.root}>
      <AppHeader />
      <main className={styles.main}>
        <section className={styles.card}>
          <h1 className={styles.title}>{LOGIN_TEXT.TITLE}</h1>
          <form className={styles.form} noValidate onSubmit={handleSubmit}>
            <Field>
              <FieldLabel htmlFor="login-email">{LOGIN_TEXT.EMAIL_LABEL}</FieldLabel>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder={LOGIN_TEXT.EMAIL_PLACEHOLDER}
                value={email}
                aria-invalid={errorMessage !== null}
                aria-describedby={errorMessage !== null ? ERROR_ID : undefined}
                onChange={(event) => onEmailChange(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="login-password">{LOGIN_TEXT.PASSWORD_LABEL}</FieldLabel>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder={LOGIN_TEXT.PASSWORD_PLACEHOLDER}
                value={password}
                aria-invalid={errorMessage !== null}
                aria-describedby={errorMessage !== null ? ERROR_ID : undefined}
                onChange={(event) => onPasswordChange(event.target.value)}
              />
              {errorMessage !== null && <FieldError id={ERROR_ID}>{errorMessage}</FieldError>}
            </Field>
            <div className={styles.submitGroup}>
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={!isSubmittable || isSubmitting}
                aria-describedby={isSubmittable ? undefined : SUBMIT_REASON_ID}
              >
                {LOGIN_TEXT.SUBMIT}
              </Button>
              {!isSubmittable && (
                <FieldDescription id={SUBMIT_REASON_ID}>{LOGIN_TEXT.SUBMIT_DISABLED_REASON}</FieldDescription>
              )}
            </div>
          </form>
          <div className={styles.links}>
            <Button asChild variant="link" size="sm">
              {/* 로그인 성공 직후 미리 받으면 '/signup → /' 리다이렉트가 라우터 캐시에 남는다 (AppHeader 와 같은 이유) */}
              <Link href={signupHref} prefetch={false}>
                {LOGIN_TEXT.SIGNUP_LINK}
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
