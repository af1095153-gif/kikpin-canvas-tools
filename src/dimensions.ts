import { PINTEREST_PRESETS, type PinterestPresetName } from './presets.js';

/**
 * Fit mode used when scaling source media into target canvas bounds.
 */
export type FitMode = 'contain' | 'cover';

/**
 * Result of `calculateFitDimensions`.
 */
export interface FitDimensions {
  /** Scaled draw width in pixels. */
  readonly width: number;
  /** Scaled draw height in pixels. */
  readonly height: number;
  /** Horizontal draw offset relative to the target canvas top-left corner. */
  readonly offsetX: number;
  /** Vertical draw offset relative to the target canvas top-left corner. */
  readonly offsetY: number;
  /** Uniform scale factor applied to the source dimensions. */
  readonly scale: number;
  /** Fit mode used for the calculation. */
  readonly mode: FitMode;
}

/**
 * Result of `getAspectRatio`.
 */
export interface AspectRatioResult {
  /** Simplified integer width component of the ratio. */
  readonly width: number;
  /** Simplified integer height component of the ratio. */
  readonly height: number;
  /** Simplified `W:H` aspect ratio string (e.g. `"2:3"`). */
  readonly ratio: string;
  /** Exact floating-point width / height ratio. */
  readonly decimal: number;
}

/**
 * Pixel inset safe zone for a Pinterest preset canvas.
 */
export interface SafeZone {
  /** Preset identifier. */
  readonly preset: PinterestPresetName;
  /** Total canvas width in pixels. */
  readonly width: number;
  /** Total canvas height in pixels. */
  readonly height: number;
  /** Top inset in pixels to avoid UI chrome or crop edges. */
  readonly top: number;
  /** Right inset in pixels to avoid UI chrome or crop edges. */
  readonly right: number;
  /** Bottom inset in pixels to avoid UI chrome or crop edges. */
  readonly bottom: number;
  /** Left inset in pixels to avoid UI chrome or crop edges. */
  readonly left: number;
  /** Safe rectangular area derived from the canvas minus insets. */
  readonly safeArea: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  /** Guidance explaining the safe-zone margins. */
  readonly notes: string;
}

const SAFE_ZONE_INSETS: Readonly<
  Record<
    PinterestPresetName,
    {
      readonly top: number;
      readonly right: number;
      readonly bottom: number;
      readonly left: number;
      readonly notes: string;
    }
  >
> = {
  standardPin: {
    top: 60,
    right: 60,
    bottom: 100,
    left: 60,
    notes: 'Balanced feed margins with extra bottom room for save/lens overlays on hover and mobile.',
  },
  squarePin: {
    top: 60,
    right: 60,
    bottom: 80,
    left: 60,
    notes: 'Even side margins with extra bottom breathing room for feed controls.',
  },
  ideaPin: {
    top: 270,
    right: 150,
    bottom: 420,
    left: 64,
    notes:
      'Clears full-screen Idea/Story Pin mobile overlays: top header/progress bar, right action rail, and bottom caption/CTA bar.',
  },
  longPin: {
    top: 80,
    right: 60,
    bottom: 120,
    left: 60,
    notes: 'Generous vertical padding to avoid clipping tall infographics in feed previews.',
  },
  boardCover: {
    top: 48,
    right: 48,
    bottom: 48,
    left: 48,
    notes: 'Keeps focal artwork clear of rounded thumbnail corners and tight board grid crops.',
  },
  profile: {
    top: 24,
    right: 24,
    bottom: 24,
    left: 24,
    notes: 'Approximates the largest square inscribed inside the circular profile crop.',
  },
};

function assertPositiveFinite(value: number, name: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite positive number. Received: ${String(value)}`);
  }
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x;
}

function decimalPlaces(value: number): number {
  const str = String(value);
  if (str.includes('e-')) {
    const [coeff, exp] = str.split('e-');
    const fracLen = (coeff.split('.')[1] ?? '').length;
    return fracLen + Number(exp);
  }
  const dotIndex = str.indexOf('.');
  return dotIndex === -1 ? 0 : str.length - dotIndex - 1;
}

/**
 * Calculates scaled dimensions and centered draw offsets to fit a source rectangle
 * into target bounds using either `'contain'` (letterbox) or `'cover'` (fill & crop).
 */
export function calculateFitDimensions(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number,
  mode: FitMode = 'contain',
): FitDimensions {
  assertPositiveFinite(srcWidth, 'srcWidth');
  assertPositiveFinite(srcHeight, 'srcHeight');
  assertPositiveFinite(targetWidth, 'targetWidth');
  assertPositiveFinite(targetHeight, 'targetHeight');

  if (mode !== 'contain' && mode !== 'cover') {
    throw new RangeError(`mode must be "contain" or "cover". Received: ${String(mode)}`);
  }

  const scaleX = targetWidth / srcWidth;
  const scaleY = targetHeight / srcHeight;
  const scale = mode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);

  let width = Math.max(1, Math.round(srcWidth * scale));
  let height = Math.max(1, Math.round(srcHeight * scale));

  // Prevent 1px rounding gaps on cover or 1px overflow on contain.
  if (mode === 'cover') {
    if (width < targetWidth) width = Math.ceil(targetWidth);
    if (height < targetHeight) height = Math.ceil(targetHeight);
  } else {
    if (width > targetWidth) width = Math.floor(targetWidth);
    if (height > targetHeight) height = Math.floor(targetHeight);
  }

  const offsetX = Math.round((targetWidth - width) / 2);
  const offsetY = Math.round((targetHeight - height) / 2);

  return { width, height, offsetX, offsetY, scale, mode };
}

/**
 * Computes the simplified `W:H` aspect ratio string and exact decimal ratio.
 */
export function getAspectRatio(width: number, height: number): AspectRatioResult {
  assertPositiveFinite(width, 'width');
  assertPositiveFinite(height, 'height');

  let scaledWidth: number;
  let scaledHeight: number;

  if (Number.isInteger(width) && Number.isInteger(height)) {
    scaledWidth = width;
    scaledHeight = height;
  } else {
    const precision = Math.min(6, Math.max(decimalPlaces(width), decimalPlaces(height)));
    const factor = 10 ** precision;
    scaledWidth = Math.max(1, Math.round(width * factor));
    scaledHeight = Math.max(1, Math.round(height * factor));
  }

  const divisor = gcd(scaledWidth, scaledHeight);
  const simplifiedWidth = scaledWidth / divisor;
  const simplifiedHeight = scaledHeight / divisor;

  return {
    width: simplifiedWidth,
    height: simplifiedHeight,
    ratio: `${simplifiedWidth}:${simplifiedHeight}`,
    decimal: width / height,
  };
}

/**
 * Returns recommended safe-zone pixel insets and derived inner safe rectangle
 * for a given Pinterest preset name.
 */
export function getPinterestSafeZone(presetName: PinterestPresetName): SafeZone {
  if (!Object.prototype.hasOwnProperty.call(PINTEREST_PRESETS, presetName)) {
    const valid = Object.keys(PINTEREST_PRESETS).join(', ');
    throw new RangeError(`Unknown Pinterest preset "${String(presetName)}". Valid presets: ${valid}`);
  }

  const preset = PINTEREST_PRESETS[presetName];
  const insets = SAFE_ZONE_INSETS[presetName];

  return {
    preset: presetName,
    width: preset.width,
    height: preset.height,
    top: insets.top,
    right: insets.right,
    bottom: insets.bottom,
    left: insets.left,
    safeArea: {
      x: insets.left,
      y: insets.top,
      width: preset.width - insets.left - insets.right,
      height: preset.height - insets.top - insets.bottom,
    },
    notes: insets.notes,
  };
}
