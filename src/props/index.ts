// Prop registry for the component demonstrations (a development comparison choice, not a customer option).
import type { Kit } from '../scene/kit';
import type { InvitationText } from '../config/template';
import { InvitationBox } from './box';
import { Lantern } from './lantern';
import type { HeldProp, PropId, PropStaging } from './types';
export { PROP_IDS, type PropId, type HeldProp } from './types';

/** `boxStaging`: a design's own staging for the box (the Christmas console); the lantern keeps its own. */
export function makeProp(id: PropId, kit: Kit, text: InvitationText, boxStaging?: PropStaging): HeldProp {
  return id === 'lantern' ? new Lantern(kit) : new InvitationBox(kit, text, boxStaging);
}
