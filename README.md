# Big-Project-2026 — 3DWII Invitations

A mobile-first invitation service built around owner-designed interactive 3D experiences.

**Current milestone — approved planning baseline.** The repository contains the product decisions and Claude Code instructions. Graphics comparison is the first implementation stage. Application code and a deployed platform are still to be built.

## Product

Customers browse prepared designs, play sample previews, add event details, select an approved colour palette and choose or upload music. The owner prepares their invitation after verifying a deposit. Customers inspect private previews in **My invitations**, comment and approve. The owner verifies the remaining payment and explicitly releases the guest links. RSVP responses belong to the customer's invitation dashboard.

**3DWII** is our working shorthand for an interactive 3D invitation webpage. The experience uses owner-directed camera movement and guest taps. First-person hands lead the interaction.

The browser application is designed around mobile use, with later app packaging planned. The initial physical test device is the owner's Samsung S24 Ultra.

## Start here

1. Read [CLAUDE.md](CLAUDE.md).
2. Read [the approved product decisions](docs/PRODUCT.md).
3. Read [the open decisions](docs/OPEN-DECISIONS.md).
4. Execute [the graphics-comparison brief](docs/stages/01-GRAPHICS-COMPARISON.md) and stop for owner review.

There are no installation or run commands yet. The first implementation must add accurate setup instructions and a dependency lockfile.

## Documentation

| Document | Purpose |
|---|---|
| [Product](docs/PRODUCT.md) | Customer journey, catalogue, survey, mobile interface and accounts |
| [Pricing and payments](docs/PRICING-PAYMENTS.md) | Provisional packages, manual verification, quote protection and release |
| [Production and review](docs/PRODUCTION-REVIEW.md) | Visible checklist, edits, comments, version approval and delivery |
| [Development plan](docs/DEVELOPMENT.md) | Stage dependencies, component boundaries and engineering rules |
| [Graphics comparison](docs/stages/01-GRAPHICS-COMPARISON.md) | Claude's first implementation task and review gate |
| [Open decisions](docs/OPEN-DECISIONS.md) | Questions that must stay visible until resolved |
| [Diva lessons](docs/DIVA-LESSONS.md) | Prior project outcomes and reusable production method |
| [Reusable design brief](docs/templates/3DWII-DESIGN-BRIEF.md) | Structure for designing an occasion-specific experience |
| [Decision history](docs/DECISIONS.md) | Authority, approved rules, provisional choices and next milestone |

## Repositories and reference

- Development and progress for this product belong in this private repository.
- [Diva-2026](https://github.com/sarva-uttam/Diva-2026) is the completed reference project.
- [The deployed Diwali experience](https://diva-2026.vercel.app/) demonstrates the intended kind of experience.
- Its [working invitation URL](https://diva-2026.vercel.app/?preview=diwali3) was confirmed by the owner to display an image in WhatsApp.

Diva-2026 demonstrates Three.js environments, pixel-styled rendering, rigged hands, sprite altar artwork and a keyed couple video. Those assets and code require inspection before reuse. Source packs and some recordings are outside Git.

## Ownership and licensing

Uttam Torry is the sole owner-admin at launch and approves catalogue designs and production stages. The repository currently carries an MIT licence. Asset licences and any third-party media require their own records. The business's intended code and asset licensing remains an owner decision.
