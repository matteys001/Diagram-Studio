# Documentation

Diagram Architect helps you design, draw and review technical and business diagrams with Claude. This guide covers the **Claude plugin** and the **Diagram Studio** web app.

**Contents**
1. [Install](#1-install)
2. [Create a diagram with Claude](#2-create-a-diagram-with-claude)
3. [Choose the right diagram type](#3-choose-the-right-diagram-type)
4. [Architecture levels L1–L4](#4-architecture-levels-l1l4)
5. [Diagram Studio](#5-diagram-studio)
6. [The diagram language](#6-the-diagram-language)
7. [Export](#7-export)
8. [Validation and review](#8-validation-and-review)
9. [Troubleshooting and FAQ](#9-troubleshooting-and-faq)

---

## 1. Install

**Claude Code:**

```text
/plugin install diagram-architect --marketplace matteys001/Diagram-Studio
```

**claude.ai (as a skill):**
1. Download the folder `plugins/diagram-architect/skills/diagram-architect` as a zip.
2. Upload it in **Settings → Capabilities → Skills**. Your organization must allow custom skills.

**Diagram Studio:** open `studio/index.html` in a browser, or use it as a Claude artifact. It needs no installation.

## 2. Create a diagram with Claude

Describe what you need in plain language. Include:
- **scope:** the system or process and its boundary
- **audience and level:** for example "L1 for the CIO" or "L3 for the integration team"
- **the elements you know:** systems, actors, data stores, protocols

Examples:
- "Draw an L1 landscape of our Salesforce org with Data Cloud, MuleSoft and SAP."
- "C4 container diagram for this repository."
- "Sequence diagram for OAuth 2.0 PKCE with token refresh."
- "BPMN for purchase-to-pay with CFO approval above 10k."
- "Review this architecture diagram and fix it."

Claude chooses the diagram type and level, applies the notation rules, writes the diagram code and checks it. It then **opens Diagram Studio as an artifact with the diagram loaded**, in Claude apps that support interactive artifacts such as claude.ai. Ask "Open Diagram Studio" to open it empty. Where artifacts aren't available, Claude gives you the code to paste into Diagram Studio, and a Mermaid version on request.

## 3. Choose the right diagram type

| You want to show… | Use |
|---|---|
| Who uses a system and what it depends on | System context (C4 L1) |
| What a system does, before technology | Block / functional |
| Business, application, data and technology alignment | Enterprise (layered) |
| Salesforce clouds and the surrounding systems | Salesforce solution landscape (L1) |
| Deployable apps, services and databases | C4 container (L2) |
| Inside one service | C4 component (L3) |
| APIs, middleware and events | Integration / microservices |
| Where it runs: cloud, regions, VPCs, subnets | Deployment / cloud |
| Routers, firewalls, VLANs | Network topology |
| How data moves; threat modelling | Data flow diagram (DFD) |
| Tables, keys and cardinality | ERD / Salesforce data model |
| The order of calls over time | Sequence |
| Who does what across teams | Swimlane |
| A formal, executable process | BPMN 2.0 |
| Decision logic | Flowchart |
| An entity's lifecycle | State machine |
| Waste and lead time in a flow | Value stream map |
| The scope of a process | SIPOC |
| What the business does, and its maturity | Capability map |

Details and notation rules for each: [diagram-types.md](plugins/diagram-architect/skills/diagram-architect/references/diagram-types.md) and [notation-standards.md](plugins/diagram-architect/skills/diagram-architect/references/notation-standards.md).

## 4. Architecture levels L1–L4

The levels follow the Salesforce Diagrams framework, which is aligned with C4:

| Level | Name | For |
|---|---|---|
| L1 | Big picture | Executives: products and systems, no protocols |
| L2 | Piece of the whole | Architects and leads: containers, integrations, key flows |
| L3 | Process / interaction | Delivery teams: one sequence, process or deployment, with protocols |
| L4 | Double click | Builders: data model or component internals |

## 5. Diagram Studio

Diagram Studio is a visual editor that stays in sync with the diagram code.

**Start:** the welcome screen offers four ways in:
- **Describe it:** AI writes the diagram.
- **Start from a template:** choose one of 23.
- **Blank canvas:** draw it yourself.
- **Import diagram code:** open a file you exported.

**Canvas:**
- **Add a box:** drag from the **Shapes** panel, double-click empty canvas, or press **B**.
- **Connect:** hover a box and drag from one of its round **ports** onto another box. Drag into empty space to create a new, connected box.
- **Rename:** double-click a box or press **Enter**.
- **Select several:** Shift-click, or drag a rectangle on empty canvas.
- **Arrange:** pink alignment guides appear as you drag; align and distribute from the toolbar. **Reset layout** re-arranges everything automatically.
- **Group:** select boxes and press **Ctrl/⌘ G** to draw a boundary, such as a trust zone, VPC or lane.
- **Edit properties:** use the floating toolbar or the **Inspect** panel to set colour, shape, icon and the technology line.

**Views:** **Canvas**, **Split** and **Code**. Press **Ctrl/⌘ K** to open the command palette, or **?** for keyboard shortcuts.

**AI** (when opened as a Claude artifact):
- **Create** writes a new diagram from your description.
- **Modify** changes the open diagram; select boxes first to focus the change.
- **Review** scores the diagram and suggests fixes.
- **Explain** answers questions about the diagram.

Every change is previewed with a summary before it's applied, and Undo restores the previous version.

**Saving:** diagrams save automatically. The indicator next to the title shows where:
- **Saved to your account:** your private Claude storage
- **Saved in this browser:** this browser only

Use the title menu to rename, save as, duplicate, set a status (Draft, In review, Approved, Archived), move to a folder or delete. Download the code as a portable backup.

## 6. The diagram language

```text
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
API --> Customer: Confirmation email
```

**Connectors:**

| Syntax | Meaning |
|---|---|
| `>` | sync call |
| `-->` | async / event |
| `..>` | batch or message flow |
| `==>` | critical path |
| `<>` | two-way |
| `-` | plain line |

The full reference also covers sequence, ERD, VSM and SIPOC syntax: [dsl-reference.md](plugins/diagram-architect/skills/diagram-architect/references/dsl-reference.md).

## 7. Export

| Format | Best for |
|---|---|
| PNG (2×) | Slides, documents, chat |
| SVG | Web pages, Confluence, print |
| draw.io editable SVG | Editing in draw.io; import into Lucidchart; export to Visio (.vsdx) from draw.io |
| Mermaid | GitHub, GitLab, Notion, Confluence |
| Diagram code | Version control; re-import into Diagram Studio |

## 8. Validation and review

Diagram Studio checks every change and shows problems in the **Checks** panel. It looks for:
- missing title, description or level
- unclosed braces
- unlabelled connectors
- unconnected boxes
- ERD tables without a primary key
- BPMN without start or end events

Click a problem to jump to it. **AI Review** adds architecture-level feedback against C4, the Salesforce Diagrams framework and Well-Architected principles.

## 9. Troubleshooting and FAQ

**The app shows an old version.** Close it and reopen it, or do a hard refresh (Ctrl+Shift+R, or ⌘+Shift+R on a Mac).

**The indicator says "Saved in this browser".** Account storage isn't available in this view, so the diagrams live in this browser only. Download the code as a backup.

**AI buttons say "Templates only".** AI features work only when Diagram Studio is opened as a Claude artifact. Elsewhere, Create opens the closest template instead.

**The canvas shows "last valid diagram".** There is a syntax error in the code. Click **Show** to jump to the line.

**Can others see my diagrams?** No. Saved diagrams are private to you. Share them by exporting.

More help: [Support](https://github.com/matteys001/Diagram-Studio/blob/main/SUPPORT.md) · [Privacy Policy](https://github.com/matteys001/Diagram-Studio/blob/main/PRIVACY.md) · [Terms of Service](https://github.com/matteys001/Diagram-Studio/blob/main/TERMS.md)
