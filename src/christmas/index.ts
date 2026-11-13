// Christmas kit component list (review order).
import type { ComponentDef } from './types';
import { floorSection, wallSection, cornerWalls, skirtingTrim, doorway, windowUnit, ceiling, wallPanel } from './architecture';
import { consoleTable, pedestal, mantelShelf } from './furniture';
import { christmasTree } from './tree';
import { wreath, garland } from './greenery';
import { baubleSet, stringLights, giftSet, candlestick, lanternDecor, garlandCorner, garlandEnd, rug, baubleBowl, treeSkirt } from './decor';

export const COMPONENTS: readonly ComponentDef<any>[] = [ // eslint-disable-line @typescript-eslint/no-explicit-any
  floorSection, wallSection, cornerWalls, skirtingTrim, doorway, windowUnit, ceiling, wallPanel,
  consoleTable, pedestal, mantelShelf,
  christmasTree, wreath, garland, garlandCorner, garlandEnd, baubleSet, stringLights, giftSet, candlestick, lanternDecor, rug, baubleBowl, treeSkirt,
];

export function componentById(id: string): ComponentDef<any> | undefined { return COMPONENTS.find((c) => c.id === id); } // eslint-disable-line @typescript-eslint/no-explicit-any
