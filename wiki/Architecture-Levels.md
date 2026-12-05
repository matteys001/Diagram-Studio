# Architecture levels (L1–L4)

Levels come from the Salesforce Diagrams framework (aligned with C4). Set them with `level:` in the code, or via File → Diagram details.

- **L1 · Big picture** — landscape for executives. Products and systems, no protocols.

- **L2 · Piece of the whole** — containers, integrations and key flows for architects and leads.

- **L3 · Process / interaction** — one sequence, process or deployment with protocols.

- **L4 · Double click** — data model or component internals.

AI can change the level for you: ask “Create an L3 view of the Payments area from this L2”.

## Salesforce diagrams

Fastest route: Templates → *Salesforce solution landscape (L1)*, then edit. Or describe it in the AI bar, e.g. “L1 landscape: Sales and Service Cloud, Data Cloud and Agentforce, integrated with SAP via MuleSoft”.

- Use `color: salesforce` for Salesforce products and `color: gray` for external systems, plus `legend:` lines.

- Cards follow the Salesforce kit of parts: icon + name + one-line purpose (desc:).

- For data models use type: erd with `[rel: lookup]` (dashed) and `[rel: master-detail]` (heavy solid).
