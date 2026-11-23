# Recovered survey and content foundations

## Fields we can reuse

| Old field | Current interpretation |
|---|---|
| category | Occasion plus invitation/wish mode; use current approved catalogue |
| tier | Commercial choice/reference only; do not import old tier IDs as current rules |
| partnerNames | Host/celebrant names; do not require a couple for every occasion |
| eventDate | Explicit date, time and timezone fields where applicable |
| venue / city | Venue, address and optional map; hidden when irrelevant |
| colorMood | Select supported palette/style IDs; free text is a brief for owner review |
| song | Music selection/upload reference, not a promise to play an arbitrary song title |
| extraDetails | Personal wording, context and owner notes with appropriate privacy |
| guestNames | Private optional recipient data; never part of the public full survey payload |

The old survey progresses through category, tier, details, vibe, optional guests and review. Keep the idea of manageable sections and a review summary. Its validation is minimal and its state is held in memory; it is not a complete saved-draft workflow.

The new brief also needs template ID/version, language, wording, chosen response mode, response preset/fields, party allowance/deadline, approved configuration and optional plan reference. Existing-template clients choose supported options, not arbitrary objects or choreography.

## Content contract

The old `GeneratedInviteContent` separates headline, subheadline, welcome message, labelled event details, closing line and palette suggestions. That is a useful starting point for structured content independent of the rendering scene.

Adapt it to explicit invitation/wish presets, long multilingual names, optional sections, current letter typography and whole-paper scrolling. Separate private owner notes from guest-visible copy. Missing facts must remain unknown/labelled placeholders for review, not invented dates, rituals or venue details.

The fallback builder is deterministic. It permits progress when copy generation is unavailable. Its default invitations assume attendance and it includes “Our Song” as an event detail; neither belongs in every wish or template. Palette suggestions must map to approved choices rather than silently redesigning a finished template.

AI-generated copy remains optional future tooling, not required for the template. The inspected generation route casts the incoming JSON to a TypeScript type; that is not runtime validation. No authentication, input bounds or rate limiting are visible in that handler. Do not expose it unchanged.

## Catalogue and languages

Recovered categories include wedding variants, holiday, vacation, hotel package, birthday and other. These are suggestions, not approval to expand the current occasion shortlist or sell travel offers.

The dictionaries cover only navigation and hero copy in English, French, Hindi, Tamil, Telugu, Marathi and Mauritian Creole. The current project's requested languages differ: Sanskrit and Russian are not supplied by these dictionaries. Do not claim complete translation coverage or native review.

Reuse stable translation keys and a fallback locale. Review every adopted translation, font and script layout. Avoid importing old promotional promises about instant generation, included features or pricing.

## Personalised links

The old survey creates guest slugs from names plus a short Math.random suffix and assigns teaser copy. Preserve the idea of a friendly teaser if desired; do not treat those slugs as strong privacy credentials. Determine whether a link is public or restricted, then use an appropriate server-issued identifier/token and recovery policy.

Private recipient data must not leak into general public metadata, analytics, logs or shared-preview copy. Removing a query parameter must never grant owner access.
