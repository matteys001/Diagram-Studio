# Template: block-functional

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
