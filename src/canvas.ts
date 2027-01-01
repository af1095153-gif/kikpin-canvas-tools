import { calculateFitDimensions, type FitMode } from './dimensions.js';

/**
 * Supported client-side output MIME types for `resizeCanvasImage`.
 */
export type ImageOutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';

/**
 * Canvas image sources supported by `resizeCanvasImage`.
 */
export type CanvasImageSourceInput =
  | HTMLImageElement
  | HTMLCanvasElement
  | ImageBitmap
  | OffscreenCanvas;

/**
 * Options for `resizeCanvasImage`.
 */
export interface ResizeCanvasOptions {
  /** Target output width in pixels. */
  width: number;
  /** Target output height in pixels. */
  height: number;
  /** Fit mode: `'contain'` fits within target bounds; `'cover'` fills and crops. Defaults to `'contain'`. */
  mode?: FitMode;
  /** Output MIME type. Defaults to `'image/png'`. */
  format?: ImageOutputFormat;
  /** Output quality between `0` and `1` (used for JPEG and WebP). Defaults to `0.92`. */
  quality?: number;
  /** Background fill color behind the drawn image. Defaults to `'#ffffff'` for JPEG and transparent otherwise. */
  backgroundColor?: string;
}

/**
 * Structural pixel buffer input accepted by `extractDominantColors`.
 * Works with browser `ImageData` objects as well as raw `Uint8ClampedArray` RGBA buffers in Node.js.
 */
export interface ImageDataLike {
  readonly data: Uint8ClampedArray;
  readonly width?: number;
  readonly height?: number;
}

const VALID_FORMATS: readonly ImageOutputFormat[] = ['image/jpeg', 'image/png', 'image/webp'];
const MIN_ALPHA_THRESHOLD = 128;
const MAX_SAMPLE_PIXELS = 100_000;
const DISTINCT_COLOR_DISTANCE_SQ = 24 * 24;

interface ColorBucket {
  sumR: number;
  sumG: number;
  sumB: number;
  count: number;
}

interface AveragedColor {
  r: number;
  g: number;
  b: number;
  count: number;
  hex: string;
}

function getSourceDimensions(source: CanvasImageSourceInput): { width: number; height: number } {
  if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) {
    return {
      width: source.naturalWidth || source.width,
      height: source.naturalHeight || source.height,
    };
  }
  const withDims = source as { width?: number; height?: number };
  return {
    width: withDims.width ?? 0,
    height: withDims.height ?? 0,
  };
}

function channelToHex(channel: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(channel)));
  return clamped.toString(16).padStart(2, '0').toUpperCase();
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`;
}

function colorDistanceSq(a: AveragedColor, b: AveragedColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

/**
 * Resizes and encodes an image entirely client-side using the HTML5 Canvas API
 * (or `OffscreenCanvas` in Web Workers), returning a `Promise<Blob>`.
 *
 * Throws an explicit error when called in an environment without Canvas support.
 */
export async function resizeCanvasImage(
  source: CanvasImageSourceInput,
  options: ResizeCanvasOptions,
): Promise<Blob> {
  const { width, height, mode = 'contain', format = 'image/png', quality = 0.92 } = options;

  if (!VALID_FORMATS.includes(format)) {
    throw new RangeError(
      `format must be one of ${VALID_FORMATS.join(', ')}. Received: ${String(format)}`,
    );
  }
  if (typeof quality !== 'number' || !Number.isFinite(quality) || quality < 0 || quality > 1) {
    throw new RangeError(`quality must be a finite number between 0 and 1. Received: ${String(quality)}`);
  }

  const { width: srcWidth, height: srcHeight } = getSourceDimensions(source);
  const fit = calculateFitDimensions(srcWidth, srcHeight, width, height, mode);

  const backgroundColor =
    options.backgroundColor !== undefined
      ? options.backgroundColor
      : format === 'image/jpeg'
        ? '#ffffff'
        : undefined;

  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to acquire 2D canvas rendering context.');
    }

    if (backgroundColor !== undefined) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source as CanvasImageSource, fit.offsetX, fit.offsetY, fit.width, fit.height);

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error(`Canvas failed to encode image as "${format}".`));
            return;
          }
          resolve(blob);
        },
        format,
        quality,
      );
    });
  }

  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to acquire 2D OffscreenCanvas rendering context.');
    }

    if (backgroundColor !== undefined) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source as CanvasImageSource, fit.offsetX, fit.offsetY, fit.width, fit.height);

    return canvas.convertToBlob({ type: format, quality });
  }

  throw new Error(
    'resizeCanvasImage requires a browser environment with HTMLCanvasElement or OffscreenCanvas support.',
  );
}

/**
 * Extracts the top dominant colors from pixel data using 4-bit RGB bucket quantization
 * with weighted centroid averaging, returning uppercase `#RRGGBB` hex strings.
 *
 * Works identically in browsers (with `ImageData`) and Node.js (with synthetic
 * `Uint8ClampedArray` RGBA buffers or `{ data: Uint8ClampedArray }` objects).
 */
export function extractDominantColors(
  imageData: ImageDataLike | Uint8ClampedArray,
  count = 5,
): string[] {
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) {
    throw new RangeError(`count must be a positive integer. Received: ${String(count)}`);
  }

  const pixels = imageData instanceof Uint8ClampedArray ? imageData : imageData?.data;
  if (!(pixels instanceof Uint8ClampedArray)) {
    throw new TypeError('imageData must be an ImageData-like object or a Uint8ClampedArray.');
  }
  if (pixels.length % 4 !== 0) {
    throw new RangeError(
      `Pixel buffer length must be a multiple of 4 (RGBA). Received: ${pixels.length}`,
    );
  }

  const totalPixels = pixels.length / 4;
  if (totalPixels === 0) {
    return [];
  }

  const stride = Math.max(1, Math.floor(totalPixels / MAX_SAMPLE_PIXELS));
  const step = stride * 4;
  const buckets = new Map<number, ColorBucket>();

  for (let i = 0; i < pixels.length; i += step) {
    const a = pixels[i + 3];
    if (a < MIN_ALPHA_THRESHOLD) {
      continue;
    }

    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];

    // 4-bit per channel quantization (4096 max buckets) merges subtle shading variations.
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const existing = buckets.get(key);
    if (existing) {
      existing.sumR += r;
      existing.sumG += g;
      existing.sumB += b;
      existing.count += 1;
    } else {
      buckets.set(key, { sumR: r, sumG: g, sumB: b, count: 1 });
    }
  }

  if (buckets.size === 0) {
    return [];
  }

  const ranked: AveragedColor[] = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .map((bucket) => {
      const r = Math.round(bucket.sumR / bucket.count);
      const g = Math.round(bucket.sumG / bucket.count);
      const b = Math.round(bucket.sumB / bucket.count);
      return { r, g, b, count: bucket.count, hex: rgbToHex(r, g, b) };
    });

  // First pass selects visually distinct dominant colors.
  const selected: AveragedColor[] = [];
  const selectedHexes = new Set<string>();
  const deferred: AveragedColor[] = [];

  for (const candidate of ranked) {
    if (selected.length >= count) {
      break;
    }
    if (selectedHexes.has(candidate.hex)) {
      continue;
    }
    const isDistinct = selected.every(
      (chosen) => colorDistanceSq(chosen, candidate) >= DISTINCT_COLOR_DISTANCE_SQ,
    );
    if (isDistinct) {
      selected.push(candidate);
      selectedHexes.add(candidate.hex);
    } else {
      deferred.push(candidate);
    }
  }

  // Fallback pass fills remaining slots if the image contains fewer well-separated hues.
  for (const candidate of deferred) {
    if (selected.length >= count) {
      break;
    }
    if (!selectedHexes.has(candidate.hex)) {
      selected.push(candidate);
      selectedHexes.add(candidate.hex);
    }
  }

  return selected.map((entry) => entry.hex);
}
