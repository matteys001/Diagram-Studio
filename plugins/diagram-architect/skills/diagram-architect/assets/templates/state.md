# Template: state

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
