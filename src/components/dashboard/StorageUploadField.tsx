import React, { useEffect, useId, useState } from 'react';
import { Lock, Globe, Upload, Trash2, RefreshCw, Eye, FileText, Zap } from 'lucide-react';
import {
  BUCKETS,
  getPrivateSignedUrl,
  getPublicStorageUrl,
  UploadResult,
} from '../../lib/storage';
import { formatBytes, optimizeImageForUpload } from '../../lib/imageOptimizer';
import { ExhibitionLoader } from '../ui/ExhibitionLoader';

interface StorageUploadFieldProps {
  label: string;
  helperText?: string;
  bucket: typeof BUCKETS[keyof typeof BUCKETS];
  currentPath: string | null;
  onUpload: (file: File, onProgress: (pct: number) => void) => Promise<UploadResult>;
  onChangePath: (path: string | null) => void;
  accept?: string;
  disabled?: boolean;
  optimizeImage?: boolean;
  maxDimension?: number;
  quality?: number;
}

export const StorageUploadField: React.FC<StorageUploadFieldProps> = ({
  label,
  helperText,
  bucket,
  currentPath,
  onUpload,
  onChangePath,
  accept = 'image/jpeg,image/png,image/webp,image/avif',
  disabled = false,
  optimizeImage,
  maxDimension = 2000,
  quality = 0.9,
}) => {
  const inputId = useId();
  const isPrivate = bucket === BUCKETS.PRIVATE_ARTWORK;
  const canOptimize = !isPrivate;
  const [optimizeEnabled, setOptimizeEnabled] = useState<boolean>(
    optimizeImage ?? canOptimize
  );

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    let active = true;
    setError(null);

    if (!currentPath) {
      setPreviewUrl(null);
      return;
    }

    if (isPrivate) {
      setLoadingPreview(true);
      getPrivateSignedUrl(currentPath, 180)
        .then((signed) => {
          if (active) setPreviewUrl(signed);
        })
        .catch(() => {
          if (active) setPreviewUrl(null);
        })
        .finally(() => {
          if (active) setLoadingPreview(false);
        });
    } else {
      const pubBucket =
        bucket === BUCKETS.SITE_ASSETS ? BUCKETS.SITE_ASSETS : BUCKETS.PUBLIC_ARTWORK;
      setPreviewUrl(getPublicStorageUrl(pubBucket, currentPath));
    }

    return () => {
      active = false;
    };
  }, [bucket, currentPath, isPrivate]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile) return;

    setUploading(true);
    setProgress(8);
    setError(null);
    setSuccess(null);

    try {
      let fileToUpload = rawFile;
      let savingsNote = '';

      if (canOptimize && optimizeEnabled) {
        const opt = await optimizeImageForUpload(rawFile, {
          maxDimension,
          quality,
        });
        fileToUpload = opt.file;
        if (opt.optimized) {
          const pctSaved = Math.max(
            1,
            Math.round((1 - opt.finalBytes / Math.max(1, opt.originalBytes)) * 100)
          );
          savingsNote = ` · Fast WebP: ${formatBytes(opt.originalBytes)} → ${formatBytes(
            opt.finalBytes
          )} (${pctSaved}% lighter)`;
        }
      }

      setProgress(22);
      const res = await onUpload(fileToUpload, (pct) => setProgress(pct));
      onChangePath(res.path);
      setSuccess(`Uploaded ${fileToUpload.name}${savingsNote}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const isPdf = currentPath?.toLowerCase().endsWith('.pdf');

  return (
    <div className="border border-[#245BFF]/14 bg-[#F4F8FF]/70 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <label htmlFor={inputId} className="text-sm font-semibold text-[#101D40] block">
            {label}
          </label>
          {helperText && <p className="text-xs text-[#52607D] mt-0.5">{helperText}</p>}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#52607D]">
          {isPrivate ? (
            <>
              <Lock className="w-3 h-3 text-[#7554E8]" aria-hidden="true" />
              <span className="text-[#7554E8]">Private Bucket ({bucket})</span>
            </>
          ) : (
            <>
              <Globe className="w-3 h-3 text-[#245BFF]" aria-hidden="true" />
              <span className="text-[#245BFF]">Public Bucket ({bucket})</span>
            </>
          )}
        </span>
      </div>

      {canOptimize && (
        <label className="flex items-center gap-2 text-[11px] text-[#101D40] bg-white/80 border border-[#245BFF]/12 rounded-lg px-2.5 py-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={optimizeEnabled}
            onChange={(e) => setOptimizeEnabled(e.target.checked)}
            className="accent-[#245BFF] w-3.5 h-3.5"
          />
          <Zap className="w-3.5 h-3.5 text-[#245BFF] shrink-0" aria-hidden="true" />
          <span>
            Fast WebP optimization ({Math.round(quality * 100)}% crisp detail · max {maxDimension}px)
          </span>
        </label>
      )}

      {uploading && (
        <div className="space-y-2 py-2">
          <ExhibitionLoader mode="compact" size="sm" label={`Uploading (${progress}%)`} />
          <div className="w-full h-1.5 bg-[#DCE8FF] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#245BFF] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {!uploading && currentPath && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white border border-[#245BFF]/14 rounded-xl p-3">
          <div className="w-24 h-24 rounded-lg bg-[#F4F8FF] border border-[#245BFF]/12 shrink-0 flex items-center justify-center overflow-hidden">
            {loadingPreview ? (
              <span className="text-[11px] text-[#52607D]">Loading...</span>
            ) : isPdf ? (
              <FileText className="w-6 h-6 text-[#245BFF]" aria-hidden="true" />
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Eye className="w-5 h-5 text-[#52607D]" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-xs font-mono text-[#171C2B] truncate">{currentPath}</p>
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#245BFF]/18 bg-[#F4F8FF] hover:bg-[#DCE8FF] text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Replace</span>
              </label>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChangePath(null);
                  setSuccess(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {!uploading && !currentPath && (
        <label
          htmlFor={inputId}
          className="flex flex-col items-center justify-center border border-dashed border-[#245BFF]/30 bg-white/85 hover:border-[#245BFF] hover:bg-[#F4F8FF] rounded-xl py-6 px-4 text-center cursor-pointer transition-colors"
        >
          <Upload className="w-5 h-5 text-[#245BFF] mb-2" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#101D40]">Select file to upload</span>
          <span className="text-[11px] text-[#52607D] mt-0.5">
            {isPrivate
              ? 'JPEG, PNG, WebP, AVIF or PDF up to 100 MB'
              : bucket === BUCKETS.SITE_ASSETS
                ? 'JPEG, PNG, WebP or AVIF up to 10 MB'
                : 'JPEG, PNG, WebP or AVIF up to 20 MB'}
          </span>
        </label>
      )}

      <input
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        onChange={handleFileChange}
        className="sr-only"
      />

      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
      {success && !error && (
        <p role="status" className="text-xs text-[#245BFF] font-medium">
          {success}
        </p>
      )}
    </div>
  );
};
