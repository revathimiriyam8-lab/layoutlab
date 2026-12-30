import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeSlash } from '@phosphor-icons/react';
import { LayoutLabMark } from '../components/BrandMark';
import { api, ApiError } from '../lib/api';
import type { UserPreferences, UserProfile } from '../types';

export function AuthPage({
  mode,
  onSwitchMode,
  onSuccess,
  onBackHome,
}: {
  mode: 'login' | 'register';
  onSwitchMode: (next: 'login' | 'register') => void;
  onSuccess: (user: UserProfile, preferences: UserPreferences) => void;
  onBackHome: () => void;
}) {
  const [name, setName] = useState('');
  const [studioName, setStudioName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (mode === 'register' && name.trim().length < 2) {
      errs.name = 'Enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (mode === 'register' && password.length < 8) {
      errs.password = 'Use at least 8 characters for your password.';
    } else if (mode === 'login' && !password) {
      errs.password = 'Enter your password.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name: name.trim(), email: email.trim(), password, studioName: studioName.trim() })
          : await api.login({ email: email.trim(), password });
      onSuccess(res.user, res.preferences);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete sign in. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setGuestLoading(true);
    try {
      const res = await api.guest();
      onSuccess(res.user, res.preferences);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not open guest workspace.');
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--surface-canvas)]">
      {/* Editorial Visual Side Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[#24231F] text-[#E9E4DA] flex-col justify-between p-12 overflow-hidden">
        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2 title-3 font-semibold text-[#E9E4DA] cursor-pointer"
          >
            <LayoutLabMark size={22} />
            LayoutLab
          </button>
          <span className="caption-4 text-[#AAA69D]">Editorial Studio</span>
        </div>

        <div className="relative z-10 my-10">
          <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#393732] mb-8">
            <img
              src="/src/assets/images/editorial_print_studio_1798433194510.jpg"
              alt="Print studio desk with magazine spreads and ruler"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <h2 className="heading-3 text-[#F2EFE8] mb-3 max-w-[460px]">
            Design stories with print clarity
          </h2>
          <p className="body-3 text-[#C3BCB0] max-w-[440px]">
            Compose magazine spreads, broadsheets, exhibition posters, and reports with live Swiss grids and local JSON storage.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 caption-5 text-[#AAA69D]">
          <span>Paper #E9E4DA</span>
          <span>·</span>
          <span>Ink #24231F</span>
          <span>·</span>
          <span>Vermilion #D6533D</span>
        </div>
      </div>

      {/* Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-center items-center px-6 py-12 md:px-12">
        <div className="w-full max-w-[420px]">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 caption-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-8 cursor-pointer"
          >
            <ArrowLeft size={16} />
            Back to home
          </button>

          <h1 className="heading-4 text-[var(--text-primary)] mb-2">
            {mode === 'register' ? 'Create your studio account' : 'Sign in to LayoutLab'}
          </h1>
          <p className="body-6 text-[var(--text-secondary)] mb-8">
            {mode === 'register'
              ? 'Your starter magazine and newspaper layouts are prepared automatically.'
              : 'Continue editing your saved publications and design systems.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-[var(--border-error)] bg-[var(--surface-error-subtle)] text-[var(--text-error)] px-4 py-3 body-6"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block title-5 text-[var(--text-primary)] mb-1.5">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.name)}
                    placeholder="Clara Lindqvist"
                    className="input-editorial w-full"
                  />
                  {fieldErrors.name && (
                    <p className="caption-5 text-[var(--text-error)] mt-1">{fieldErrors.name}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="auth-studio" className="block title-5 text-[var(--text-primary)] mb-1.5">
                    Studio or publication name
                  </label>
                  <input
                    id="auth-studio"
                    type="text"
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="North Press Studio"
                    className="input-editorial w-full"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block title-5 text-[var(--text-primary)] mb-1.5">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                placeholder="editor@publication.org"
                className="input-editorial w-full"
              />
              {fieldErrors.email && (
                <p className="caption-5 text-[var(--text-error)] mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="auth-password" className="block title-5 text-[var(--text-primary)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                  className="input-editorial w-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                >
                  {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="caption-5 text-[var(--text-error)] mt-1">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || guestLoading}
              className="btn-editorial-primary button-md w-full mt-2 cursor-pointer"
            >
              {submitting
                ? mode === 'register'
                  ? 'Creating workspace...'
                  : 'Signing in...'
                : mode === 'register'
                ? 'Create account'
                : 'Sign in'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-[var(--border-primary)]" />
            <span className="caption-5 text-[var(--text-muted)]">or</span>
            <div className="h-[1px] flex-1 bg-[var(--border-primary)]" />
          </div>

          <button
            type="button"
            onClick={handleGuest}
            disabled={guestLoading || submitting}
            className="btn-editorial-secondary button-md w-full cursor-pointer"
          >
            {guestLoading ? 'Preparing starter workspace...' : 'Open guest studio workspace'}
          </button>

          <p className="mt-6 body-6 text-[var(--text-secondary)] text-center">
            {mode === 'register' ? 'Already have an account? ' : 'New to LayoutLab? '}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setFieldErrors({});
                onSwitchMode(mode === 'register' ? 'login' : 'register');
              }}
              className="text-[var(--text-accent)] font-semibold hover:underline cursor-pointer"
            >
              {mode === 'register' ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
