# Big-Project-2026
## 3DWII — immersive invitations and wishes

A mobile-first browser experience that brings a guest into a 3D setting, guides them through a short journey and reveals a personal letter. The same foundation supports event invitations and simple wishes.

**Current focus:** finish the first Christmas template, document a repeatable production method and prepare it for real-device review and deployment. The working demo is on an experiment branch; it is not a released product.

### The six template phases

| Phase | What we create | Detailed guide |
|---|---|---|
| 1. Initial environment | A first coherent setting from one main reference | [Environment](docs/workflow/01-INITIAL-ENVIRONMENT.md) |
| 2. Complete and explore | Consistent additional views, construction, boundaries and planning tools | [Exploration](docs/workflow/02-COMPLETE-AND-EXPLORE.md) |
| 3. Directed journey | The owner’s route, camera views and guided/manual navigation | [Camera journey](docs/workflow/03-DIRECTED-JOURNEY.md) |
| 4. Main scenario | Object-specific hand actions, magical reveal, reading and ending | [Main action](docs/workflow/04-MAIN-SCENARIO.md) |
| 5. Presentation and functions | Frame, controls, branding, music, sharing and response card | [Presentation](docs/workflow/05-PRESENTATION-AND-FUNCTIONS.md) |
| 6. Deployment | Final checks, owner release decision, deployment and live verification | [Deployment](docs/workflow/06-DEPLOYMENT.md) |

Read [the production workflow](docs/workflow/README.md) for inputs, handoffs, review rules and how to reuse a finished template.

### Where the work lives

| Location | Purpose |
|---|---|
| `main` | Planning baseline and project documentation; application implementation has not been merged here |
| `experiment/christmas-main-action` | Integrated Christmas review demo, including later controls, music and WhatsApp RSVP |
| `experiment/christmas-room-8ref` | Successful multiple-reference environment experiment |
| `experiment/christmas-room-pixel-01` | Earlier one-reference experiment |
| `feature/hand-forearm-component` | Separate reusable hand-and-forearm component work |
| `feature/merry-christmas-visual-refinement` | Separate Christmas visual-refinement work; preserve when integrating |

The remote Christmas head inspected on 23 November 2026 is `e23dcce`. Its presence proves the implementation was pushed, not that visual quality, physical-phone performance or deployment has been approved. See [current state and outstanding work](docs/project/CURRENT-STATE.md).

### Review the Christmas demo

Use an isolated checkout of `experiment/christmas-main-action`, preserving any existing local changes. Install its locked dependencies using the package manager/lockfile in that checkout, then run:

```sh
npm run dev -- --port 5186
```

Open `http://127.0.0.1:5186/christmas-action.html`. Add `?dev=1` for development controls or `?motion=reduce` for the reduced-motion version. Reload or use finale Replay to restart. A localhost address is a local review address, not a public invitation link.

Relevant commands on that implementation branch:

```sh
npm test
npm run typecheck
npm run build:review
```

The ordinary build and the review build have different purposes. Do not publish a development page or assume `main` contains these scripts. Consult the implementation branch’s package file and review records before running browser scripts.

### Find what you need

Start with the **[project handbook and folder guide](docs/README.md)**. It groups the project by task: status, workflow, briefs, product, engineering and reusable libraries.

### Project handbook

- [Current state, evidence and remaining defects](docs/project/CURRENT-STATE.md)
- [Useful foundations recovered from Project-enveloped](docs/legacy/project-enveloped/README.md)
- [Privacy-clean Divali template foundation from Diva-2026](docs/legacy/diva-2026/README.md)
- [Six-phase template production](docs/workflow/README.md)
- [Reusable configuration and client brief](docs/briefs/TEMPLATE-PRODUCTION-BRIEF.md)
- [Product and customer journey](docs/product/PRODUCT-OVERVIEW.md)
- [Platform engineering roadmap](docs/engineering/PLATFORM-ROADMAP.md)
- [Pricing and payments](docs/product/PRICING-AND-PAYMENTS.md)
- [Private review, version approval and delivery](docs/product/CLIENT-REVIEW-AND-DELIVERY.md)
- [Open decisions](docs/project/OPEN-DECISIONS.md)
- [Decision history](docs/project/DECISION-HISTORY.md)
- [Claude implementation instructions](CLAUDE.md)

The six phases describe **making one template**. The wider accounts/orders/admin platform has a separate roadmap. The earlier proposed seven-item customer progress display is also separate; its labels and mapping remain unresolved.

### Working principles

Use the owner’s references and floor plans. Preserve successful work. Keep shared mechanisms separate from template art and client content. Existing-template orders primarily change supported configuration; a new action is explicit development work.

Record requirements, implemented behaviour, measured results and owner approval separately. Passing tests cannot approve artwork. Keep secrets and personal guest information out of Git. Merge and deployment remain explicit owner decisions.

The repository’s existing MIT licence is unchanged. Code licensing does not establish permission to distribute supplied music, artwork, fonts or client media.
