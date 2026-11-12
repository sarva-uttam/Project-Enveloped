// Prop registry for the component demonstrations (a development comparison choice, not a customer option).
import type { Kit } from '../scene/kit';
import type { InvitationText } from '../config/template';
import { InvitationBox } from './box';
import { Lantern } from './lantern';
import type { HeldProp, PropId } from './types';
export { PROP_IDS, type PropId, type HeldProp } from './types';

export function makeProp(id: PropId, kit: Kit, text: InvitationText): HeldProp {
  return id === 'lantern' ? new Lantern(kit) : new InvitationBox(kit, text);
}
