export {
  PINTEREST_PRESETS,
  SOCIAL_PRESETS,
  type DimensionPreset,
  type PinterestPresetName,
  type SocialPresetName,
} from './presets.js';

export {
  calculateFitDimensions,
  getAspectRatio,
  getPinterestSafeZone,
  type AspectRatioResult,
  type FitDimensions,
  type FitMode,
  type SafeZone,
} from './dimensions.js';

export {
  PINTEREST_DESCRIPTION_LIMIT,
  PINTEREST_TITLE_LIMIT,
  countTextMetrics,
  type TextMetrics,
} from './text.js';

export {
  extractDominantColors,
  resizeCanvasImage,
  type CanvasImageSourceInput,
  type ImageDataLike,
  type ImageOutputFormat,
  type ResizeCanvasOptions,
} from './canvas.js';
