# Template: swimlane

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
