// Styling controls the Christmas kit opts into (see KitOptions in src/scene/kit.ts), shared by the kit
// review route and the Christmas camera/reveal demonstration: rendered colours match palette values, one
// image size and one normal image per pattern (sizes = the largest each pattern was requested at).
import type { KitOptions } from '../scene/kit';

export const KIT_STYLE: KitOptions = {
  normalizeMaps: true, sharedNormals: true,
  patternSize: { wood: 1024, planks: 1024, plaster: 256, brushed: 512, paper: 512, fabric: 512, needles: 512, paint: 256 },
};

/** Christmas styling treatments compared on the demonstration route (both awaiting owner approval). */
export type ChristmasStyle = 'detailed' | 'crisp';
export const CHRISTMAS_STYLES: readonly ChristmasStyle[] = ['detailed', 'crisp'];
export const STYLE_LABELS: Record<ChristmasStyle, string> = { detailed: 'Detailed 3D', crisp: 'Crisp Pixel' };

/** Crisp Pixel: the same patterns at a size that still has more texels than art pixels at the closest view
 *  (a 0.5 m walnut tile spans ~60 art pixels at the console), so less texture memory and nothing finer
 *  than the pixel grid to shimmer. */
export const CRISP_KIT_STYLE: KitOptions = {
  normalizeMaps: true, sharedNormals: true,
  patternSize: { wood: 256, planks: 256, plaster: 128, brushed: 128, paper: 128, fabric: 128, needles: 128, paint: 128 },
};
