import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from './supabase';

export const BUCKETS = {
  PUBLIC_ARTWORK: 'artwork-public',
  PRIVATE_ARTWORK: 'artwork-private',
  SITE_ASSETS: 'site-assets',
} as const;

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];

const PUBLIC_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const PRIVATE_ASSET_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
  'application/octet-stream',
];

const MAX_SIZES: Record<BucketName, number> = {
  'artwork-public': 20 * 1024 * 1024, // 20 MB
  'artwork-private': 100 * 1024 * 1024, // 100 MB
  'site-assets': 10 * 1024 * 1024, // 10 MB
};

export function sanitizeFilename(name: string): string {
  const dot = name.lastIndexOf('.');
  const base = (dot > -1 ? name.slice(0, dot) : name)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const ext = dot > -1 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || 'asset'}-${stamp}-${rand}.${ext}`;
}

export function validateFileForBucket(file: File, bucket: BucketName): void {
  const maxBytes = MAX_SIZES[bucket];
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`File "${file.name}" exceeds the ${mb} MB limit for ${bucket}.`);
  }

  if (bucket === BUCKETS.PRIVATE_ARTWORK) {
    if (file.type && !PRIVATE_ASSET_MIMES.includes(file.type)) {
      throw new Error(
        `Unsupported file type (${file.type}). Allowed: JPEG, PNG, WebP, AVIF, PDF.`
      );
    }
  } else {
    if (!PUBLIC_IMAGE_MIMES.includes(file.type)) {
      throw new Error(
        `Unsupported image format (${file.type || 'unknown'}). Allowed: JPEG, PNG, WebP, AVIF.`
      );
    }
  }
}

/**
 * Resolve public URL ONLY for public buckets (`artwork-public` or `site-assets`).
 * Never call for `artwork-private`.
 */
export function getPublicStorageUrl(
  bucket: typeof BUCKETS.PUBLIC_ARTWORK | typeof BUCKETS.SITE_ASSETS,
  objectPath: string | null | undefined
): string | null {
  if (!objectPath || !isSupabaseConfigured) return null;
  if (objectPath.startsWith('http://') || objectPath.startsWith('https://')) {
    return objectPath;
  }
  const cleanPath = objectPath.replace(/^\/+/, '');
  const { data } = supabase.storage.from(bucket).getPublicUrl(cleanPath);
  return data?.publicUrl || null;
}

export interface UploadResult {
  path: string;
  bucket: BucketName;
}

async function uploadToBucket(
  bucket: BucketName,
  folder: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  assertSupabaseConfigured();
  validateFileForBucket(file, bucket);

  onProgress?.(15);
  const filename = sanitizeFilename(file.name);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  const objectPath = `${cleanFolder}/${filename}`;

  onProgress?.(45);
  const { data, error } = await supabase.storage.from(bucket).upload(objectPath, file, {
    cacheControl: '31536000',
    upsert: false,
    contentType: file.type || 'application/octet-stream',
  });

  if (error) {
    throw new Error(error.message || `Upload to ${bucket} failed.`);
  }

  onProgress?.(100);
  return {
    path: data.path,
    bucket,
  };
}

export function uploadPublicArtworkImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  return uploadToBucket(BUCKETS.PUBLIC_ARTWORK, 'artworks', file, onProgress);
}

export function uploadApprovedComparisonImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  return uploadToBucket(BUCKETS.PUBLIC_ARTWORK, 'comparisons', file, onProgress);
}

export function uploadPrivateReferenceImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  return uploadToBucket(BUCKETS.PRIVATE_ARTWORK, 'references', file, onProgress);
}

export function uploadPrivateWorkingFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  return uploadToBucket(BUCKETS.PRIVATE_ARTWORK, 'working-files', file, onProgress);
}

export function uploadSiteAsset(
  file: File,
  subfolder: 'profile' | 'branding' | 'homepage' | 'categories',
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  return uploadToBucket(BUCKETS.SITE_ASSETS, subfolder, file, onProgress);
}

/**
 * Generate a short-lived signed URL for an authenticated administrator to preview a private asset.
 * Never exposed publicly.
 */
export async function getPrivateSignedUrl(
  objectPath: string,
  expiresInSeconds = 180
): Promise<string> {
  assertSupabaseConfigured();
  const cleanPath = objectPath.replace(/^\/+/, '');
  const { data, error } = await supabase.storage
    .from(BUCKETS.PRIVATE_ARTWORK)
    .createSignedUrl(cleanPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to create signed URL for private asset.');
  }
  return data.signedUrl;
}

export async function downloadPrivateAsset(objectPath: string): Promise<Blob> {
  assertSupabaseConfigured();
  const cleanPath = objectPath.replace(/^\/+/, '');
  const { data, error } = await supabase.storage
    .from(BUCKETS.PRIVATE_ARTWORK)
    .download(cleanPath);

  if (error || !data) {
    throw new Error(error?.message || 'Unable to download private asset.');
  }
  return data;
}

export async function removeStorageObject(
  bucket: BucketName,
  objectPath: string
): Promise<void> {
  assertSupabaseConfigured();
  const cleanPath = objectPath.replace(/^\/+/, '');
  const { error } = await supabase.storage.from(bucket).remove([cleanPath]);
  if (error) throw new Error(error.message);
}

export async function listBucketFolder(
  bucket: BucketName,
  folder: string
): Promise<{ name: string; id: string | null; created_at: string | null; metadata: Record<string, unknown> | null }[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.storage.from(bucket).list(folder, {
    limit: 100,
    sortBy: { column: 'created_at', order: 'desc' },
  });
  if (error) throw new Error(error.message);
  return (data || []).filter((item) => item.name !== '.emptyFolderPlaceholder');
}
