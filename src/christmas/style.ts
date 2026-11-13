// Styling controls the Christmas kit opts into (see KitOptions in src/scene/kit.ts), shared by the kit
// review route and the Christmas camera/reveal demonstration: rendered colours match palette values, one
// image size and one normal image per pattern (sizes = the largest each pattern was requested at).
import type { KitOptions } from '../scene/kit';

export const KIT_STYLE: KitOptions = {
  normalizeMaps: true, sharedNormals: true,
  patternSize: { wood: 1024, planks: 1024, plaster: 256, brushed: 512, paper: 512, fabric: 512, needles: 512, paint: 256 },
};
