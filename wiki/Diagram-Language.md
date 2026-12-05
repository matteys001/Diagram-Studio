# Diagram language

Every diagram is plain text — easy to version in Git, review in pull requests and hand to Claude. The editor highlights syntax and the canvas redraws as you type.

```text
title: Order platform — Containers
type: container
level: L2
direction: right

API [icon: webhook, color: blue, tech: Node.js]
Orders DB [shape: cylinder]
AWS [color: aws] {
  Worker [icon: cog]
}
API > Orders DB: Reads/writes [SQL]
API --> Worker: OrderPlaced
```

- **Nodes**: `Name [attr: value, …]` — attributes: label, icon, color, shape, desc, tech, w, h.

- **Groups**: `Name [attrs] {` … `}`.

- **Connectors**: `A > B: label` with `>`, `-->`, `..>`, `==>`, `<>`, `-`. Fan-out with commas.

- **Header**: title, description, type, level, style, direction, edges: curved, legend: colour = meaning, status.

If you make a typing mistake the canvas keeps showing the **last valid diagram** and the problem line is highlighted, so nothing jumps around while you type.

Full reference: Help → Syntax reference.

### Types

architecture · context · container · component · block · enterprise · integration · microservices · deployment · network · dfd · erd · sequence · swimlane · bpmn · flowchart · state · vsm · sipoc · capability

### Shapes

card · rect · rounded · cylinder · queue · person · cloud · hexagon · parallelogram · document · folder · note · stadium · component · browser · subprocess · diamond · start · end · timer · message · gateway-x · gateway-plus · gateway-o · process · inventory · factory · text

### Sequence

```text
type: sequence
autonumber: on
actor User
App > API: POST /orders
API --> App: 201 Created
alt valid {
  API > DB: insert
else invalid
  API --> App: 400
}
note over App, API: idempotency key
```

### ERD

```text
type: erd
users {
  id uuid pk
  org_id uuid fk
}
orgs.id < users.org_id: employs   // < one-to-many
// [optional] zero-or-many, [rel: lookup | master-detail]
```

### VSM and SIPOC

```text
type: vsm
Step [shape: process, ct: 45m, co: 10m, uptime: 90%]
Queue [shape: inventory, wait: 3d]

type: sipoc
Suppliers: A; B
Process: Step 1; Step 2
```

Complete reference: [dsl-reference.md](https://github.com/matteys001/Diagram-Studio/blob/main/plugins/diagram-architect/skills/diagram-architect/references/dsl-reference.md)
