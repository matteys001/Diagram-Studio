# Template: salesforce-l1

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
