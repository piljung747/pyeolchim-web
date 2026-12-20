import Link from 'next/link';
import type { FormEvent } from 'react';

import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/constants/routes';

import { LOGIN_TEXT } from '../constants';
import type { LoginViewProps } from '../types';
import { SocialLoginButton } from './social-login-button';

const EMAIL_ID = 'login-email';
const PASSWORD_ID = 'login-password';
const ERROR_ID = 'login-error';
const SUBMIT_REASON_ID = 'login-submit-reason';

const styles = {
  titleGroup: 'flex flex-col gap-2',
  intro: 'text-body-14-regular text-text-secondary',
  title: 'text-heading-24-bold text-text-primary',
  socialLoginError: 'text-label-13-regular text-text-danger',
  socialGroup: 'flex flex-col gap-3',
  divider: 'flex items-center gap-3',
  dividerLine: 'h-px flex-1 bg-border-default',
  dividerText: 'text-body-14-regular text-text-tertiary',
  form: 'flex flex-col gap-4',
  submitGroup: 'flex flex-col gap-2',
  submit: 'w-full',
  submitReason: 'text-center text-label-13-regular text-text-tertiary',
  links: 'flex items-center justify-center gap-6',
  link: 'text-body-14-medium text-text-secondary',
};

export function LoginView({
  email,
  password,
  errorMessage,
  socialLoginErrorMessage,
  isSubmittable,
  isSubmitting,
  pendingSocialProvider,
  signupHref,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onSocialLogin,
}: LoginViewProps) {
  const hasError = errorMessage !== null;
  const isSocialLoginPending = pendingSocialProvider !== null;
  const isInputDisabled = isSubmitting || isSocialLoginPending;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  // [비밀번호를 잊었어요]·[이메일로 가입하기] 를 미리 받으면 로그인 직후 '비로그인 화면 → /' 리다이렉트가 라우터 캐시에 남는다
  return (
    <CenteredCardLayout>
      <div className={styles.titleGroup}>
        <p className={styles.intro}>{LOGIN_TEXT.INTRO}</p>
        <h1 className={styles.title}>{LOGIN_TEXT.TITLE}</h1>
      </div>
      {socialLoginErrorMessage !== null && (
        <p role="alert" className={styles.socialLoginError}>
          {socialLoginErrorMessage}
        </p>
      )}
      <div className={styles.socialGroup}>
        <SocialLoginButton
          provider="KAKAO"
          isPending={pendingSocialProvider === 'KAKAO'}
          disabled={isInputDisabled}
          onClick={onSocialLogin}
        />
        <SocialLoginButton
          provider="NAVER"
          isPending={pendingSocialProvider === 'NAVER'}
          disabled={isInputDisabled}
          onClick={onSocialLogin}
        />
        <SocialLoginButton
          provider="GOOGLE"
          isPending={pendingSocialProvider === 'GOOGLE'}
          disabled={isInputDisabled}
          onClick={onSocialLogin}
        />
      </div>
      <div className={styles.divider}>
        <span className={styles.dividerLine} />
        <span className={styles.dividerText}>{LOGIN_TEXT.EMAIL_DIVIDER}</span>
        <span className={styles.dividerLine} />
      </div>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <Field>
          <FieldLabel htmlFor={EMAIL_ID}>{LOGIN_TEXT.EMAIL_LABEL}</FieldLabel>
          <Input
            id={EMAIL_ID}
            type="email"
            autoComplete="email"
            placeholder={LOGIN_TEXT.EMAIL_PLACEHOLDER}
            value={email}
            disabled={isInputDisabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? ERROR_ID : undefined}
            onChange={(event) => onEmailChange(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={PASSWORD_ID}>{LOGIN_TEXT.PASSWORD_LABEL}</FieldLabel>
          <Input
            id={PASSWORD_ID}
            type="password"
            autoComplete="current-password"
            placeholder={LOGIN_TEXT.PASSWORD_PLACEHOLDER}
            value={password}
            disabled={isInputDisabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? ERROR_ID : undefined}
            onChange={(event) => onPasswordChange(event.target.value)}
          />
          {hasError && <FieldError id={ERROR_ID}>{errorMessage}</FieldError>}
        </Field>
        <div className={styles.submitGroup}>
          <Button
            type="submit"
            size="lg"
            className={styles.submit}
            disabled={!isSubmittable || isSocialLoginPending}
            isPending={isSubmitting}
            aria-describedby={isSubmittable ? undefined : SUBMIT_REASON_ID}
          >
            {LOGIN_TEXT.SUBMIT}
          </Button>
          {!isSubmittable && (
            <p id={SUBMIT_REASON_ID} className={styles.submitReason}>
              {LOGIN_TEXT.SUBMIT_DISABLED_REASON}
            </p>
          )}
        </div>
      </form>
      <div className={styles.links}>
        <Link href={ROUTES.PASSWORD_RESET} prefetch={false} className={styles.link}>
          {LOGIN_TEXT.FORGOT_PASSWORD}
        </Link>
        <Link href={signupHref} prefetch={false} className={styles.link}>
          {LOGIN_TEXT.SIGNUP_LINK}
        </Link>
      </div>
    </CenteredCardLayout>
  );
}
