// Christmas main action: scene-level configuration (presentation around the action). The action's own
// positions and timings are CHRISTMAS_ACTION in action.ts; the props' look lives in gift.ts, ribbon.ts and
// envelope.ts; the invitation text is src/config/invitation-content.ts (labelled sample content).
import { STYLE_DEFAULT, type HandStyle } from '../../components/hands';
import { INVITATION_CARD, type RsvpConfig } from './ui/rsvp';
import type { ControlSizes } from './ui/controls';
import type { MusicConfig } from './ui/music';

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
  /** Background music (track path under public/, volume 0..1). */
  music: MusicConfig;
  /** Medallion and ornament sizes (CSS px). The ornament shrinks further on narrow screens to stay inside the frame. */
  sizes: ControlSizes;
}

/** Per-installation values from `.env.local` (ignored by Git; see `.env.example`). Empty or absent -> null. */
const env = (v: string | undefined): string | null => (v && v.trim() ? v.trim() : null);

export const CHRISTMAS_UI: UiConfig = {
  fade: { frameOut: 0.35, top: 0.25, reread: 0.25, reduced: 0.15 },
  // public invitation address to share (VITE_SHARE_URL); null shares this page without its query
  shareUrl: env(import.meta.env.VITE_SHARE_URL),
  shareTitle: 'A Christmas invitation',
  // Response card by WhatsApp to the host's number; the event title is the share title.
  // `card` selects wording, fields, deadline and guest allowance: INVITATION_CARD (attendance) or WISH_CARD (message).
  // In future the client chooses these in the survey; no survey, form builder or stored replies exist yet.
  // The host's number is private: set VITE_RSVP_WHATSAPP in .env.local. Without it the card says replies are not set up.
  // guestAllowance 20 in INVITATION_CARD is an UNCONFIRMED demo setting, not an approved business limit.
  rsvp: { kind: 'whatsapp', number: env(import.meta.env.VITE_RSVP_WHATSAPP), title: 'A Christmas invitation', card: INVITATION_CARD },
  // fade in over 2 s on Play/Replay; half the level (12.5%) over 1.5 s once the invitation settles for reading
  music: { src: `${import.meta.env.BASE_URL}audio/christmas-magic/christmas-magic.mp3`, volume: 0.25, fadeIn: 2, reading: { level: 0.5, fade: 1.5 } },
  sizes: { main: 90, side: 58, top: 48, gap: 14, ornament: 52, ornamentGap: 5, ornamentBelow: 64 },
};
