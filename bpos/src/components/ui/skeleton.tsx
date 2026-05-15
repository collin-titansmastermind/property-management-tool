import { cn } from '@/lib/utils';

// ── Skeleton ───────────────────────────────────────────────────────────────────

/**
 * Shimmer skeleton placeholder for loading states.
 *
 * Uses the `skeleton-shimmer` animation keyframe defined in globals.css,
 * which adapts to both light and dark themes via CSS custom properties.
 *
 * @example
 * // Card loading state
 * <div className="space-y-3">
 *   <Skeleton className="h-4 w-3/4" />
 *   <Skeleton className="h-4 w-1/2" />
 *   <Skeleton className="h-32 w-full" />
 * </div>
 */
export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        'rounded-md skeleton-shimmer',
        className,
      )}
      {...props}
    />
  );
}

// ── Skeleton variants ──────────────────────────────────────────────────────────

/** A full-width text line skeleton. */
export function SkeletonText({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <Skeleton
      className={cn('h-4 w-full', className)}
      {...props}
    />
  );
}

/** A circular avatar skeleton. */
export function SkeletonAvatar({
  size = 10,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { size?: number }) {
  // Use inline styles to avoid Tailwind purging dynamic class names like h-${size}
  return (
    <Skeleton
      className={cn('rounded-full', className)}
      style={{ height: size * 4, width: size * 4 }}
      {...props}
    />
  );
}

/** A card-shaped rectangle skeleton. */
export function SkeletonCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <Skeleton
      className={cn('h-32 w-full rounded-xl', className)}
      {...props}
    />
  );
}
