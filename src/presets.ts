/**
 * Dimension preset definition for social media and Pinterest canvases.
 */
export interface DimensionPreset {
  /** Stable preset identifier matching its key in the preset map. */
  readonly id: string;
  /** Human-readable preset display name. */
  readonly name: string;
  /** Target width in pixels. */
  readonly width: number;
  /** Target height in pixels. */
  readonly height: number;
  /** Simplified W:H aspect ratio string. */
  readonly aspectRatio: string;
  /** Short description of the format's recommended use. */
  readonly description: string;
}

/**
 * Verified standard Pinterest canvas dimensions.
 */
export const PINTEREST_PRESETS = {
  standardPin: {
    id: 'standardPin',
    name: 'Standard Pin',
    width: 1000,
    height: 1500,
    aspectRatio: '2:3',
    description: 'Recommended vertical Pinterest pin format for optimal feed visibility.',
  },
  squarePin: {
    id: 'squarePin',
    name: 'Square Pin',
    width: 1000,
    height: 1000,
    aspectRatio: '1:1',
    description: 'Balanced square format suitable for product shots and carousel pins.',
  },
  ideaPin: {
    id: 'ideaPin',
    name: 'Idea / Story Pin',
    width: 1080,
    height: 1920,
    aspectRatio: '9:16',
    description: 'Full-screen vertical format for multi-page Idea Pins and story video pins.',
  },
  longPin: {
    id: 'longPin',
    name: 'Long Pin',
    width: 1000,
    height: 2100,
    aspectRatio: '10:21',
    description: 'Tall infographic format at Pinterest’s maximum recommended height ratio.',
  },
  boardCover: {
    id: 'boardCover',
    name: 'Board Cover',
    width: 600,
    height: 600,
    aspectRatio: '1:1',
    description: 'Square board thumbnail displayed on Pinterest profiles.',
  },
  profile: {
    id: 'profile',
    name: 'Profile',
    width: 165,
    height: 165,
    aspectRatio: '1:1',
    description: 'Square source avatar displayed with a circular crop on profiles.',
  },
} as const satisfies Record<string, DimensionPreset>;

/**
 * Keys of `PINTEREST_PRESETS`.
 */
export type PinterestPresetName = keyof typeof PINTEREST_PRESETS;

/**
 * Additional verified social sharing canvas dimensions.
 */
export const SOCIAL_PRESETS = {
  openGraph: {
    id: 'openGraph',
    name: 'Open Graph',
    width: 1200,
    height: 630,
    aspectRatio: '40:21',
    description: 'Standard link preview image for Open Graph, Facebook, and LinkedIn shares.',
  },
} as const satisfies Record<string, DimensionPreset>;

/**
 * Keys of `SOCIAL_PRESETS`.
 */
export type SocialPresetName = keyof typeof SOCIAL_PRESETS;
