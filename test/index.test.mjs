import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

import * as esm from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/cjs/index.js');

const {
  PINTEREST_PRESETS,
  SOCIAL_PRESETS,
  PINTEREST_TITLE_LIMIT,
  PINTEREST_DESCRIPTION_LIMIT,
  calculateFitDimensions,
  getAspectRatio,
  getPinterestSafeZone,
  countTextMetrics,
  resizeCanvasImage,
  extractDominantColors,
} = esm;

function makeRgbaPixels(entries) {
  const bytes = [];
  for (const [r, g, b, a, repeat = 1] of entries) {
    for (let i = 0; i < repeat; i += 1) {
      bytes.push(r, g, b, a);
    }
  }
  return new Uint8ClampedArray(bytes);
}

describe('package exports (ESM + CJS)', () => {
  it('exposes identical API surfaces in ESM and CJS builds', () => {
    const expectedKeys = [
      'PINTEREST_PRESETS',
      'SOCIAL_PRESETS',
      'PINTEREST_TITLE_LIMIT',
      'PINTEREST_DESCRIPTION_LIMIT',
      'calculateFitDimensions',
      'getAspectRatio',
      'getPinterestSafeZone',
      'countTextMetrics',
      'resizeCanvasImage',
      'extractDominantColors',
    ];

    for (const key of expectedKeys) {
      assert.ok(key in esm, `Missing ESM export: ${key}`);
      assert.ok(key in cjs, `Missing CJS export: ${key}`);
      assert.equal(typeof cjs[key], typeof esm[key]);
    }

    assert.deepEqual(cjs.PINTEREST_PRESETS, esm.PINTEREST_PRESETS);
    assert.deepEqual(cjs.SOCIAL_PRESETS, esm.SOCIAL_PRESETS);
    assert.deepEqual(cjs.getAspectRatio(1000, 1500), esm.getAspectRatio(1000, 1500));
  });
});

describe('PINTEREST_PRESETS and SOCIAL_PRESETS', () => {
  it('contains verified Pinterest and Open Graph dimensions', () => {
    assert.equal(PINTEREST_PRESETS.standardPin.width, 1000);
    assert.equal(PINTEREST_PRESETS.standardPin.height, 1500);
    assert.equal(PINTEREST_PRESETS.standardPin.aspectRatio, '2:3');

    assert.equal(PINTEREST_PRESETS.squarePin.width, 1000);
    assert.equal(PINTEREST_PRESETS.squarePin.height, 1000);
    assert.equal(PINTEREST_PRESETS.squarePin.aspectRatio, '1:1');

    assert.equal(PINTEREST_PRESETS.ideaPin.width, 1080);
    assert.equal(PINTEREST_PRESETS.ideaPin.height, 1920);
    assert.equal(PINTEREST_PRESETS.ideaPin.aspectRatio, '9:16');

    assert.equal(PINTEREST_PRESETS.longPin.width, 1000);
    assert.equal(PINTEREST_PRESETS.longPin.height, 2100);
    assert.equal(PINTEREST_PRESETS.longPin.aspectRatio, '10:21');

    assert.equal(PINTEREST_PRESETS.boardCover.width, 600);
    assert.equal(PINTEREST_PRESETS.boardCover.height, 600);
    assert.equal(PINTEREST_PRESETS.boardCover.aspectRatio, '1:1');

    assert.equal(PINTEREST_PRESETS.profile.width, 165);
    assert.equal(PINTEREST_PRESETS.profile.height, 165);
    assert.equal(PINTEREST_PRESETS.profile.aspectRatio, '1:1');

    assert.equal(SOCIAL_PRESETS.openGraph.width, 1200);
    assert.equal(SOCIAL_PRESETS.openGraph.height, 630);
    assert.equal(SOCIAL_PRESETS.openGraph.aspectRatio, '40:21');
  });

  it('keeps preset aspectRatio strings consistent with getAspectRatio()', () => {
    const allPresets = [
      ...Object.values(PINTEREST_PRESETS),
      ...Object.values(SOCIAL_PRESETS),
    ];

    for (const preset of allPresets) {
      assert.equal(getAspectRatio(preset.width, preset.height).ratio, preset.aspectRatio);
    }
  });
});

describe('calculateFitDimensions', () => {
  it('defaults to contain mode and letterboxes wide source inside vertical pin', () => {
    const result = calculateFitDimensions(2000, 1000, 1000, 1500);
    assert.deepEqual(result, {
      width: 1000,
      height: 500,
      offsetX: 0,
      offsetY: 500,
      scale: 0.5,
      mode: 'contain',
    });
  });

  it('centers covered dimensions and fills target bounds', () => {
    const result = calculateFitDimensions(2000, 1000, 1000, 1500, 'cover');
    assert.deepEqual(result, {
      width: 3000,
      height: 1500,
      offsetX: -1000,
      offsetY: 0,
      scale: 1.5,
      mode: 'cover',
    });
  });

  it('handles portrait source inside landscape Open Graph target', () => {
    const contained = calculateFitDimensions(1000, 2000, 1200, 630, 'contain');
    assert.equal(contained.height, 630);
    assert.equal(contained.width, 315);
    assert.equal(contained.offsetX, 443);
    assert.equal(contained.offsetY, 0);

    const covered = calculateFitDimensions(1000, 2000, 1200, 630, 'cover');
    assert.equal(covered.width, 1200);
    assert.equal(covered.height, 2400);
    assert.equal(covered.offsetX, 0);
    assert.equal(covered.offsetY, -885);
  });

  it('prevents rounding gaps in cover and overflow in contain', () => {
    const cover = calculateFitDimensions(999, 1001, 1000, 1000, 'cover');
    assert.ok(cover.width >= 1000);
    assert.ok(cover.height >= 1000);

    const contain = calculateFitDimensions(999, 1001, 1000, 1000, 'contain');
    assert.ok(contain.width <= 1000);
    assert.ok(contain.height <= 1000);
  });

  it('throws RangeError for non-positive, non-finite, or invalid mode inputs', () => {
    assert.throws(() => calculateFitDimensions(0, 100, 100, 100), RangeError);
    assert.throws(() => calculateFitDimensions(100, -5, 100, 100), RangeError);
    assert.throws(() => calculateFitDimensions(100, 100, Number.NaN, 100), RangeError);
    assert.throws(() => calculateFitDimensions(100, 100, 100, Number.POSITIVE_INFINITY), RangeError);
    assert.throws(() => calculateFitDimensions(100, 100, 100, 100, 'stretch'), RangeError);
  });
});

describe('getAspectRatio', () => {
  it('simplifies integer ratios and returns exact decimals', () => {
    assert.deepEqual(getAspectRatio(1000, 1500), {
      width: 2,
      height: 3,
      ratio: '2:3',
      decimal: 1000 / 1500,
    });
    assert.deepEqual(getAspectRatio(1080, 1920), {
      width: 9,
      height: 16,
      ratio: '9:16',
      decimal: 0.5625,
    });
    assert.deepEqual(getAspectRatio(1200, 630), {
      width: 40,
      height: 21,
      ratio: '40:21',
      decimal: 1200 / 630,
    });
  });

  it('handles finite decimal dimensions', () => {
    const result = getAspectRatio(19.2, 10.8);
    assert.equal(result.ratio, '16:9');
    assert.ok(Math.abs(result.decimal - 16 / 9) < 1e-12);
  });

  it('throws RangeError for invalid dimensions', () => {
    assert.throws(() => getAspectRatio(0, 100), RangeError);
    assert.throws(() => getAspectRatio(100, -100), RangeError);
    assert.throws(() => getAspectRatio(Number.NaN, 100), RangeError);
  });
});

describe('getPinterestSafeZone', () => {
  it('returns consistent safe area geometry for every preset', () => {
    for (const presetName of Object.keys(PINTEREST_PRESETS)) {
      const zone = getPinterestSafeZone(presetName);
      const preset = PINTEREST_PRESETS[presetName];

      assert.equal(zone.preset, presetName);
      assert.equal(zone.width, preset.width);
      assert.equal(zone.height, preset.height);
      assert.ok(zone.top >= 0 && zone.right >= 0 && zone.bottom >= 0 && zone.left >= 0);
      assert.equal(zone.safeArea.x, zone.left);
      assert.equal(zone.safeArea.y, zone.top);
      assert.equal(zone.safeArea.width, preset.width - zone.left - zone.right);
      assert.equal(zone.safeArea.height, preset.height - zone.top - zone.bottom);
      assert.ok(zone.safeArea.width > 0);
      assert.ok(zone.safeArea.height > 0);
      assert.ok(zone.notes.length > 0);
    }
  });

  it('reserves larger UI overlay insets for Idea Pins than Standard Pins', () => {
    const idea = getPinterestSafeZone('ideaPin');
    const standard = getPinterestSafeZone('standardPin');

    assert.ok(idea.top > standard.top);
    assert.ok(idea.bottom > standard.bottom);
    assert.ok(idea.right > standard.right);
  });

  it('throws RangeError for unknown preset names', () => {
    assert.throws(() => getPinterestSafeZone('unknownPin'), RangeError);
    assert.throws(() => getPinterestSafeZone('toString'), RangeError);
  });
});

describe('countTextMetrics', () => {
  it('handles empty and whitespace-only strings', () => {
    assert.deepEqual(countTextMetrics(''), {
      characters: 0,
      words: 0,
      titleLimit: 100,
      titleRemaining: 100,
      titleExceeded: false,
      descriptionLimit: 500,
      descriptionRemaining: 500,
      descriptionExceeded: false,
    });
    assert.equal(countTextMetrics('   \n\t  ').words, 0);
    assert.equal(countTextMetrics('   \n\t  ').characters, 7);
  });

  it('counts words, Unicode code points, and exact README sample', () => {
    assert.equal(PINTEREST_TITLE_LIMIT, 100);
    assert.equal(PINTEREST_DESCRIPTION_LIMIT, 500);

    const sample = countTextMetrics('Minimalist Kitchen Organization Ideas');
    assert.deepEqual(sample, {
      characters: 37,
      words: 4,
      titleLimit: 100,
      titleRemaining: 63,
      titleExceeded: false,
      descriptionLimit: 500,
      descriptionRemaining: 463,
      descriptionExceeded: false,
    });

    const withEmoji = countTextMetrics('📌 Pin   Idea\nGuide');
    assert.equal(withEmoji.characters, 18);
    assert.equal(withEmoji.words, 4);
  });

  it('tracks exact title (100) and description (500) limit boundaries', () => {
    const exactTitle = countTextMetrics('a'.repeat(100));
    assert.equal(exactTitle.titleRemaining, 0);
    assert.equal(exactTitle.titleExceeded, false);
    assert.equal(exactTitle.descriptionRemaining, 400);

    const overTitle = countTextMetrics('a'.repeat(101));
    assert.equal(overTitle.titleRemaining, -1);
    assert.equal(overTitle.titleExceeded, true);
    assert.equal(overTitle.descriptionExceeded, false);

    const exactDescription = countTextMetrics('b'.repeat(500));
    assert.equal(exactDescription.descriptionRemaining, 0);
    assert.equal(exactDescription.descriptionExceeded, false);

    const overDescription = countTextMetrics('b'.repeat(503));
    assert.equal(overDescription.descriptionRemaining, -3);
    assert.equal(overDescription.descriptionExceeded, true);
  });

  it('throws TypeError for non-string inputs', () => {
    assert.throws(() => countTextMetrics(null), TypeError);
    assert.throws(() => countTextMetrics(123), TypeError);
  });
});

describe('extractDominantColors', () => {
  it('returns dominant hex colors ranked by frequency', () => {
    const pixels = makeRgbaPixels([
      [230, 0, 35, 255, 6],
      [17, 24, 39, 255, 3],
      [245, 158, 11, 255, 1],
    ]);

    assert.deepEqual(extractDominantColors(pixels, 3), ['#E60023', '#111827', '#F59E0B']);
    assert.deepEqual(extractDominantColors({ data: pixels, width: 10, height: 1 }, 2), [
      '#E60023',
      '#111827',
    ]);
  });

  it('skips transparent pixels and returns empty array for empty or fully transparent buffers', () => {
    const withAlpha = makeRgbaPixels([
      [0, 0, 0, 0, 50],
      [12, 34, 56, 127, 20],
      [200, 100, 50, 255, 2],
    ]);
    assert.deepEqual(extractDominantColors(withAlpha, 3), ['#C86432']);

    assert.deepEqual(extractDominantColors(new Uint8ClampedArray(0)), []);
    assert.deepEqual(extractDominantColors(makeRgbaPixels([[255, 0, 0, 0, 4]])), []);
  });

  it('merges near-identical shades and prioritizes distinct colors before fallback', () => {
    const pixels = makeRgbaPixels([
      [230, 10, 10, 255, 5],
      [232, 12, 12, 255, 5],
      [224, 16, 16, 255, 4], // different 4-bit bucket, visually close to the red group
      [0, 128, 255, 255, 2],
    ]);

    assert.deepEqual(extractDominantColors(pixels, 2), ['#E70B0B', '#0080FF']);

    // When fewer distinct hues exist than count, fills remaining slots from deferred shades.
    const twoClose = makeRgbaPixels([
      [16, 16, 16, 255, 5],
      [32, 16, 16, 255, 3],
    ]);
    assert.deepEqual(extractDominantColors(twoClose, 2), ['#101010', '#201010']);
  });

  it('validates buffer shape and count argument', () => {
    assert.throws(() => extractDominantColors(new Uint8ClampedArray([255, 0, 0])), RangeError);
    assert.throws(() => extractDominantColors(new Uint8ClampedArray(4), 0), RangeError);
    assert.throws(() => extractDominantColors(new Uint8ClampedArray(4), 1.5), RangeError);
    assert.throws(() => extractDominantColors({}, 3), TypeError);
  });
});

describe('resizeCanvasImage', () => {
  it('throws a clear environment error in Node.js without Canvas support', async () => {
    await assert.rejects(
      () => resizeCanvasImage({ width: 100, height: 100 }, { width: 50, height: 50 }),
      /browser environment/i,
    );
  });

  it('validates format and quality before requiring Canvas', async () => {
    await assert.rejects(
      () =>
        resizeCanvasImage(
          { width: 100, height: 100 },
          { width: 50, height: 50, format: 'image/gif' },
        ),
      RangeError,
    );
    await assert.rejects(
      () =>
        resizeCanvasImage(
          { width: 100, height: 100 },
          { width: 50, height: 50, quality: 1.5 },
        ),
      RangeError,
    );
  });
});
