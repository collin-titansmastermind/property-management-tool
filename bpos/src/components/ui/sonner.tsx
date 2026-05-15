'use client';

import { useTheme } from 'next-themes';
import { Toaster as SonnerToaster } from 'sonner';

// ── Toaster ────────────────────────────────────────────────────────────────────

/**
 * Theme-aware Sonner toast provider.
 *
 * Reads the resolved theme from next-themes and passes it to Sonner so that
 * toast styles automatically match the active light/dark mode.
 *
 * Place once inside your root layout or DashboardShell:
 *
 * @example
 * import { Toaster } from '@/components/ui/sonner';
 *
 * export default function Layout({ children }) {
 *   return (
 *     <>
 *       {children}
 *       <Toaster />
 *     </>
 *   );
 * }
 *
 * Then trigger toasts anywhere:
 * @example
 * import { toast } from 'sonner';
 * toast.success('Deal saved successfully.');
 */
export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <SonnerToaster
      theme={(resolvedTheme as 'light' | 'dark' | 'system') ?? 'system'}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          fontFamily: 'var(--font-sans, system-ui, sans-serif)',
          fontSize: '0.875rem',
          borderRadius: 'var(--radius-lg, 0.75rem)',
          border: '1px solid var(--border)',
          background: 'var(--card)',
          color: 'var(--card-foreground)',
        },
        classNames: {
          toast: 'group',
          title: 'font-semibold',
          description: 'text-muted-foreground text-xs',
          actionButton: 'bg-primary text-primary-foreground',
          cancelButton: 'bg-muted text-muted-foreground',
          closeButton: 'text-muted-foreground hover:text-foreground',
        },
      }}
    />
  );
}
