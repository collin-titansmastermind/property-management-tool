'use client';

import * as React from "react";
import { Upload, X, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UploadZoneProps {
  onUpload: (files: File[]) => void;
  accept?: string;
  maxSize?: number;
  multiple?: boolean;
  label?: string;
  className?: string;
}

interface FileWithError {
  file: File;
  error?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadZone({
  onUpload,
  accept,
  maxSize,
  multiple = false,
  label = "Drop files here or click to browse",
  className,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = React.useState(false);
  const [staged, setStaged] = React.useState<FileWithError[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);

  function validateAndStage(fileList: FileList | null) {
    if (!fileList) return;
    const files = Array.from(fileList);
    const validated: FileWithError[] = files.map((file) => {
      if (maxSize && file.size > maxSize) {
        return {
          file,
          error: `Exceeds ${formatBytes(maxSize)} limit`,
        };
      }
      return { file };
    });

    setStaged((prev) => (multiple ? [...prev, ...validated] : validated));

    const valid = validated.filter((v) => !v.error).map((v) => v.file);
    if (valid.length > 0) onUpload(valid);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    validateAndStage(e.dataTransfer.files);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    validateAndStage(e.target.files);
    // Reset input so the same file can be re-uploaded
    e.target.value = "";
  }

  function removeFile(index: number) {
    setStaged((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        aria-label="Upload zone"
        className={cn(
          "relative flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 text-center",
          "cursor-pointer transition-colors select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
          isDragging
            ? "border-[var(--primary)] bg-[#3d7fff]/5"
            : "border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--muted)]/50"
        )}
      >
        <div
          className={cn(
            "rounded-full p-3 transition-colors",
            isDragging
              ? "bg-[#3d7fff]/15 text-[var(--primary)]"
              : "bg-[var(--secondary)] text-[var(--muted-foreground)]"
          )}
        >
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-[var(--foreground)]">{label}</p>
          {(accept || maxSize) && (
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
              {[
                accept && `Accepted: ${accept}`,
                maxSize && `Max size: ${formatBytes(maxSize)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          className="sr-only"
          tabIndex={-1}
        />
      </div>

      {staged.length > 0 && (
        <ul className="space-y-1">
          {staged.map(({ file, error }, i) => (
            <li
              key={i}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm",
                error
                  ? "bg-[#e8504a]/10 text-[#e8504a]"
                  : "bg-[var(--muted)] text-[var(--foreground)]"
              )}
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-xs text-[var(--muted-foreground)]">
                {error ?? formatBytes(file.size)}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(i);
                }}
                className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
