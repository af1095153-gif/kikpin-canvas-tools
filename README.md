# kikpin-canvas-tools

Zero-dependency Pinterest dimension presets, safe-zone math, color palette extraction, and client-side HTML5 Canvas creator utilities by [KikPin](https://kikpin.me).

Works in both **Node.js** (presets, dimension math, aspect ratios, safe zones, text counters, and pixel-buffer palette extraction) and **browsers** (client-side, zero-upload HTML5 Canvas image resizing). Ships as a dual **ESM + CJS** package with full TypeScript declarations.

Try the interactive browser versions of these tools at **[kikpin.me/tools](https://kikpin.me/tools)**.

## Install

```bash
npm install kikpin-canvas-tools
```

## Presets

| Group | Key | Name | Dimensions | Aspect Ratio |
| --- | --- | --- | --- | --- |
| `PINTEREST_PRESETS` | `standardPin` | Standard Pin | `1000 × 1500` | `2:3` |
| `PINTEREST_PRESETS` | `squarePin` | Square Pin | `1000 × 1000` | `1:1` |
| `PINTEREST_PRESETS` | `ideaPin` | Idea / Story Pin | `1080 × 1920` | `9:16` |
| `PINTEREST_PRESETS` | `longPin` | Long Pin | `1000 × 2100` | `10:21` |
| `PINTEREST_PRESETS` | `boardCover` | Board Cover | `600 × 600` | `1:1` |
| `PINTEREST_PRESETS` | `profile` | Profile | `165 × 165` | `1:1` |
| `SOCIAL_PRESETS` | `openGraph` | Open Graph | `1200 × 630` | `40:21` |

## Usage

### Presets

```ts
import { PINTEREST_PRESETS, SOCIAL_PRESETS } from 'kikpin-canvas-tools';

console.log(PINTEREST_PRESETS.standardPin);
// {
//   id: 'standardPin',
//   name: 'Standard Pin',
//   width: 1000,
//   height: 1500,
//   aspectRatio: '2:3',
//   description: 'Recommended vertical Pinterest pin format for optimal feed visibility.'
// }

console.log(SOCIAL_PRESETS.openGraph.width, SOCIAL_PRESETS.openGraph.height);
// 1200 630
```

### `calculateFitDimensions(srcWidth, srcHeight, targetWidth, targetHeight, mode?)`

Computes centered draw dimensions and offsets for `'contain'` (default) or `'cover'` scaling.

```ts
import { PINTEREST_PRESETS, calculateFitDimensions } from 'kikpin-canvas-tools';

const { width, height } = PINTEREST_PRESETS.standardPin;

const contained = calculateFitDimensions(2000, 1000, width, height, 'contain');
// { width: 1000, height: 500, offsetX: 0, offsetY: 500, scale: 0.5, mode: 'contain' }

const covered = calculateFitDimensions(2000, 1000, width, height, 'cover');
// { width: 3000, height: 1500, offsetX: -1000, offsetY: 0, scale: 1.5, mode: 'cover' }
```

### `getAspectRatio(width, height)`

Returns the simplified `W:H` ratio string, integer components, and exact decimal ratio.

```ts
import { getAspectRatio } from 'kikpin-canvas-tools';

getAspectRatio(1080, 1920);
// { width: 9, height: 16, ratio: '9:16', decimal: 0.5625 }
```

### `getPinterestSafeZone(presetName)`

Returns recommended pixel insets (for UI overlays on Idea/Story Pins or balanced feed/crop margins on standard formats) along with the derived inner `safeArea` rectangle.

```ts
import { getPinterestSafeZone } from 'kikpin-canvas-tools';

getPinterestSafeZone('ideaPin');
// {
//   preset: 'ideaPin',
//   width: 1080,
//   height: 1920,
//   top: 270,
//   right: 150,
//   bottom: 420,
//   left: 64,
//   safeArea: { x: 64, y: 270, width: 866, height: 1230 },
//   notes: '...'
// }
```

### `countTextMetrics(text)`

Counts Unicode code-point characters, words, and remaining budgets against Pinterest's 100-character title (`PINTEREST_TITLE_LIMIT`) and 500-character description (`PINTEREST_DESCRIPTION_LIMIT`) limits.

```ts
import { countTextMetrics } from 'kikpin-canvas-tools';

countTextMetrics('Minimalist Kitchen Organization Ideas');
// {
//   characters: 37,
//   words: 4,
//   titleLimit: 100,
//   titleRemaining: 63,
//   titleExceeded: false,
//   descriptionLimit: 500,
//   descriptionRemaining: 463,
//   descriptionExceeded: false
// }
```

### `resizeCanvasImage(source, options)` *(Browser / OffscreenCanvas)*

Zero-upload client-side image resizing to `image/jpeg`, `image/png`, or `image/webp` returning a `Promise<Blob>`. Defaults to `mode: 'contain'`, `format: 'image/png'`, `quality: 0.92`, and `#ffffff` background for JPEG outputs.

```ts
import { PINTEREST_PRESETS, resizeCanvasImage } from 'kikpin-canvas-tools';

const img = document.querySelector('img')!;
const blob = await resizeCanvasImage(img, {
  width: PINTEREST_PRESETS.standardPin.width,
  height: PINTEREST_PRESETS.standardPin.height,
  mode: 'cover',
  format: 'image/webp',
  quality: 0.88,
});
```

### `extractDominantColors(imageData, count?)` *(Browser & Node.js)*

Extracts the top dominant colors via 4-bit RGB bucket quantization with weighted centroid averaging, returning uppercase `#RRGGBB` hex strings. Transparent pixels (`alpha < 128`) are ignored. Accepts a browser `ImageData`, `{ data: Uint8ClampedArray }`, or a raw `Uint8ClampedArray`.

```ts
import { extractDominantColors } from 'kikpin-canvas-tools';

// In the browser:
// const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
// const palette = extractDominantColors(imageData, 5);

// In Node.js with a synthetic RGBA buffer:
const pixels = new Uint8ClampedArray([
  230, 0, 35, 255,
  230, 0, 35, 255,
  17, 24, 39, 255,
]);
const palette = extractDominantColors(pixels, 2);
// ['#E60023', '#111827']
```

## Publishing

Releases are published from GitHub Actions using npm Trusted Publishing. In the package's npm settings, add a GitHub Actions trusted publisher for `af1095153-gif/kikpin-canvas-tools` with workflow filename `publish.yml` and allow direct publishing with `npm publish`.

## License

MIT © 2027 [KikPin](https://kikpin.me)