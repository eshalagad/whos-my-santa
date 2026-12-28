import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { api } from '../api';
import type { AuthSession, AuthStatus } from '../types';

interface AdminLoginPageProps {
  onAuthenticated: (session: AuthSession) => void;
  onNavigate: (path: string) => void;
}

const GIFT_CLOSED_IMG = '/src/assets/images/gift_box_closed_1798470425886.jpg';

export function AdminLoginPage({ onAuthenticated, onNavigate }: AdminLoginPageProps) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getAuthStatus()
      .then((res) => {
        if (active) setStatus(res);
      })
      .catch(() => {
        if (active) setStatus({ needsSetup: false, envManaged: false });
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isSetup = Boolean(status?.needsSetup);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    if (isSetup) {
      if (password.length < 8) {
        setError('Please choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const session = isSetup
        ? await api.setupAdmin(trimmedEmail, password)
        : await api.loginAdmin(trimmedEmail, password);
      onAuthenticated(session);
      onNavigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl items-center justify-center px-5 py-10 sm:px-8">
      <div className="soft-card grid w-full overflow-hidden rounded-[32px] md:grid-cols-12">
        {/* Pastel Visual Side */}
        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-blush/60 via-cream to-lavender/55 p-8 text-center md:col-span-5">
          {!imgError ? (
            <img
              src={GIFT_CLOSED_IMG}
              alt="Closed pastel pink gift box tied with a lavender satin bow"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-44 w-44 object-contain pastel-wash-art sm:h-52 sm:w-52"
            />
          ) : (
            <div className="flex h-36 w-36 items-center justify-center rounded-3xl bg-white/80">
              <Lock className="h-10 w-10 text-blush-deep" aria-hidden="true" />
            </div>
          )}
          <h2 className="mt-4 font-display text-2xl font-semibold text-plum">
            Who&apos;s My Santa?
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-plum-soft">
            Manage your Secret Santa guest lists, generate private matches, and share unique reveal
            links with friends.
          </p>
        </div>

        {/* Form Side */}
        <div className="p-7 sm:p-10 md:col-span-7">
          {loadingStatus ? (
            <div className="space-y-4 py-10">
              <div className="h-8 w-48 animate-pulse rounded-xl bg-blush/60" />
              <div className="h-4 w-72 animate-pulse rounded-lg bg-lavender/60" />
              <div className="mt-6 h-12 w-full animate-pulse rounded-xl bg-line/60" />
              <div className="h-12 w-full animate-pulse rounded-xl bg-line/60" />
            </div>
          ) : (
            <>
              <p className="text-xs font-medium text-blush-deep">
                {isSetup ? 'First-time organizer setup' : 'Admin access'}
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-plum">
                {isSetup ? 'Create your admin account' : 'Welcome back'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-plum-soft">
                {isSetup
                  ? 'Set the email and password that will protect your Secret Santa dashboard. This one-time setup locks automatically once saved.'
                  : 'Sign in with your organizer email and password to manage your gift exchanges.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-plum mb-1.5"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-soft"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-[46px] w-full rounded-xl border border-line bg-cream/60 py-2.5 pl-10 pr-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-plum mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-soft"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password"
                      type="password"
                      autoComplete={isSetup ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSetup ? 'At least 8 characters' : 'Enter your password'}
                      className="min-h-[46px] w-full rounded-xl border border-line bg-cream/60 py-2.5 pl-10 pr-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                    />
                  </div>
                </div>

                {isSetup && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-sm font-medium text-plum mb-1.5"
                    >
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-soft"
                        aria-hidden="true"
                      />
                      <input
                        id="admin-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="min-h-[46px] w-full rounded-xl border border-line bg-cream/60 py-2.5 pl-10 pr-4 text-sm text-plum placeholder:text-plum-soft/60 focus:border-blush-deep focus:bg-white focus:outline-none focus:ring-2 focus:ring-blush"
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#efc6cf] bg-[#fdf1f4] px-4 py-2.5 text-sm text-[#8e2943]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blush-deep px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blush-hover cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? isSetup
                        ? 'Creating account...'
                        : 'Signing in...'
                      : isSetup
                        ? 'Create admin account & continue'
                        : 'Sign in to dashboard'}
                  </span>
                  {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-plum-soft">
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="hover:text-plum underline underline-offset-4 cursor-pointer"
                >
                  Back to home
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
