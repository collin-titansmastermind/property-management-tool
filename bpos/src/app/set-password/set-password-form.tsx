'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const MIN_PASSWORD_LENGTH = 8;

export default function SetPasswordForm() {
  const router = useRouter();

  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const newPassword = newPasswordRef.current?.value ?? '';
    const confirmPassword = confirmPasswordRef.current?.value ?? '';

    // ── Validation ──────────────────────────────────────────────────────────
    if (!newPassword || !confirmPassword) {
      setError('Both fields are required.');
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess(true);

      // Brief pause so the success message is visible before redirecting
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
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
        <h1 className="mb-1 text-lg font-semibold text-[#e8eaed]">Set your password</h1>
        <p className="mb-6 text-sm text-[#8c939e]">
          Choose a password for your account. You will use this to sign in going forward.
        </p>

        {success ? (
          <div
            role="status"
            className="rounded-lg border border-[#22c97a]/20 bg-[#22c97a]/10 px-3.5 py-3 text-sm text-[#22c97a]"
          >
            Password updated. Redirecting you to the dashboard…
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* New password */}
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="block text-xs font-medium uppercase tracking-wider text-[#8c939e]"
              >
                New Password
              </label>
              <input
                ref={newPasswordRef}
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                placeholder="Min. 8 characters"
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

            {/* Confirm password */}
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="block text-xs font-medium uppercase tracking-wider text-[#8c939e]"
              >
                Confirm Password
              </label>
              <input
                ref={confirmPasswordRef}
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                placeholder="Re-enter your password"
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

            {/* Password requirements hint */}
            <p className="text-xs text-[#555c66]">
              At least {MIN_PASSWORD_LENGTH} characters required.
            </p>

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
              {isLoading ? 'Saving…' : 'Set Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
