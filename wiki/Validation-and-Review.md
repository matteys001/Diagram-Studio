# Validation and review

Checks run on every change and appear in the **Checks** panel and as a badge on its tab. Click a problem to jump to it.

### Fixing common problems

- **“{” is never closed** — add a `}` on its own line at the end of the group.

- **“}” has no matching “{”** — delete the extra brace or add the group line it belongs to.

- **Unlabelled connectors** — select each connector and type what moves (verb + data/protocol).

- **Not connected** — connect the box or delete it; floating boxes confuse readers.

- **No primary key** (ERD) — add `id uuid pk` to the table.

- **Add a title / description / level** — use File → Diagram details.

- **Too many elements** — split into an L1 overview and L2 detail diagrams.
