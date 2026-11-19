// Christmas main action: scene-level configuration (presentation around the action). The action's own
// positions and timings are CHRISTMAS_ACTION in action.ts; the props' look lives in gift.ts, ribbon.ts and
// envelope.ts; the invitation text is src/config/invitation-content.ts (labelled sample content).
import { STYLE_DEFAULT, type HandStyle } from '../../components/hands';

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
