/**
 * Pinterest maximum recommended/enforced title character count.
 */
export const PINTEREST_TITLE_LIMIT = 100;

/**
 * Pinterest maximum description character count.
 */
export const PINTEREST_DESCRIPTION_LIMIT = 500;

/**
 * Text metrics and Pinterest character limit counters returned by `countTextMetrics`.
 */
export interface TextMetrics {
  /** Number of Unicode code-point characters in the text. */
  readonly characters: number;
  /** Number of whitespace-delimited words in the text. */
  readonly words: number;
  /** Pinterest title character limit (100). */
  readonly titleLimit: number;
  /** Remaining characters before hitting the Pinterest title limit (negative if exceeded). */
  readonly titleRemaining: number;
  /** Whether the text exceeds the Pinterest title limit. */
  readonly titleExceeded: boolean;
  /** Pinterest description character limit (500). */
  readonly descriptionLimit: number;
  /** Remaining characters before hitting the Pinterest description limit (negative if exceeded). */
  readonly descriptionRemaining: number;
  /** Whether the text exceeds the Pinterest description limit. */
  readonly descriptionExceeded: boolean;
}

/**
 * Counts characters (Unicode code points), words, and remaining Pinterest title (100)
 * and description (500) character budgets.
 */
export function countTextMetrics(text: string): TextMetrics {
  if (typeof text !== 'string') {
    throw new TypeError(`text must be a string. Received: ${typeof text}`);
  }

  const characters = Array.from(text).length;
  const trimmed = text.trim();
  const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;

  const titleRemaining = PINTEREST_TITLE_LIMIT - characters;
  const descriptionRemaining = PINTEREST_DESCRIPTION_LIMIT - characters;

  return {
    characters,
    words,
    titleLimit: PINTEREST_TITLE_LIMIT,
    titleRemaining,
    titleExceeded: characters > PINTEREST_TITLE_LIMIT,
    descriptionLimit: PINTEREST_DESCRIPTION_LIMIT,
    descriptionRemaining,
    descriptionExceeded: characters > PINTEREST_DESCRIPTION_LIMIT,
  };
}
