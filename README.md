# Diagram Architect

**Design, render and review any technical or business diagram with Claude, as diagram-as-code.**

Diagram Architect is a Claude plugin. It has two parts:

- A **skill** that teaches Claude to design correct, readable diagrams. It covers the right diagram type for each question, notation rules, Salesforce Diagrams levels (L1–L4) and an architecture review checklist.
- **Diagram Studio**, a browser app for creating and editing those diagrams visually.

![Diagram Studio](docs/screenshot.png)

## What it can draw

| Category | Diagram types |
|---|---|
| Architecture | System context (C4 L1), block / functional, enterprise (layered), Salesforce solution landscape, capability map |
| Software | C4 container and component, application architecture, integration / API-led, event-driven microservices, sequence, state machine |
| Infrastructure | Deployment / cloud (AWS, Azure, GCP), network topology |
| Data | Data flow (DFD / STRIDE), ERD (crow's foot), Salesforce data model (lookup vs master-detail) |
| Process & business | Swimlane, BPMN 2.0, flowchart, ITSM major incident, value stream map (with lead time and process cycle efficiency), SIPOC |

The skill ships 23 ready templates, one or more per type, at low, medium and complex detail.

**Exports:**
- PNG and SVG
- draw.io / diagrams.net (also imports into Lucidchart; draw.io can save it as .vsdx for Microsoft Visio)
- Mermaid
- The diagram code itself

## Install

### From this repository (Claude Code)

```bash
claude plugin marketplace add matteys001/Diagram-Studio
claude plugin install diagram-architect@matteylabs
```

Or inside a Claude Code session:

```
/plugin install diagram-architect --marketplace matteys001/Diagram-Studio
```

### As a skill on claude.ai

Download `plugins/diagram-architect/skills/diagram-architect` as a zip and upload it under **Settings → Capabilities → Skills**. Your organization must allow custom skills.

## Use it

Ask Claude for a diagram in plain language. For example:

- "Draw an L1 landscape of our Salesforce org with Data Cloud, MuleSoft and SAP."
- "C4 container diagram for this repository."
- "Sequence diagram for OAuth 2.0 PKCE with token refresh."
- "BPMN for purchase-to-pay with CFO approval above 10k."
- "Review this architecture diagram and fix it."

Claude picks the diagram type and level, writes and validates the diagram code, then **opens Diagram Studio as an artifact with the diagram loaded**, in Claude apps that support interactive artifacts. Say "Open Diagram Studio" to open it empty.

### Command-line renderer (optional, outside the plugin)

`tools/renderer/` renders diagram code to SVG, PNG, draw.io and Mermaid files, and validates it. It needs Node.js 18 or later; see [tools/renderer/README.md](tools/renderer/README.md). The plugin itself contains no code.

## Diagram Studio (web app)

`studio/` holds a self-contained web app. Open `studio/index.html` in a browser, or host the folder on any static host such as GitHub Pages.

- **Canvas:** drag and drop, connection ports, smart alignment guides, snapping, multi-select, copy and paste, group and ungroup, resize, minimap
- **Views:** Canvas, Split and Code, all kept in sync
- **Code:** syntax-highlighted editor with line-numbered validation
- **Library:** 80+ components
- **Diagrams:** autosave, My Diagrams with folders, stars and status (Draft → In review → Approved → Archived)
- **Help:** contextual help, a guided tour and a command palette (Ctrl/⌘ K)
- **AI Create, Modify, Review and Explain**, with a preview before any change is applied. These run when the app is opened as a Claude artifact. Elsewhere, the app falls back to templates and saves diagrams in the browser.

## The diagram language in 30 seconds

```
title: Order platform — Containers
description: What this shows and for whom
type: container
level: L2
direction: right

Customer [shape: person, icon: user]
AWS [color: aws, icon: cloud] {
  API [icon: webhook, tech: Node.js]
  Orders DB [shape: cylinder, tech: PostgreSQL]
}
Customer > API: Places order [HTTPS]
API > Orders DB: Reads/writes [SQL]
API --> Customer: Order confirmed email
```

Full reference: [`dsl-reference.md`](plugins/diagram-architect/skills/diagram-architect/references/dsl-reference.md).

## Repository layout

```
.claude-plugin/marketplace.json     lets people install from this repo
plugins/diagram-architect/          THE PLUGIN (submit this folder to Anthropic)
  .claude-plugin/plugin.json, icon.png
  README.md, LICENSE
  skills/diagram-architect/
    SKILL.md                        the skill Claude loads
    references/                     diagram types and 23 templates, notation, layout, exports
    assets/diagram-studio.html      Diagram Studio, bundled for the skill to open
studio/                             Diagram Studio web app (HTML/JS)
tools/renderer/                     optional command-line renderer (Node.js)
tools/build-studio/                 rebuilds the bundled diagram-studio.html from studio/
docs/                               screenshots
```

The plugin folder holds Markdown, JSON, images and one self-contained HTML page (Diagram Studio), within the directory's 500 KiB limit. The web app's source files and the renderer live outside it.

## Governance

The skill produces diagrams. It reads only what you give it or what you already have access to, and it never changes systems. Treat diagrams used for decisions, compliance evidence or threat models as drafts until an accountable architect approves them.

## Documentation, support and policies

- [Wiki](https://github.com/matteys001/Diagram-Studio/wiki): full user guide (source in [`wiki/`](wiki/Home.md))
- [Documentation](DOCUMENTATION.md)
- [Support](SUPPORT.md): sumit@matteys.com · sumitmattey2026@gmail.com
- [Privacy Policy](PRIVACY.md)
- [Terms of Service](TERMS.md)

## Credits and licence

MIT © Sumit Mattey. Icons by [Lucide](https://lucide.dev) (ISC licence); see [NOTICE](NOTICE). The diagram levels follow the Salesforce Diagrams framework and the C4 model. This project is not affiliated with Salesforce, Lucid, Microsoft, Miro or draw.io.
