# Diagram Studio DSL — complete reference

The DSL is a line-oriented diagram-as-code language, in the same family as Eraser and Mermaid. One line declares one element. Layout, routing, header, legend and lint are automatic. The same text renders in Diagram Studio and in the optional open-source renderer in this project's repository.

## Header (meta) lines — top level only
```
title: Customer 360 — Solution Landscape     // diagram header title
description: One sentence: what, scope, audience
type: architecture        // picks the engine — see Types
level: L1                 // L1–L4 (Salesforce Diagrams / C4)
style: documentation      // documentation | marketecture
direction: right          // right | down | left | up (graph types)
edges: curved             // default orthogonal
spacing: compact          // compact | normal | loose
pack: off                 // stop packing sibling groups into one row
author: …  version: 1.2  date: 2026-12-05  status: draft  audience: CIO
legend: salesforce = Salesforce platform   // colour key lines (repeatable)
legend: off                                // hide legend
autonumber: on                             // sequence only
```

## Types → engine
| type values | engine |
|---|---|
| architecture, context, c4, container, component, block, functional, enterprise, integration, microservices, deployment, cloud, network, dfd, dataflow, capability, flowchart, flow, state, mindmap | layered graph with nested groups |
| swimlane, bpmn | graph with full-width lanes (top-level groups = lanes/pools) |
| sequence | UML sequence |
| erd, er, datamodel | tables with crow's-foot relationships |
| vsm, valuestream | graph + lean timeline ladder |
| sipoc | five-column SIPOC |

## Nodes
```
Name [attr: value, attr: value]
```
- The name is the id. It must be unique, contain no `:` and no spaced operators (` > `, ` - `).
- Attributes:
  - `w` / `h` (minimum width and height in px; set by resizing in Diagram Studio)
  - `label` (display text)
  - `icon`
  - `color`
  - `shape`
  - `desc` / `tech` / `note` (second line)
  - `style: dashed`
  - `rank: n` (force a column)
  - VSM fields: `ct`, `co`, `uptime`, `ops`, `batch`, `fpy`, `shifts`, `takt`, `wait`, `qty`
- Quote values that contain commas: `desc: "Cases, chat, email"`.
- A node used in a connector before it is declared is created automatically. Declare it later, inside a group, to move it there.

**Shapes:** card (default) · rect · rounded · cylinder (database) · queue · person (actor) · cloud · hexagon · parallelogram (io) · document · folder · note · stadium (terminal) · component · browser · subprocess · diamond (decision) · start · end · timer · message · gateway-x · gateway-plus · gateway-o · process (VSM data box) · inventory · factory · text

**Colours:** blue sky green lime red orange amber yellow purple violet pink teal cyan indigo gray slate black brown, or any `#hex`. Brand colours: salesforce aws azure gcp mulesoft tableau slack snowflake databricks kafka sap oracle servicenow workday.

**Icons:** any Lucide name (1,700+, e.g. `database`, `shield-check`, `door-open`, `waypoints`), plus aliases:
- db, cache, queue, kafka, lambda, api, api-gateway, lb, cdn, k8s, s3, data-lake, warehouse
- idp, sso, firewall, waf, vault, crm, erp, payment, monitoring, logs, ci, cd, etl, cmdb, incident, change, problem, knowledge

## Groups (boundaries, layers, lanes, pools)
```
AWS eu-west-1 [color: aws, icon: cloud, style: dashed] {
  Production VPC [color: green] {
    App [icon: server]
  }
}
```
- Groups nest to any depth.
- Sibling groups whose members sit in different layout columns are packed side by side automatically, which gives layered rows such as business → application → data → technology.
- In `swimlane` and `bpmn`, top-level groups become full-width lanes and nested groups become lanes inside a pool.
- A connector may target a group by name.

## Connectors
| Syntax | Meaning | Drawn as |
|---|---|---|
| `A > B` | sync call / flow | solid arrow |
| `A --> B` | async / event | dashed arrow |
| `A ..> B` | batch, replication, BPMN message flow | dotted arrow |
| `A ==> B` | critical path / VSM push | thick arrow |
| `A <> B` / `A <-> B` | two-way | arrows both ends |
| `A < B` | reverse | arrow at A |
| `A - B` / `A -- B` | association | plain / dashed line |
| `A > B, C` | fan-out | one line, many edges |
| `A > B > C` | chain | label applies to last hop |

Add a label with `: text` and attributes with `[color: red, thick, norank]` at the end. `norank` stops the edge from affecting the layout columns, which suits control or information flows.

## Sequence
```
type: sequence
autonumber: on
actor Customer [icon: user]
database Orders DB
Web > API: POST /orders
API --> Web: 201 Created
alt card valid {
  API > PSP: authorise
else declined
  API --> Web: 402
}
loop every 30s { … }       opt / par / critical / break / group
note over Web, API: idempotency key required
note right of API: text
activate API … deactivate API
```

## ERD
```
type: erd
orders [icon: shopping-cart, color: blue] {
  id uuid pk
  customer_id uuid fk
  email text unique required
}
customers.id < orders.customer_id: places
orders.id < payments.order_id [optional]: paid by
Account.Id < Contact.AccountId [rel: lookup]
Parent.Id < Child.Parent__c [rel: master-detail]
```
Field flags: `pk fk unique required notnull`.

## SIPOC
```
type: sipoc
Suppliers: A; B
Inputs: …
Process: Step 1; Step 2; …
Outputs: …
Customers: …
```

## Positions
Positions dragged in Diagram Studio are stored with the saved diagram, not in the DSL, so the code stays clean and portable. Rendering the DSL anywhere else (Mermaid, draw.io, the open-source renderer) uses the automatic layout.

## Lint rules (built in)
The linter flags:
- a missing title or description
- a missing level on architecture types
- more than 40 elements
- unlabelled connectors (graph types)
- isolated nodes
- ERD entities without a PK
- BPMN or swimlane without start or end events
- unclosed or unmatched braces (reported with line numbers)
- an unknown `type:` value
