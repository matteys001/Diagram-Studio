# Template: integration

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
