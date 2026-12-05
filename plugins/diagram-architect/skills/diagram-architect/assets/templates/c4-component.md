# Template: c4-component

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
