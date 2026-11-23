# Project Enveloped

### Invitations that unfold into an experience.

Project Enveloped creates mobile-first **3D interactive invitations and wishes**. Guests step into a setting, follow a short journey, interact with meaningful objects and discover a personal message.

The experience can celebrate an event or simply deliver a wish. Environment, animation, sound and stationery work together, with client content kept separate from the reusable template.

**Start here:** [Project handbook](docs/README.md) · [Current state](docs/project/CURRENT-STATE.md) · [Six-phase workflow](docs/workflow/README.md) · [Reusable libraries](docs/legacy/README.md)

## What we are building

The current Christmas review demo brings together:

- An explorable 3D room with a guided camera journey and optional manual navigation.
- Animated first-person hands, a gift interaction and a magical envelope reveal.
- A readable invitation whose entire paper moves when scrolled.
- Opening and finale framing, pause, replay, invitation re-opening and sharing controls.
- Background music with mute and playback lifecycle handling.
- A WhatsApp response card that prepares a reply for the guest to send.

The Christmas world uses Crisp Pixel rendering, paired with separately styled stationery and controls. Future designs can use their own reviewed visual direction and choreography.

**This is an active development project.** The Christmas implementation is available for review on its experiment branch. Final visual fixes, physical-device validation, media-rights confirmation and production release remain pending. Accounts, client ordering and stored response management belong to the wider platform roadmap.

## Three collections, one project

| Collection | What it contains | Where to start |
|---|---|---|
| Christmas template | Working environment, camera journey, main action and presentation | [Implementation branch](https://github.com/sarva-uttam/Project-Enveloped/tree/experiment/christmas-main-action) |
| Divali template foundation | Privacy-clean artwork, arm model, floor plan, generic wishes and two generations of source references | [Divali library](docs/legacy/diva-2026/README.md) |
| Platform foundations | Recovered survey, ownership, data-access, payment and future stored-response patterns | [Platform library](docs/legacy/project-enveloped/README.md) |

Recovered libraries are reference material. Their code snapshots are inactive `.txt` files, and their assets are not automatically part of the live application. The Divali collection excludes the original personal identities, dedication and couple media.

## How we make a template

Every template follows six phases:

| Phase | Purpose | Guide |
|---|---|---|
| **1 — Initial environment** | Establish the setting from one main visual reference | [Environment](docs/workflow/01-INITIAL-ENVIRONMENT.md) |
| **2 — Complete and explore** | Add consistent reference views, finish construction and provide exploration/planning tools | [Space and exploration](docs/workflow/02-COMPLETE-AND-EXPLORE.md) |
| **3 — Directed journey** | Turn the owner's floor plan, recordings and captured views into a camera route | [Camera journey](docs/workflow/03-DIRECTED-JOURNEY.md) |
| **4 — Main scenario** | Develop the actions, object interactions, invitation reveal and ending | [Main scenario](docs/workflow/04-MAIN-SCENARIO.md) |
| **5 — Presentation and functions** | Add framing, controls, branding, music, sharing and response options | [Presentation](docs/workflow/05-PRESENTATION-AND-FUNCTIONS.md) |
| **6 — Deployment** | Validate the integrated version, obtain release approval and verify the public experience | [Deployment](docs/workflow/06-DEPLOYMENT.md) |

These phases describe producing **one template**. The accounts/orders/admin platform has its own [engineering roadmap](docs/engineering/PLATFORM-ROADMAP.md).

For an existing-template order, personalise the supported content and configuration. A new action, layout or unsupported prop requires a separate development scope.

## Find your way around

| Folder | Contents |
|---|---|
| [docs/project/](docs/project/README.md) | Current state, open decisions and decision history |
| [docs/product/](docs/product/README.md) | Product requirements, pricing/payment rules and client review/delivery |
| [docs/workflow/](docs/workflow/README.md) | The six production phases |
| [docs/briefs/](docs/briefs/README.md) | Template and client production forms/checklists |
| [docs/engineering/](docs/engineering/README.md) | Platform planning and development lessons |
| [docs/legacy/](docs/legacy/README.md) | Separate recovered reference libraries |
| [docs/archive/](docs/archive/README.md) | Superseded briefs retained for context |

Looking for a renamed file? Use [the path-change record](docs/PATH-CHANGES.json).

For Divali artwork, go directly to the [asset catalogue](docs/legacy/diva-2026/assets/README.md). It groups reference sheets, hand sprites, diyas, sweets, rangoli, shrine parts, models and scene previews.

## Review the Christmas demo

The application has not been merged into `main`. Use a clean, isolated checkout of `experiment/christmas-main-action`; preserve existing local changes and worktrees.

The implementation uses TypeScript, Three.js and Vite, with unit and browser checks. Use the Node version required by that branch's dependencies.

```sh
git clone --branch experiment/christmas-main-action --single-branch https://github.com/sarva-uttam/Project-Enveloped.git project-enveloped-christmas
cd project-enveloped-christmas
npm ci
npm run dev -- --port 5186
```

Open [the local review page](http://127.0.0.1:5186/christmas-action.html).

- Add `?dev=1` for stage jumps and development controls.
- Add `?motion=reduce` for the reduced-motion version.
- Reload or use finale Replay to start again.

Checks available on the implementation branch:

```sh
npm test
npm run typecheck
npm run build:review
```

The review build includes development/demo surfaces. Follow the deployment guide before preparing a public build. A localhost address is not a shareable guest invitation.

The Christmas branch was checked at `e23dcce` on 23 November 2026. Read its review records and the [current-state report](docs/project/CURRENT-STATE.md) for exact evidence and outstanding limitations. Desktop emulation does not establish physical-phone performance.

## Working principles

Creative direction comes from the owner's references, floor plans and review. Keep shared systems reusable while preserving each template's identity.

Separate template version, client configuration, preview approval and release. Passing automated checks does not approve artwork or authorise deployment.

Keep personal guest data, credentials and private media out of general source documentation. A WhatsApp handoff is not proof that a response was sent or stored; built-in response storage remains future work.

Read [CLAUDE.md](CLAUDE.md) before implementation and use the [production brief](docs/briefs/TEMPLATE-PRODUCTION-BRIEF.md) to define new work.

## Project history and licence

This repository was previously named **Big-Project-2026** and is now **Project Enveloped**. Earlier repository names and iteration labels may remain in historical source records.

The existing [MIT licence](LICENSE) applies to the software under its terms. Music, fonts, artwork and client-supplied media require their own appropriate permissions.
