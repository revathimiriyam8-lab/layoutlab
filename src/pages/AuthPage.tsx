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
