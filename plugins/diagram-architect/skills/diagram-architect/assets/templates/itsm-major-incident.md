# Template: itsm-major-incident

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
