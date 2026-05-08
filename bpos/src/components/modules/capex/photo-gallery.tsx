'use client';

import * as React from 'react';
import { X, ZoomIn, Calendar, ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UploadZone } from '@/components/shared/upload-zone';

// ── Types ───────────────────────────────────────────────────────────────────

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
  uploadedAt: string;
}

interface PhotoGalleryProps {
  photos: GalleryPhoto[];
  onAddPhotos?: (files: File[]) => void;
  className?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

// Deterministic placeholder colors for demo photos (no real images)
const PLACEHOLDER_COLORS = [
  '#1a2235', '#1e2a3a', '#162030', '#1c2840', '#18243c',
];

function PlaceholderPhoto({ id, caption }: { id: string; caption: string }) {
  const colorIndex = id.charCodeAt(id.length - 1) % PLACEHOLDER_COLORS.length;
  const color = PLACEHOLDER_COLORS[colorIndex];
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-2 rounded-lg"
      style={{ backgroundColor: color }}
    >
      <ImageOff className="h-6 w-6 text-[var(--muted-foreground)] opacity-40" />
      <span className="text-[10px] text-[var(--muted-foreground)] opacity-50 px-2 text-center truncate max-w-full">
        {caption}
      </span>
    </div>
  );
}

// ── Component ────────────────────────────────────────────────────────────────

export function PhotoGallery({ photos, onAddPhotos, className }: PhotoGalleryProps) {
  const [lightboxId, setLightboxId] = React.useState<string | null>(null);
  const lightboxPhoto = photos.find((p) => p.id === lightboxId);

  function handleUpload(files: File[]) {
    if (onAddPhotos) onAddPhotos(files);
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Upload zone */}
      {onAddPhotos && (
        <UploadZone
          onUpload={handleUpload}
          accept=".jpg,.jpeg,.png,.webp,.heic"
          maxSize={25 * 1024 * 1024}
          multiple
          label="Drop photos here or click to browse"
        />
      )}

      {/* Gallery grid */}
      {photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="rounded-full bg-[var(--muted)] p-4 mb-3">
            <ImageOff className="h-6 w-6 text-[var(--muted-foreground)]" />
          </div>
          <p className="text-sm font-medium text-[var(--foreground)]">No photos yet</p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">Upload photos to document project progress</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative cursor-pointer rounded-lg overflow-hidden border border-[var(--border)] aspect-square"
              onClick={() => setLightboxId(photo.id)}
            >
              <PlaceholderPhoto id={photo.id} caption={photo.caption} />

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 rounded-lg">
                <ZoomIn className="h-5 w-5 text-white" />
                <span className="text-[10px] text-white font-medium px-2 text-center truncate max-w-full">
                  {photo.caption}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxId && lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxId(null)}
        >
          <div
            className="relative bg-[var(--card)] rounded-xl border border-[var(--border)] max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox photo area */}
            <div className="aspect-video bg-[#111827] flex items-center justify-center">
              <PlaceholderPhoto id={lightboxPhoto.id} caption={lightboxPhoto.caption} />
            </div>

            {/* Caption & meta */}
            <div className="p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {lightboxPhoto.caption}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Calendar className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {formatDate(lightboxPhoto.uploadedAt)}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setLightboxId(null)}
                className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                aria-label="Close lightbox"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Seed photo generator ─────────────────────────────────────────────────────

export function generateDemoPhotos(propertyId: number): GalleryPhoto[] {
  const captions = [
    'Unit 101 — Before', 'Unit 101 — After', 'Parking lot reseal',
    'Roof section B — damage', 'Exterior paint — west side', 'Lobby renovation',
    'Pool area — landscaping', 'Fitness room update',
  ];
  return captions.map((caption, i) => ({
    id: `photo_${propertyId}_${i}`,
    url: '',
    caption,
    uploadedAt: new Date(Date.now() - i * 3 * 86400000).toISOString(),
  }));
}
