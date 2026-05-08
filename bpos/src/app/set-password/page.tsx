import type { Metadata } from 'next';
import SetPasswordForm from './set-password-form';

export const metadata: Metadata = {
  title: 'Set Password',
};

export default function SetPasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0d0f12] px-4">
      <SetPasswordForm />
    </main>
  );
}
