// REVIEW DEMONSTRATION ONLY. Sample person, projects and statuses for the owner's visual review of the studio on the
// development server (/account?demo=1). Never imported by the production build. No real customer, price or link:
// amounts are shown as "stated in your quote", and the guest link uses the reserved example.com domain.
import type { StudioDemo } from './source';

export const DEMO: StudioDemo = {
  profile: { displayName: 'Sample Customer', username: 'sample.customer' },
  settings: {
    email: 'sample@example.com',
    platform: 'WhatsApp',
    language: 'English',
    notifications: { progress: true, preview: true, hosting: false },
  },
  projects: [
    {
      id: 'sample-christmas', name: 'Family Christmas evening', occasion: 'Christmas', templateSlug: 'christmas-magic',
      stage: 'preview', waitingOn: 'you', revision: { includedUsed: false, extraRounds: 0 }, checklist: { done: 6, total: 7 }, updated: '2026-11-27',
    },
    {
      id: 'sample-divali', name: 'Divali at home', occasion: 'Divali', templateSlug: 'festival-of-lights',
      stage: 'quote', waitingOn: 'you', revision: { includedUsed: false, extraRounds: 0 }, updated: '2026-11-26',
    },
    {
      id: 'sample-birthday', name: 'Seventh birthday party', occasion: 'Birthday', templateSlug: 'birthday-surprise',
      stage: 'ready', waitingOn: 'us', revision: { includedUsed: true, extraRounds: 0 },
      hosting: { start: '2026-11-28', end: '2026-12-04', link: 'https://example.com/i/sample-birthday' }, updated: '2026-11-28',
    },
    {
      id: 'sample-wedding', name: 'Wedding wishes', occasion: 'Weddings', templateSlug: 'garden-vows',
      stage: 'creation', waitingOn: 'us', revision: { includedUsed: false, extraRounds: 0 }, checklist: { done: 2, total: 7 }, updated: '2026-11-25',
    },
    {
      id: 'sample-eid', name: 'Eid greetings', occasion: 'Eid-ul-Fitr', templateSlug: 'moonlit-welcome',
      stage: 'ready', completed: true, waitingOn: 'us', revision: { includedUsed: true, extraRounds: 1 },
      hosting: { start: '2026-03-20', end: '2026-03-26' }, updated: '2026-03-26',
    },
  ],
};
