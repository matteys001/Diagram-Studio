# Template: flowchart

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
