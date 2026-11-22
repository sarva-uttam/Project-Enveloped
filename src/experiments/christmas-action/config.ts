// Christmas main action: scene-level configuration (presentation around the action). The action's own
// positions and timings are CHRISTMAS_ACTION in action.ts; the props' look lives in gift.ts, ribbon.ts and
// envelope.ts; the invitation text is src/config/invitation-content.ts (labelled sample content).
import { STYLE_DEFAULT, type HandStyle } from '../../components/hands';
import type { RsvpConfig } from './ui/rsvp';
import type { ControlSizes } from './ui/controls';

export interface SceneConfig {
  /** Opening and ending dimming (0..1 black overlay opacity; the room stays bright). */
  dim: number;
  fade: { opening: number; reduced: number; close: number };
  /** Hands keep the component's neutral default style; a theme could pass another sleeve here. */
  handStyle: HandStyle;
}

export const CHRISTMAS_SCENE: SceneConfig = {
  dim: 0.3,
  fade: { opening: 0.9, reduced: 0.45, close: 0.45 },
  handStyle: STYLE_DEFAULT,
};

/** Screen controls and frame (Step 5). Links are runtime invitation data; none is configured in this demo. */
export interface UiConfig {
  /** Seconds: the frame and opening row leave on Play; the top controls appear/leave; the Eye re-read veil. */
  fade: { frameOut: number; top: number; reread: number; reduced: number };
  /** The invitation address to share; null shares this page without its query (no development parameters). */
  shareUrl: string | null;
  shareTitle: string;
  rsvp: RsvpConfig;
  /** Medallion and ornament sizes (CSS px). The ornament shrinks further on narrow screens to stay inside the frame. */
  sizes: ControlSizes;
}

export const CHRISTMAS_UI: UiConfig = {
  fade: { frameOut: 0.35, top: 0.25, reread: 0.25, reduced: 0.15 },
  shareUrl: null,
  shareTitle: 'A Christmas invitation',
  rsvp: { kind: 'none' },
  sizes: { main: 78, side: 58, top: 48, gap: 14, ornament: 52, ornamentGap: 5, ornamentBelow: 64 },
};
