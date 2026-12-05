# Template: c4-container

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
