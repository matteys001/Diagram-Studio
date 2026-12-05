# Diagram type catalogue

One section per diagram type: when to use it, audience, Salesforce level, notation rules, and a working template (also in assets/templates/<id>.dsl).

| Type | Category | Level | Complexity | Template |
|---|---|---|---|---|
| System context (C4 L1) | Architecture | L1 | Low | assets/templates/system-context.dsl |
| Block / functional diagram | Architecture | L1 | Low | assets/templates/block-functional.dsl |
| Salesforce solution landscape (L1) | Architecture | L1 | Medium | assets/templates/salesforce-l1.dsl |
| Enterprise architecture (layered) | Architecture | L1 | Complex | assets/templates/enterprise.dsl |
| Container diagram (C4 L2) | Software | L2 | Medium | assets/templates/c4-container.dsl |
| Component diagram (C4 L3) | Software | L3 | Medium | assets/templates/c4-component.dsl |
| Application / software architecture | Software | L2 | Medium | assets/templates/application.dsl |
| Integration / microservices | Software | L2 | Complex | assets/templates/integration.dsl |
| Deployment / cloud infrastructure | Infrastructure | L3 | Complex | assets/templates/deployment.dsl |
| Network topology | Infrastructure | L3 | Medium | assets/templates/network.dsl |
| Data flow diagram (DFD) | Data | L2 | Medium | assets/templates/dfd.dsl |
| Entity relationship diagram | Data | L4 | Medium | assets/templates/erd.dsl |
| Salesforce data model (L4) | Data | L4 | Medium | assets/templates/sf-data-model.dsl |
| Sequence diagram | Software | L3 | Medium | assets/templates/sequence.dsl |
| Swimlane (cross-functional) flow | Process | L3 | Medium | assets/templates/swimlane.dsl |
| BPMN 2.0 process | Process | L3 | Complex | assets/templates/bpmn.dsl |
| Flowchart / decision logic | Process | L3 | Low | assets/templates/flowchart.dsl |
| Value stream map | Business | L2 | Complex | assets/templates/vsm.dsl |
| SIPOC | Business | L1 | Low | assets/templates/sipoc.dsl |
| Business capability map | Business | L1 | Medium | assets/templates/capability-map.dsl |
| Event-driven microservices | Software | L2 | Complex | assets/templates/microservices-events.dsl |
| State machine | Software | L4 | Low | assets/templates/state.dsl |
| ITSM major incident flow | Process | L3 | Complex | assets/templates/itsm-major-incident.dsl |

## System context (C4 L1)

- **Use when:** Show one system in its world: who uses it and which external systems it depends on. First diagram of any architecture pack.
- **Audience:** Executives, product owners, new joiners
- **Default level:** L1 · **Complexity:** Low
- **Rules:**
  - One system in the centre, people on the left, external systems on the right
  - No technology inside the system box at this level
  - Label every line with the purpose of the interaction
  - Keep it under ~12 elements

```dsl
title: Customer Onboarding Platform — System Context
description: How customers, staff and partner systems interact with the onboarding platform.
type: context
level: L1
style: documentation
direction: right
legend: blue = System in scope
legend: gray = External system

Customer [shape: person, icon: user, desc: Applies for an account]
Onboarding Agent [shape: person, icon: user-cog, desc: Reviews applications]
Onboarding Platform [icon: layers, color: blue, desc: Captures and decisions applications]
Identity Verification [icon: fingerprint, color: gray, desc: KYC provider]
Core Banking [icon: landmark, color: gray, desc: System of record]
Email Service [icon: mail, color: gray]

Customer > Onboarding Platform: Submits application
Onboarding Agent > Onboarding Platform: Reviews and approves
Onboarding Platform > Identity Verification: Verifies identity
Onboarding Platform > Core Banking: Opens account
Onboarding Platform --> Email Service: Sends status updates
```

## Block / functional diagram

- **Use when:** Explain what a system does as functional blocks before any technology choice.
- **Audience:** Business analysts, product managers, architects
- **Default level:** L1 · **Complexity:** Low
- **Rules:**
  - Blocks are capabilities (verbs/nouns), not products
  - Group blocks by layer: experience, process, data
  - Arrows show dependency or flow of control

```dsl
title: Field Service Management — Functional Blocks
description: Capabilities the solution must provide, grouped by layer.
type: block
direction: down

Experience [color: indigo] {
  Customer Portal [icon: app-window]
  Technician Mobile App [icon: smartphone]
  Dispatcher Console [icon: monitor]
}
Process [color: teal] {
  Work Order Management [icon: clipboard-list]
  Scheduling & Optimisation [icon: calendar-clock]
  Parts & Inventory [icon: package]
}
Data [color: gray] {
  Asset Registry [icon: database, shape: cylinder]
  Service History [icon: database, shape: cylinder]
}
Customer Portal > Work Order Management: Request service
Dispatcher Console > Scheduling & Optimisation: Assign jobs
Technician Mobile App > Work Order Management: Update status
Scheduling & Optimisation > Parts & Inventory: Reserve parts
Work Order Management > Asset Registry
Work Order Management > Service History
```

## Salesforce solution landscape (L1)

- **Use when:** Salesforce “Big Picture” view: clouds, platform services and surrounding enterprise systems, following the Salesforce Diagrams framework.
- **Audience:** CIO, enterprise architects, programme leadership
- **Default level:** L1 · **Complexity:** Medium
- **Rules:**
  - Header with title, description, level, style
  - Cards: product icon + name + one-line purpose
  - Group by Salesforce vs external; solid = sync, dashed = async
  - Avoid org-level detail (objects, flows) at L1

```dsl
title: Customer 360 — Solution Landscape
description: Salesforce clouds, Data Cloud and MuleSoft connecting enterprise systems for a single view of the customer.
type: architecture
level: L1
style: documentation
author: Enterprise Architecture
version: 1.2
direction: right
legend: salesforce = Salesforce platform
legend: gray = Enterprise system

Channels [color: indigo, icon: globe] {
  Web & Mobile [icon: app-window]
  Contact Centre [icon: headphones]
}
Salesforce Platform [color: salesforce, icon: cloud] {
  Experience Cloud [icon: users, color: salesforce, desc: Customer portal]
  Sales Cloud [icon: handshake, color: salesforce, desc: Leads, opportunities]
  Service Cloud [icon: life-buoy, color: salesforce, desc: Cases, omni-channel]
  Agentforce [icon: bot, color: salesforce, desc: AI agents]
  Data Cloud [icon: database-zap, color: salesforce, desc: Unified profiles]
}
MuleSoft Anypoint [icon: cable, color: mulesoft, desc: API-led integration]
Enterprise Systems [color: gray, icon: building-2] {
  ERP [icon: building-2, color: gray, desc: SAP S/4HANA]
  Billing [icon: receipt, color: gray]
  Data Lake [icon: waves, color: gray, desc: Snowflake]
}
Web & Mobile > Experience Cloud: Self-service
Contact Centre > Service Cloud: Agent desktop
Experience Cloud > Agentforce: Conversational help
Service Cloud > Data Cloud: Customer context
Sales Cloud > MuleSoft Anypoint: Orders and quotes
MuleSoft Anypoint > ERP: Orders
MuleSoft Anypoint > Billing: Invoices
Data Cloud ..> Data Lake: Zero-copy share
```

## Enterprise architecture (layered)

- **Use when:** Show business, application, data and technology layers and how they align — ArchiMate-style layering.
- **Audience:** CIO, EA board, strategy teams
- **Default level:** L1 · **Complexity:** Complex
- **Rules:**
  - Layers top to bottom: business → application → data → technology
  - Use the same colour per layer throughout the pack
  - Connect layers with “realises / serves / uses” verbs
  - Keep each layer to 4–7 elements

```dsl
title: Retail Bank — Enterprise Architecture Overview
description: Alignment of business capabilities, applications, data and technology platforms.
type: enterprise
level: L1
style: marketecture
direction: down
legend: yellow = Business layer
legend: blue = Application layer
legend: purple = Data layer
legend: green = Technology layer

Business [color: yellow, icon: briefcase] {
  Customer Acquisition [icon: target, color: yellow]
  Lending [icon: landmark, color: yellow]
  Payments [icon: credit-card, color: yellow]
  Risk & Compliance [icon: scale, color: yellow]
}
Applications [color: blue, icon: app-window] {
  CRM [icon: contact, color: blue, desc: Salesforce]
  Loan Origination [icon: file-text, color: blue]
  Payments Hub [icon: arrow-left-right, color: blue]
  Risk Engine [icon: gauge, color: blue]
}
Data [color: purple, icon: database] {
  Customer Master [shape: cylinder, color: purple]
  Transaction Store [shape: cylinder, color: purple]
  Analytics Platform [icon: chart-line, color: purple]
}
Technology [color: green, icon: server] {
  Public Cloud [icon: cloud, color: green, desc: AWS]
  Integration Platform [icon: cable, color: green]
  Identity [icon: fingerprint, color: green]
}
Customer Acquisition > CRM: served by
Lending > Loan Origination: served by
Payments > Payments Hub: served by
Risk & Compliance > Risk Engine: served by
CRM > Customer Master
Loan Origination > Transaction Store
Payments Hub > Transaction Store
Risk Engine > Analytics Platform
Customer Master > Public Cloud
Analytics Platform > Public Cloud
Payments Hub > Integration Platform
CRM > Identity
```

## Container diagram (C4 L2)

- **Use when:** Zoom into one system: deployable units (apps, services, databases) and how they talk.
- **Audience:** Architects, tech leads, developers, ops
- **Default level:** L2 · **Complexity:** Medium
- **Rules:**
  - Each box = separately deployable/runnable unit
  - Show technology on every container (tech:)
  - Label lines with protocol + intent: “Reads/writes [JDBC]”
  - System boundary as a group

```dsl
title: Internet Banking — Containers
description: Deployable containers of the internet banking system and their interactions.
type: container
level: L2
direction: right

Customer [shape: person, icon: user]
Internet Banking [color: blue, icon: shield-check] {
  Single-Page App [shape: browser, icon: app-window, tech: React]
  Mobile App [icon: smartphone, tech: Swift / Kotlin]
  API Gateway [icon: door-open, tech: Kong]
  Accounts Service [icon: server-cog, tech: Java / Spring]
  Payments Service [icon: server-cog, tech: Go]
  Event Bus [shape: queue, icon: waypoints, tech: Kafka]
  Accounts DB [shape: cylinder, icon: database, tech: PostgreSQL]
}
Mainframe [icon: server, color: gray, desc: Core banking]
Customer > Single-Page App: Uses [HTTPS]
Customer > Mobile App: Uses
Single-Page App > API Gateway: JSON [HTTPS]
Mobile App > API Gateway: JSON [HTTPS]
API Gateway > Accounts Service: /accounts
API Gateway > Payments Service: /payments
Accounts Service > Accounts DB: Reads/writes [JDBC]
Payments Service --> Event Bus: PaymentCreated
Event Bus --> Accounts Service: Update balance
Payments Service > Mainframe: Post transaction [MQ]
```

## Component diagram (C4 L3)

- **Use when:** Inside one container: components/modules, their responsibilities and dependencies.
- **Audience:** Developers, tech leads
- **Default level:** L3 · **Complexity:** Medium
- **Rules:**
  - One container per diagram
  - Components = controllers, services, repositories, adapters
  - Show the dependency direction (who calls whom)
  - Mark external containers at the edges

```dsl
title: Payments Service — Components
description: Internal structure of the payments service (hexagonal architecture).
type: component
level: L3
direction: right

API Gateway [icon: door-open, color: gray]
Payments Service [color: blue] {
  Payments Controller [shape: component, tech: REST controller]
  Payment Orchestrator [shape: component, tech: Domain service]
  Fraud Check Adapter [shape: component, tech: HTTP client]
  Ledger Adapter [shape: component, tech: MQ client]
  Payment Repository [shape: component, tech: JPA]
  Outbox Publisher [shape: component, tech: Transactional outbox]
}
Fraud Engine [icon: shield, color: gray]
Mainframe [icon: server, color: gray]
Payments DB [shape: cylinder, color: gray]
Kafka [shape: queue, icon: waypoints, color: gray]
API Gateway > Payments Controller: POST /payments
Payments Controller > Payment Orchestrator
Payment Orchestrator > Fraud Check Adapter: score()
Payment Orchestrator > Ledger Adapter: post()
Payment Orchestrator > Payment Repository: save()
Payment Repository > Outbox Publisher
Fraud Check Adapter > Fraud Engine: HTTPS
Ledger Adapter > Mainframe: MQ
Payment Repository > Payments DB: SQL
Outbox Publisher --> Kafka: PaymentCreated
```

## Application / software architecture

- **Use when:** Describe an application’s tiers: presentation, business logic, data and supporting services.
- **Audience:** Developers, solution architects, QA
- **Default level:** L2 · **Complexity:** Medium
- **Rules:**
  - Left-to-right or top-down tiers
  - Separate cross-cutting services (auth, logging) in their own group
  - Mark sync vs async clearly

```dsl
title: Claims Portal — Application Architecture
description: Three-tier web application with supporting cloud services.
type: architecture
level: L2
direction: right

Presentation [color: indigo] {
  Web UI [shape: browser, icon: app-window, tech: Next.js]
  Admin UI [shape: browser, icon: layout-dashboard, tech: React]
}
Business Logic [color: blue] {
  Claims API [icon: server-cog, tech: Node.js]
  Rules Engine [icon: gavel, tech: Drools]
  Document Service [icon: file-text, tech: Python]
  Worker [icon: cog, tech: Celery]
}
Data [color: purple] {
  Claims DB [shape: cylinder, tech: PostgreSQL]
  Cache [shape: cylinder, icon: database-zap, tech: Redis]
  Document Store [icon: archive, tech: S3]
}
Cross-cutting [color: gray] {
  Identity Provider [icon: fingerprint, tech: Okta]
  Observability [icon: activity, tech: Datadog]
}
Web UI > Claims API: REST
Admin UI > Claims API: REST
Web UI > Identity Provider: OIDC login
Claims API > Rules Engine: Evaluate claim
Claims API > Claims DB: SQL
Claims API > Cache: Session/cache
Claims API --> Worker: Queue OCR job
Worker > Document Service: Extract
Document Service > Document Store: Store files
Claims API ..> Observability: Traces & logs
```

## Integration / microservices

- **Use when:** API-led connectivity or event-driven microservices: system, process and experience APIs, events, and consumers.
- **Audience:** Integration architects, developers, platform teams
- **Default level:** L2 · **Complexity:** Complex
- **Rules:**
  - Use API-led layers: experience → process → system
  - Show the event backbone as a queue shape
  - Dashed = async events; label with event names
  - Mark idempotency/retry notes on critical flows

```dsl
title: Order-to-Cash — Integration Architecture
description: API-led connectivity on MuleSoft with event-driven fulfilment.
type: integration
level: L2
direction: right
legend: mulesoft = MuleSoft API layer

Consumers [color: indigo] {
  Commerce Site [shape: browser, icon: shopping-cart]
  Sales Cloud [icon: cloud, color: salesforce]
}
Experience APIs [color: mulesoft] {
  Web Order API [shape: hexagon, color: mulesoft]
  Partner Order API [shape: hexagon, color: mulesoft]
}
Process APIs [color: mulesoft] {
  Order Orchestration [shape: hexagon, color: mulesoft]
  Pricing API [shape: hexagon, color: mulesoft]
}
System APIs [color: mulesoft] {
  SAP Orders SAPI [shape: hexagon, color: mulesoft]
  Inventory SAPI [shape: hexagon, color: mulesoft]
  Customer SAPI [shape: hexagon, color: mulesoft]
}
Order Events [shape: queue, icon: waypoints, tech: Anypoint MQ]
Backends [color: gray] {
  SAP S/4HANA [icon: building-2, color: sap]
  Warehouse WMS [icon: warehouse]
  Salesforce Org [icon: cloud, color: salesforce]
}
Commerce Site > Web Order API: POST /orders
Sales Cloud > Partner Order API: Quote to order
Web Order API > Order Orchestration
Partner Order API > Order Orchestration
Order Orchestration > Pricing API: Price & tax
Order Orchestration > SAP Orders SAPI: Create order
Order Orchestration > Customer SAPI: Resolve account
Order Orchestration --> Order Events: OrderCreated
Order Events --> Inventory SAPI: Reserve stock
SAP Orders SAPI > SAP S/4HANA: BAPI/IDoc
Inventory SAPI > Warehouse WMS: REST
Customer SAPI > Salesforce Org: REST
```

## Deployment / cloud infrastructure

- **Use when:** Where software runs: cloud accounts, regions, VPCs, subnets, availability zones and managed services.
- **Audience:** Cloud architects, DevOps, security, SRE
- **Default level:** L3 · **Complexity:** Complex
- **Rules:**
  - Nest: cloud → region → VPC → subnet
  - Public vs private subnets clearly separated
  - Show replicas/AZs for HA claims
  - Put security controls (WAF, KMS) on the path they protect

```dsl
title: Claims Portal — AWS Deployment
description: Multi-AZ production deployment in eu-west-1.
type: deployment
level: L3
direction: right
legend: aws = AWS managed service

Users [shape: person, icon: users]
Edge [color: aws] {
  CloudFront [icon: globe, color: aws, tech: CDN]
  WAF [icon: shield, color: aws]
}
AWS eu-west-1 [color: aws, icon: cloud] {
  Production VPC [color: green, icon: network] {
    Public Subnets [color: gray] {
      Application Load Balancer [icon: split, color: aws]
    }
    Private Subnets [color: blue] {
      EKS Cluster [icon: container, color: aws, tech: 6 nodes across 3 AZs]
      Worker Pods [icon: box, tech: HPA 2–20]
    }
    Data Subnets [color: purple] {
      Aurora PostgreSQL [shape: cylinder, color: aws, tech: Multi-AZ]
      ElastiCache Redis [shape: cylinder, icon: database-zap, color: aws]
    }
  }
  S3 Documents [icon: archive, color: aws, tech: SSE-KMS]
  Secrets Manager [icon: key, color: aws]
}
Users > CloudFront: HTTPS
CloudFront > WAF
WAF > Application Load Balancer: HTTPS 443
Application Load Balancer > EKS Cluster: HTTP 8080
EKS Cluster > Aurora PostgreSQL: 5432 TLS
EKS Cluster > ElastiCache Redis: 6379
EKS Cluster --> Worker Pods: Jobs
Worker Pods > S3 Documents: PutObject
EKS Cluster ..> Secrets Manager: Fetch secrets
```

## Network topology

- **Use when:** Physical or logical network: sites, routers, firewalls, switches, VLANs and links.
- **Audience:** Network engineers, security, infrastructure
- **Default level:** L3 · **Complexity:** Medium
- **Rules:**
  - Top-down from internet to access layer
  - Firewalls sit on zone boundaries
  - Label links with bandwidth/VLAN
  - Group by site or security zone

```dsl
title: HQ Campus Network — Logical Topology
description: Internet edge, DMZ, core and access layers with VLAN segmentation.
type: network
level: L3
direction: down

Internet [shape: cloud, color: gray]
Edge [color: red] {
  ISP Router A [icon: router]
  ISP Router B [icon: router]
  Edge Firewall Cluster [icon: brick-wall, color: red, tech: HA pair]
}
DMZ [color: orange] {
  Reverse Proxy [icon: server]
  VPN Concentrator [icon: lock]
}
Core [color: blue] {
  Core Switch 1 [icon: network, tech: L3]
  Core Switch 2 [icon: network, tech: L3]
}
Access [color: teal] {
  Users VLAN 10 [icon: users]
  Voice VLAN 20 [icon: phone]
  Servers VLAN 30 [icon: server]
  Wi-Fi VLAN 40 [icon: wifi]
}
Internet > ISP Router A: 1 Gbps
Internet > ISP Router B: 1 Gbps
ISP Router A > Edge Firewall Cluster
ISP Router B > Edge Firewall Cluster
Edge Firewall Cluster > Reverse Proxy
Edge Firewall Cluster > VPN Concentrator
Edge Firewall Cluster > Core Switch 1: 10G
Edge Firewall Cluster > Core Switch 2: 10G
Core Switch 1 <> Core Switch 2: LACP
Core Switch 1 > Users VLAN 10
Core Switch 1 > Voice VLAN 20
Core Switch 2 > Servers VLAN 30
Core Switch 2 > Wi-Fi VLAN 40
```

## Data flow diagram (DFD)

- **Use when:** How data moves between external entities, processes and data stores — also the base for threat modelling (STRIDE).
- **Audience:** Analysts, security architects, data teams
- **Default level:** L2 · **Complexity:** Medium
- **Rules:**
  - Entities = rectangles, processes = rounded/numbered, stores = cylinders
  - Every flow is labelled with the data it carries
  - Data never moves store-to-store without a process
  - Draw trust boundaries as dashed groups

```dsl
title: Card Payments — Data Flow (Level 1)
description: Personal and card data moving through the payment process, with trust boundaries for threat modelling.
type: dfd
level: L2
direction: right

Cardholder [shape: rect, icon: user]
Merchant Trust Boundary [style: dashed, color: red] {
  1.0 Capture Payment [shape: stadium, color: blue]
  2.0 Tokenise Card [shape: stadium, color: blue]
  3.0 Authorise [shape: stadium, color: blue]
  Token Vault [shape: cylinder, color: purple]
  Orders Store [shape: cylinder, color: purple]
}
Card Network [shape: rect, icon: landmark, color: gray]
Finance Team [shape: rect, icon: users, color: gray]
Cardholder > 1.0 Capture Payment: Card details (PAN, CVV)
1.0 Capture Payment > 2.0 Tokenise Card: PAN
2.0 Tokenise Card > Token Vault: Encrypted PAN
2.0 Tokenise Card > 3.0 Authorise: Token
3.0 Authorise > Card Network: Auth request
Card Network > 3.0 Authorise: Approval code
3.0 Authorise > Orders Store: Payment status
Orders Store ..> Finance Team: Daily settlement report
```

## Entity relationship diagram

- **Use when:** Logical or physical data model: entities, keys, attributes and cardinality (crow’s foot).
- **Audience:** Data architects, DBAs, developers
- **Default level:** L4 · **Complexity:** Medium
- **Rules:**
  - Every entity needs a primary key
  - Name relationships with verbs (places, contains)
  - Use [optional] for zero-or-many
  - Keep 6–12 entities per view; split by subject area

```dsl
title: E-commerce — Logical Data Model
description: Core order entities with keys and cardinalities.
type: erd
level: L4

customers [icon: user] {
  id uuid pk
  email varchar unique
  name varchar
  created_at timestamp
}
orders [icon: shopping-cart] {
  id uuid pk
  customer_id uuid fk
  status varchar
  total numeric
}
order_items [icon: list-checks] {
  id uuid pk
  order_id uuid fk
  product_id uuid fk
  qty int
}
products [icon: package] {
  id uuid pk
  sku varchar unique
  price numeric
}
payments [icon: credit-card] {
  id uuid pk
  order_id uuid fk
  amount numeric
}
customers.id < orders.customer_id: places
orders.id < order_items.order_id: contains
products.id < order_items.product_id: sold as
orders.id < payments.order_id [optional]: paid by
```

## Salesforce data model (L4)

- **Use when:** Salesforce object model using Salesforce data model notation: standard vs custom objects, lookup vs master-detail.
- **Audience:** Salesforce architects, admins, developers
- **Default level:** L4 · **Complexity:** Medium
- **Rules:**
  - Blue = standard object, purple = custom object
  - rel: master-detail draws thick solid; rel: lookup draws dashed
  - List only fields that matter to the design
  - Mark external IDs for integration keys

```dsl
title: Partner Programme — Salesforce Data Model
description: Standard and custom objects supporting partner onboarding and deal registration.
type: erd
level: L4
notation: salesforce
legend: salesforce = Standard object
legend: purple = Custom object

Account [color: salesforce, icon: building-2] {
  Id id pk
  Name text
  Partner_Tier__c picklist
}
Contact [color: salesforce, icon: contact] {
  Id id pk
  AccountId lookup fk
  Email email
}
Opportunity [color: salesforce, icon: handshake] {
  Id id pk
  AccountId lookup fk
  Deal_Registration__c lookup fk
}
Deal_Registration__c [color: purple, icon: badge-check] {
  Id id pk
  Partner_Account__c lookup fk
  Status__c picklist
  External_Id__c text unique
}
Registration_Product__c [color: purple, icon: package] {
  Id id pk
  Deal_Registration__c md fk
  Product__c lookup fk
}
Account.Id < Contact.AccountId [rel: lookup]: has
Account.Id < Opportunity.AccountId [rel: lookup]
Account.Id < Deal_Registration__c.Partner_Account__c [rel: lookup]: registers
Deal_Registration__c.Id < Opportunity.Deal_Registration__c [rel: lookup, optional]: converts to
Deal_Registration__c.Id < Registration_Product__c.Deal_Registration__c [rel: master-detail]: includes
```

## Sequence diagram

- **Use when:** Order of interactions over time for one scenario: API calls, auth flows, async callbacks.
- **Audience:** Developers, integration architects, QA
- **Default level:** L3 · **Complexity:** Medium
- **Rules:**
  - One scenario per diagram (happy path + key alternatives)
  - Solid = request, dashed = response
  - Use alt/opt/loop frames for branches and retries
  - Number messages with autonumber: on

```dsl
title: OAuth 2.0 Authorization Code + PKCE
description: Login flow for the mobile app against the identity provider.
type: sequence
autonumber: on

actor User [icon: user]
Mobile App [icon: smartphone]
Identity Provider [icon: fingerprint, color: purple]
API [icon: server-cog, color: blue]

User > Mobile App: Tap “Sign in”
Mobile App > Mobile App: Create code_verifier + challenge
Mobile App > Identity Provider: /authorize (code_challenge)
Identity Provider > User: Login page
User > Identity Provider: Credentials + MFA
Identity Provider --> Mobile App: Redirect with auth code
Mobile App > Identity Provider: /token (code, code_verifier)
alt PKCE valid {
  Identity Provider --> Mobile App: access + refresh token
  Mobile App > API: GET /profile (Bearer)
  API --> Mobile App: 200 Profile
else verifier mismatch
  Identity Provider --> Mobile App: 400 invalid_grant
}
note over Mobile App, API: Refresh token stored in secure enclave
```

## Swimlane (cross-functional) flow

- **Use when:** A process that crosses teams or systems: who does each step and where hand-offs happen.
- **Audience:** Business analysts, process owners, operations
- **Default level:** L3 · **Complexity:** Medium
- **Rules:**
  - One lane per role/team/system
  - Flow left to right; every hand-off crosses a lane line
  - Decisions as diamonds with labelled exits
  - Start and end events make scope explicit

```dsl
title: Purchase Requisition Approval
description: Cross-functional approval of purchase requests above policy threshold.
type: swimlane
level: L3

Requester [color: blue] {
  Start [shape: start]
  Raise Request [shape: rounded, icon: file-text]
  Receive Goods [shape: rounded, icon: package]
}
Manager [color: teal] {
  Review Request [shape: rounded]
  Approved? [shape: gateway-x]
}
Procurement [color: purple] {
  Select Supplier [shape: rounded]
  Issue PO [shape: rounded, icon: receipt]
}
Finance [color: orange] {
  Over 10k? [shape: gateway-x]
  CFO Approval [shape: rounded]
  End [shape: end]
}
Start > Raise Request
Raise Request > Review Request
Review Request > Approved?
Approved? > Over 10k?: Yes
Approved? > Raise Request: No, rework
Over 10k? > CFO Approval: Yes
Over 10k? > Select Supplier: No
CFO Approval > Select Supplier
Select Supplier > Issue PO
Issue PO > Receive Goods
Receive Goods > End
```

## BPMN 2.0 process

- **Use when:** Executable or analysis-grade process model: pools, lanes, events, tasks, gateways, message flows.
- **Audience:** Process architects, automation engineers, analysts
- **Default level:** L3 · **Complexity:** Complex
- **Rules:**
  - Start/end events in every pool
  - Exclusive gateway (X) for decisions, parallel (+) for concurrency
  - Message flows (dotted) only between pools
  - Name tasks verb + object

```dsl
title: Insurance Claim — BPMN
description: First notice of loss through settlement, with parallel assessment and customer messages.
type: bpmn
level: L3

Insurer [color: blue] {
  Claims Intake [color: blue] {
    Claim Received [shape: message]
    Register Claim [shape: rounded]
    Split [shape: gateway-plus]
    Fraud Screening [shape: rounded, icon: shield]
    Coverage Check [shape: rounded]
    Join [shape: gateway-plus]
  }
  Adjuster [color: teal] {
    Assess Damage [shape: subprocess]
    Covered? [shape: gateway-x]
    Pay Settlement [shape: rounded, icon: credit-card]
    Reject Claim [shape: rounded]
    Closed [shape: end]
  }
}
Customer [color: gray] {
  Submit Claim [shape: start]
  Receive Decision [shape: message]
}
Submit Claim ..> Claim Received: FNOL
Claim Received > Register Claim
Register Claim > Split
Split > Fraud Screening
Split > Coverage Check
Fraud Screening > Join
Coverage Check > Join
Join > Assess Damage
Assess Damage > Covered?
Covered? > Pay Settlement: Yes
Covered? > Reject Claim: No
Pay Settlement > Closed
Reject Claim > Closed
Pay Settlement ..> Receive Decision: Settlement letter
```

## Flowchart / decision logic

- **Use when:** Algorithm or decision logic with branches and loops.
- **Audience:** Anyone — developers, analysts, operations
- **Default level:** L3 · **Complexity:** Low
- **Rules:**
  - Top-down
  - Terminals as pills, decisions as diamonds, I/O as parallelograms
  - Every decision exit labelled
  - Avoid crossing lines; split if > 15 steps

```dsl
title: Incident Triage Logic
description: How the service desk classifies and routes a new incident.
type: flowchart
direction: down

Incident Logged [shape: stadium, color: green]
Read Ticket Details [shape: parallelogram]
Service Down? [shape: diamond]
Raise P1 Major Incident [shape: rect, color: red]
Known Error? [shape: diamond]
Apply Workaround [shape: rect]
Assign to Resolver Group [shape: rect]
Resolved [shape: stadium, color: green]
Incident Logged > Read Ticket Details
Read Ticket Details > Service Down?
Service Down? > Raise P1 Major Incident: Yes
Service Down? > Known Error?: No
Known Error? > Apply Workaround: Yes
Known Error? > Assign to Resolver Group: No
Apply Workaround > Resolved
Assign to Resolver Group > Resolved
Raise P1 Major Incident > Assign to Resolver Group
```

## Value stream map

- **Use when:** Lean analysis of an end-to-end flow: process steps, inventory/wait, cycle times and process cycle efficiency.
- **Audience:** Operations, lean/six sigma, transformation leads
- **Default level:** L2 · **Complexity:** Complex
- **Rules:**
  - Supplier left, customer right, control (information) on top
  - Each process box: C/T, C/O, uptime, operators
  - Inventory triangles carry wait time
  - Timeline ladder computes lead time and PCE automatically

```dsl
title: Customer Onboarding — Current-State Value Stream
description: From signed contract to live account; timeline shows waiting vs value-adding time.
type: vsm
level: L2
direction: right

Sales [shape: factory, icon: handshake]
Ops Control [shape: rect, icon: monitor, desc: Weekly batch scheduling, rank: 2]
Contract Review [shape: process, ct: 45m, co: 10m, uptime: 90%, ops: 2]
Q1 [shape: inventory, wait: 3d, qty: 40 files]
KYC Checks [shape: process, ct: 2h, ops: 3, fpy: 70%]
Q2 [shape: inventory, wait: 5d, qty: 65 files]
Account Setup [shape: process, ct: 30m, ops: 1]
Q3 [shape: inventory, wait: 1d]
Welcome Call [shape: process, ct: 20m, ops: 1]
Customer [shape: factory, icon: user]
Sales ==> Contract Review
Contract Review ==> Q1
Q1 ==> KYC Checks
KYC Checks ==> Q2
Q2 ==> Account Setup
Account Setup ==> Q3
Q3 ==> Welcome Call
Welcome Call ==> Customer
Ops Control --> Contract Review: Weekly schedule [norank]
Ops Control --> KYC Checks [norank]
```

## SIPOC

- **Use when:** Scope a process at high level before mapping it: Suppliers, Inputs, Process (5–7 steps), Outputs, Customers.
- **Audience:** Process owners, six sigma teams, analysts
- **Default level:** L1 · **Complexity:** Low
- **Rules:**
  - Process column: 5–7 high-level steps, verb + noun
  - Fill Outputs and Customers first, then work backwards
  - Inputs must come from listed suppliers

```dsl
title: Month-End Close — SIPOC
description: Scope of the financial close process.
type: sipoc
level: L1

Suppliers: Business units; Payroll provider; Banks; Procurement
Inputs: Sub-ledger balances; Payroll journals; Bank statements; Accruals
Process: Close sub-ledgers; Reconcile accounts; Post adjustments; Consolidate entities; Review & sign-off
Outputs: Trial balance; Financial statements; Variance commentary
Customers: CFO; Board; Auditors; Regulators
```

## Business capability map

- **Use when:** What the business does (not how), grouped into capability domains; heat-map maturity or investment.
- **Audience:** Executives, strategy, enterprise architects
- **Default level:** L1 · **Complexity:** Medium
- **Rules:**
  - Nouns, not processes or systems
  - 2 levels max on one page
  - Colour = maturity/heat (legend required)
  - No arrows needed — use legend: lines to explain colours

```dsl
title: Sales & Service Capability Map
description: Level-1/2 capabilities, coloured by current maturity.
type: capability
level: L1
direction: down
legend: green = Mature
legend: amber = Developing
legend: red = Gap / priority investment

Customer Engagement [color: blue] {
  Marketing Campaigns [color: green, shape: rect]
  Lead Management [color: amber, shape: rect]
  Customer Self-Service [color: red, shape: rect]
}
Sales [color: indigo] {
  Opportunity Management [color: green, shape: rect]
  Quoting & Pricing [color: amber, shape: rect]
  Forecasting [color: red, shape: rect]
}
Service [color: teal] {
  Case Management [color: green, shape: rect]
  Field Service [color: amber, shape: rect]
  Knowledge Management [color: red, shape: rect]
}
```

## Event-driven microservices

- **Use when:** Choreographed services around an event backbone, with sagas and read models.
- **Audience:** Platform engineers, architects
- **Default level:** L2 · **Complexity:** Complex
- **Rules:**
  - Events as dashed arrows labelled with event names
  - Each service owns its database
  - Show the saga compensations explicitly

```dsl
title: Food Delivery — Event-Driven Microservices
description: Services communicate through Kafka topics; each service owns its data.
type: microservices
level: L2
direction: right
edges: curved

Client Apps [color: indigo] {
  Customer App [icon: smartphone]
  Courier App [icon: bike]
}
Gateway [icon: door-open, tech: GraphQL BFF]
Services [color: blue] {
  Order Service [icon: shopping-cart, tech: Kotlin]
  Payment Service [icon: credit-card, tech: Go]
  Restaurant Service [icon: store, tech: Node.js]
  Dispatch Service [icon: map-pin, tech: Rust]
  Notification Service [icon: bell, tech: Python]
}
Kafka [shape: queue, icon: waypoints, color: kafka, tech: Topics orders / payments / dispatch]
Data [color: purple] {
  Orders DB [shape: cylinder]
  Payments DB [shape: cylinder]
  Dispatch DB [shape: cylinder]
}
Customer App > Gateway
Courier App > Gateway
Gateway > Order Service: placeOrder
Order Service --> Kafka: OrderPlaced
Kafka --> Payment Service: OrderPlaced
Kafka --> Restaurant Service: OrderPaid
Kafka --> Dispatch Service: OrderReady
Kafka --> Notification Service: All events
Payment Service --> Kafka: PaymentFailed (compensate)
Order Service > Orders DB
Payment Service > Payments DB
Dispatch Service > Dispatch DB
```

## State machine

- **Use when:** Lifecycle of one entity (order, case, ticket): states and allowed transitions.
- **Audience:** Developers, analysts, QA
- **Default level:** L4 · **Complexity:** Low
- **Rules:**
  - States are nouns/adjectives; transitions are events
  - One start, explicit terminal states
  - Label each transition with event [guard]

```dsl
title: Support Case Lifecycle
description: Allowed status transitions for a service case.
type: state
level: L4
direction: right

Start [shape: start]
New [shape: stadium]
In Progress [shape: stadium, color: blue]
Waiting on Customer [shape: stadium, color: amber]
Escalated [shape: stadium, color: red]
Resolved [shape: stadium, color: green]
Closed [shape: end]
Start > New: created
New > In Progress: assigned
In Progress > Waiting on Customer: info requested
Waiting on Customer > In Progress: customer replied
In Progress > Escalated: SLA breach
Escalated > In Progress: L2 picked up
In Progress > Resolved: fix applied
Resolved > Closed: 7 days no reply
Resolved > In Progress: reopened
```

## ITSM major incident flow

- **Use when:** ITIL major incident management across service desk, MIM, resolver and communications.
- **Audience:** ITSM process owners, service desk leads
- **Default level:** L3 · **Complexity:** Complex
- **Rules:**
  - Lanes per ITIL role
  - Timers for SLA checkpoints
  - Communications as a parallel path

```dsl
title: Major Incident Management (ITIL 4)
description: From detection to post-incident review, with stakeholder comms in parallel.
type: swimlane
level: L3

Monitoring [color: gray] {
  Alert Raised [shape: start, icon: siren]
}
Service Desk [color: blue] {
  Log Incident [shape: rounded, icon: ticket]
  P1 Criteria Met? [shape: gateway-x]
  Standard Incident Flow [shape: subprocess]
}
Major Incident Manager [color: red] {
  Declare Major Incident [shape: rounded]
  Fork [shape: gateway-plus]
  Bridge Call [shape: rounded, icon: phone]
  Confirm Restoration [shape: rounded]
  Post-Incident Review [shape: rounded]
  Closed [shape: end]
}
Resolver Group [color: teal] {
  Diagnose [shape: rounded, icon: search]
  Restore Service [shape: rounded, icon: wrench]
}
Communications [color: purple] {
  30-min Updates [shape: timer]
  Status Page Update [shape: rounded, icon: megaphone]
}
Alert Raised > Log Incident
Log Incident > P1 Criteria Met?
P1 Criteria Met? > Declare Major Incident: Yes
P1 Criteria Met? > Standard Incident Flow: No
Declare Major Incident > Fork
Fork > Bridge Call
Fork > 30-min Updates
Bridge Call > Diagnose
Diagnose > Restore Service
Restore Service > Confirm Restoration
30-min Updates > Status Page Update
Confirm Restoration > Post-Incident Review
Post-Incident Review > Closed
```
