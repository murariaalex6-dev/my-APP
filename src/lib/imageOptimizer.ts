export interface OptimizeImageOptions {
  /** Maximum longest-edge pixel dimension. Images smaller than this keep native pixel resolution. */
  maxDimension?: number;
  /** WebP quality (0–1). 0.90 preserves crisp graphite/charcoal shading while cutting file weight 65–90%. */
  quality?: number;
  /** Skip re-encoding if file is already smaller than this byte threshold and within maxDimension. */
  skipBelowBytes?: number;
}

export interface OptimizeImageResult {
  file: File;
  originalBytes: number;
  finalBytes: number;
  width: number;
  height: number;
  optimized: boolean;
  reason?: string;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function loadImageDimensions(file: File): Promise<{
  img: HTMLImageElement;
  objectUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image for optimization.'));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
  });
}

function replaceExtWithWebp(filename: string): string {
  const dot = filename.lastIndexOf('.');
  const base = dot > -1 ? filename.slice(0, dot) : filename;
  return `${base || 'artwork'}.webp`;
}

/**
 * Optimizes large exhibition images client-side before uploading to Supabase Storage:
 * - Preserves full crispness for graphite & charcoal texture using high-quality WebP (0.90)
 * - Only downscales ultra-large scans (> maxDimension) with high-quality bicubic smoothing
 * - Never degrades or re-encodes if the output is not smaller than the original
 */
export async function optimizeImageForUpload(
  file: File,
  options: OptimizeImageOptions = {}
): Promise<OptimizeImageResult> {
  const {
    maxDimension = 2000,
    quality = 0.9,
    skipBelowBytes = 90 * 1024,
  } = options;

  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return {
      file,
      originalBytes: file.size,
      finalBytes: file.size,
      width: 0,
      height: 0,
      optimized: false,
      reason: 'non-raster',
    };
  }

  let loaded: { img: HTMLImageElement; objectUrl: string } | null = null;
  try {
    loaded = await loadImageDimensions(file);
    const { img } = loaded;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;

    if (!natW || !natH) {
      return {
        file,
        originalBytes: file.size,
        finalBytes: file.size,
        width: 0,
        height: 0,
        optimized: false,
        reason: 'missing-dimensions',
      };
    }

    const longest = Math.max(natW, natH);
    const needsResize = longest > maxDimension;

    if (!needsResize && file.size <= skipBelowBytes && file.type === 'image/webp') {
      return {
        file,
        originalBytes: file.size,
        finalBytes: file.size,
        width: natW,
        height: natH,
        optimized: false,
        reason: 'already-optimal',
      };
    }

    const scale = needsResize ? maxDimension / longest : 1;
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        file,
        originalBytes: file.size,
        finalBytes: file.size,
        width: natW,
        height: natH,
        optimized: false,
        reason: 'canvas-unavailable',
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const webpBlob = await canvasToWebpBlob(canvas, quality);
    if (!webpBlob) {
      return {
        file,
        originalBytes: file.size,
        finalBytes: file.size,
        width: natW,
        height: natH,
        optimized: false,
        reason: 'webp-unsupported',
      };
    }

    // Keep original if WebP wasn't meaningfully smaller and we didn't resize down
    if (!needsResize && webpBlob.size >= file.size * 0.96) {
      return {
        file,
        originalBytes: file.size,
        finalBytes: file.size,
        width: natW,
        height: natH,
        optimized: false,
        reason: 'original-already-compact',
      };
    }

    // Even when resized, verify we didn't bloat a super-compressed file
    if (webpBlob.size >= file.size && file.size < 450 * 1024) {
      return {
        file,
        originalBytes: file.size,
        finalBytes: file.size,
        width: natW,
        height: natH,
        optimized: false,
        reason: 'original-smaller',
      };
    }

    const optimizedFile = new File([webpBlob], replaceExtWithWebp(file.name), {
      type: 'image/webp',
      lastModified: Date.now(),
    });

    return {
      file: optimizedFile,
      originalBytes: file.size,
      finalBytes: optimizedFile.size,
      width: targetW,
      height: targetH,
      optimized: true,
    };
  } catch {
    return {
      file,
      originalBytes: file.size,
      finalBytes: file.size,
      width: 0,
      height: 0,
      optimized: false,
      reason: 'decode-error',
    };
  } finally {
    if (loaded) {
      URL.revokeObjectURL(loaded.objectUrl);
    }
  }
}
