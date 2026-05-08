'use client';

import { useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const email = emailRef.current?.value.trim() ?? '';
    const password = passwordRef.current?.value ?? '';

    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Surface user-friendly messages for common auth errors
        if (signInError.message.toLowerCase().includes('invalid login')) {
          setError('Incorrect email or password. Please try again.');
        } else {
          setError(signInError.message);
        }
        return;
      }

      const redirectTo = searchParams.get('redirectTo') ?? '/dashboard';
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[400px]">
      {/* Logo / wordmark */}
      <div className="mb-8 text-center">
        <span className="font-display text-2xl font-semibold tracking-tight text-[#e8eaed]">
          BPOS
        </span>
        <p className="mt-1 text-sm text-[#8c939e]">Business Plan OS</p>
      </div>

      {/* Card */}
      <div className="rounded-xl border border-white/[0.07] bg-[#13161b] p-8 shadow-2xl">
        <h1 className="mb-1 text-lg font-semibold text-[#e8eaed]">Welcome back</h1>
        <p className="mb-6 text-sm text-[#8c939e]">Sign in to your account</p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-medium uppercase tracking-wider text-[#8c939e]"
            >
              Email
            </label>
            <input
              ref={emailRef}
              id="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@company.com"
              disabled={isLoading}
              className="
                w-full rounded-lg border border-white/[0.07] bg-[#1a1e25]
                px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder-[#555c66]
                transition-colors
                focus:border-[#3d7fff] focus:outline-none focus:ring-2 focus:ring-[#3d7fff]/20
                disabled:cursor-not-allowed disabled:opacity-50
              "
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-medium uppercase tracking-wider text-[#8c939e]"
            >
              Password
            </label>
            <input
              ref={passwordRef}
              id="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              disabled={isLoading}
              className="
                w-full rounded-lg border border-white/[0.07] bg-[#1a1e25]
                px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder-[#555c66]
                transition-colors
                focus:border-[#3d7fff] focus:outline-none focus:ring-2 focus:ring-[#3d7fff]/20
                disabled:cursor-not-allowed disabled:opacity-50
              "
            />
          </div>

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#e8504a]/20 bg-[#e8504a]/10 px-3.5 py-2.5 text-sm text-[#e8504a]"
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="
              mt-2 w-full rounded-lg bg-[#3d7fff] px-4 py-2.5 text-sm font-semibold text-white
              transition-colors
              hover:bg-[#1a5ce8]
              focus:outline-none focus:ring-2 focus:ring-[#3d7fff]/40 focus:ring-offset-2 focus:ring-offset-[#13161b]
              disabled:cursor-not-allowed disabled:opacity-60
            "
          >
            {isLoading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
