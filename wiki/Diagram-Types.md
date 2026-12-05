# Diagram types

## Which diagram should I use?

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

Details and notation rules for each: [diagram-types.md](https://github.com/matteys001/Diagram-Studio/blob/main/plugins/diagram-architect/skills/diagram-architect/references/diagram-types.md) and [notation-standards.md](https://github.com/matteys001/Diagram-Studio/blob/main/plugins/diagram-architect/skills/diagram-architect/references/notation-standards.md).

## Notation rules by type
Read the section for the diagram type you are drawing. Each section says what the notation requires and what reviewers check.

### 1. Salesforce Diagrams framework (architect.salesforce.com)

The framework is C4-aligned and abstraction-first. It defines diagram **styles**, **levels** and a **kit of parts**.

**Styles**
- *Marketecture*: conveys concepts and direction. Simplified shapes and few labels. For executives and pitches.
- *Documentation & Implementation*: conveys technical detail. Precise labels, protocols and objects. For delivery teams. This is the default style.

**Levels**
| Level | Name | Scope | Typical content |
|---|---|---|---|
| L1 | The big picture | System landscape / solution overview | Clouds, products, enterprise systems, channels |
| L2 | Piece of the whole | One subset of the landscape | Containers, integrations, key flows, data domains |
| L3 | Process / interaction view | One process or scenario | Sequence, swimlane, BPMN, deployment, data flow |
| L4 | The double click | Exact detail | Data model (objects, fields, relationships), component internals |

**Kit of parts**
- **Header**: title, short description of content, scope and purpose; level, style, version, author, date. The Studio DSL renders this from `title / description / level / style / version / author / date`.
- **Cards**: icon + product/system name + one-line purpose (`desc:` or `tech:`).
- **Groupings / containers**: Salesforce platform vs external systems, trust boundaries, orgs, clouds.
- **Connectors**: solid = synchronous, dashed = asynchronous/event, dotted = batch/replication. Every connector is labelled.
- **Legend / key**: explains every colour and line style. Auto-generated from usage plus `legend:` lines.
- **Data model notation (L4)**: standard objects vs custom objects (`__c`). Master-detail is a heavy solid line and lookup is a dashed line. Crow's foot shows cardinality, and external IDs are marked.

### 2. C4 model (Simon Brown)
- **Context (L1)**: one software system in scope, with its people and external systems. No technology.
- **Container (L2)**: separately deployable or runnable units: apps, services, databases, queues. Each carries a technology (`tech:`).
- **Component (L3)**: the components inside one container, with their responsibilities.
- **Code (L4)**: rarely drawn by hand. Use UML class or ERD instead.
- Relationship labels read as "verb [protocol]", for example "Reads/writes [JDBC]".
- Supplementary diagrams are deployment, dynamic (sequence) and system landscape.

### 3. ArchiMate-style enterprise layering
Business (yellow) → Application (blue) → Data/Information (purple) → Technology (green). Layers connect with *serves*, *realises* or *uses*. Keep the same colours across the whole pack.

### 4. UML sequence
- Participants sit across the top. `actor` draws a stick figure; `database` and `queue` draw stores.
- Synchronous requests use a solid line with a filled head. Replies and async calls use a dashed line with an open head.
- Combined fragments: `alt`/`else` for branches, `opt` for optional, `loop`, `par`, `critical` and `break`. Guards go in brackets.
- Use `note over A, B:` for constraints, and `activate` / `deactivate` for focus of control.
- Number messages (`autonumber: on`) whenever the diagram will be discussed in a review.

### 5. ERD (crow's foot)
- `<` one-to-many, `>` many-to-one, `-` one-to-one, `<>` many-to-many. Add `[optional]` for the zero-or-many variants.
- Every entity has a PK. FKs are marked. Unique fields are marked ◆ and required fields are marked *.
- Relationship names are verbs ("places", "contains").
- Split views by subject area and keep each to 6–12 entities.

### 6. BPMN 2.0 (core subset)
- **Pools** are participants or organisations and **lanes** are roles. Both are top-level groups and may nest one level.
- **Events**: start (thin circle), end (thick circle), message, timer.
- **Activities**: task (rounded), subprocess (rounded with [+]).
- **Gateways**: exclusive `gateway-x`, parallel `gateway-plus`, inclusive `gateway-o`. Every diverging gateway needs a matching converging one, or explicit ends.
- **Flows**: sequence flow is solid and stays within a pool. Message flow is dotted (`..>`) and only crosses pools.
- Name tasks verb + object. Label gateways as questions and their outgoing flows as answers.

### 7. Swimlane (cross-functional flowchart)
- Lanes are roles, teams or systems. Flow runs left to right.
- Every hand-off crosses a lane line, which shows the cost of the hand-off.
- Use decisions with labelled exits and explicit start and end.

### 8. Data flow diagram (Yourdon/DeMarco, also used for STRIDE threat models)
- **External entity**: rect. **Process**: numbered rounded/stadium shape ("1.0 Capture"). **Data store**: cylinder.
- Data moves only through processes, never store to store or entity to entity.
- Label every flow with the data it carries, not with an action.
- **Trust boundaries**: dashed red groups. Each flow that crosses one is a threat-model candidate (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege).

### 9. Deployment / cloud
- Nest provider → account/subscription → region → VPC/VNet → subnet (public / private / data) → service.
- Show AZ redundancy explicitly when the diagram claims HA.
- Security controls (WAF, KMS, IAM, private endpoints) sit on the path they protect.
- Label ports and protocols on edges ("443 TLS", "5432").
- Use brand colours (`aws`, `azure`, `gcp`) for managed services and neutral colours for your own workloads.

### 10. Network topology
- Draw top-down: internet → edge → DMZ → core → distribution → access.
- Firewalls sit on zone boundaries. Label links with speed and VLAN.
- Use HA pairs and LACP (`<>`) where they exist.

### 11. Value stream map (lean)
- Supplier on the left, customer on the right, production control at the top.
- Each process box carries C/T, C/O, uptime, operators and FPY. Inventory triangles carry wait time and quantity.
- Material/push flow uses `==>` and information flow uses `-->`.
- The timeline ladder shows waiting time (up) vs value-adding time (down). Lead time, value-add and **PCE = VA ÷ lead time** are computed automatically.

### 12. SIPOC
Suppliers → Inputs → Process (5–7 steps, verb + noun) → Outputs → Customers. Fill Outputs and Customers first, then work backwards. Every input needs a supplier.

### 13. Capability map
Capabilities are nouns ("Case Management"), never processes or systems. Use two levels maximum. Colour = maturity, heat or investment, and a legend is mandatory. No arrows.

### 14. State machine
States are nouns or adjectives. Transitions are labelled `event [guard] / action`. There is one start and explicit terminal states, and no orphan states.

See also: [[Templates]] · [[Architecture Levels]]
