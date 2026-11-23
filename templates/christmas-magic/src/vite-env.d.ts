/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Host WhatsApp number for the response card, international format (private; .env.local only). */
  readonly VITE_RSVP_WHATSAPP?: string;
  /** Public invitation address used by Share. */
  readonly VITE_SHARE_URL?: string;
}
