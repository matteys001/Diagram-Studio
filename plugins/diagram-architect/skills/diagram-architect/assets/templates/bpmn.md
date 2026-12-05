# Template: bpmn

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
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
