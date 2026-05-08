import type { Metadata } from 'next';
import { Suspense } from 'react';
import LoginForm from './login-form';

export const metadata: Metadata = {
  title: 'Sign In',
};

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0d0f12] px-4">
      <Suspense fallback={<div className="h-[400px] w-[400px]" />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
