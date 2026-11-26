# Project handbook — start here

Choose what you need below. The current template workflow has six phases. Recovered libraries are references, not released templates.

| I need to… | Open |
|---|---|
| Understand the project and review the Christmas demo | [Repository overview](../README.md) |
| Run or reuse the saved Christmas Magic template | [templates/christmas-magic](../templates/christmas-magic/README.md) |
| See what works, what is pending and known defects | [Current state](project/CURRENT-STATE.md) |
| Follow all six template phases | [Production workflow](workflow/README.md) |
| Start a new template/client brief | [Briefs and checklists](briefs/README.md) |
| Find Divali artwork, hands, scene code or plans | [Divali library](legacy/diva-2026/README.md) |
| Reuse survey, account, payment or stored-response foundations | [Platform reference library](legacy/project-enveloped/README.md) |
| Understand pricing, orders and client review | [Product/business documents](product/README.md) |
| Plan future engineering work | [Engineering documents](engineering/README.md) |
| Find decisions and unresolved questions | [Project records](project/README.md) |
| Find an older document by its former path | [Path changes](PATH-CHANGES.json) |
| Read the old graphics comparison brief | [Historical briefs](archive/README.md) |

## Folder responsibilities

- **project/** — status, decision history and open questions.
- **product/** — product/customer requirements, pricing/payments and client review/release rules.
- **workflow/** — the six phases for producing any template.
- **briefs/** — forms/checklists to fill in for a new template or order.
- **engineering/** — the broader platform roadmap and development lessons.
- **legacy/** — recovered reusable reference libraries with provenance and limitations.
- **archive/** — superseded briefs kept for historical context.

The Christmas application is preserved in `main` as [templates/christmas-magic](../templates/christmas-magic/README.md) (development template; not deployed). Its experiment branches remain for history.

## Naming and maintenance

Each collection has a README with descriptive links. Keep source snapshots inactive as .txt, preserve original source-relative filenames within their labelled implementation version, and use the manifests to trace origins.

Place new artwork in the relevant asset category rather than recreating source-repository nesting. Add a category README entry and update the source manifest when importing or moving assets.

Keep one authoritative copy of each specification. Link to it from indexes rather than copying its requirements into several places. If a path changes, update links and record the move in PATH-CHANGES.json.

## Claude production workflow

Use [Claude workflow setup](engineering/CLAUDE-WORKFLOW-SETUP.md) to run `/start-3DWII`, one owner-reviewed phase at a time.
