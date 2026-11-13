// Christmas kit component list (review order).
import type { ComponentDef } from './types';
import { floorSection, wallSection, cornerWalls, skirtingTrim, doorway, windowUnit, ceiling } from './architecture';
import { consoleTable, pedestal, mantelShelf } from './furniture';
import { christmasTree } from './tree';
import { wreath, garland } from './greenery';
import { baubleSet, stringLights, giftSet, candlestick, lanternDecor } from './decor';

export const COMPONENTS: readonly ComponentDef<any>[] = [ // eslint-disable-line @typescript-eslint/no-explicit-any
  floorSection, wallSection, cornerWalls, skirtingTrim, doorway, windowUnit, ceiling,
  consoleTable, pedestal, mantelShelf,
  christmasTree, wreath, garland, baubleSet, stringLights, giftSet, candlestick, lanternDecor,
];

export function componentById(id: string): ComponentDef<any> | undefined { return COMPONENTS.find((c) => c.id === id); } // eslint-disable-line @typescript-eslint/no-explicit-any
