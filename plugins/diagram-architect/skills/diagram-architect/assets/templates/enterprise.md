# Template: enterprise

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Retail Bank — Enterprise Architecture Overview
description: Alignment of business capabilities, applications, data and technology platforms.
type: enterprise
level: L1
style: marketecture
direction: down
legend: yellow = Business layer
legend: blue = Application layer
legend: purple = Data layer
legend: green = Technology layer

Business [color: yellow, icon: briefcase] {
  Customer Acquisition [icon: target, color: yellow]
  Lending [icon: landmark, color: yellow]
  Payments [icon: credit-card, color: yellow]
  Risk & Compliance [icon: scale, color: yellow]
}
Applications [color: blue, icon: app-window] {
  CRM [icon: contact, color: blue, desc: Salesforce]
  Loan Origination [icon: file-text, color: blue]
  Payments Hub [icon: arrow-left-right, color: blue]
  Risk Engine [icon: gauge, color: blue]
}
Data [color: purple, icon: database] {
  Customer Master [shape: cylinder, color: purple]
  Transaction Store [shape: cylinder, color: purple]
  Analytics Platform [icon: chart-line, color: purple]
}
Technology [color: green, icon: server] {
  Public Cloud [icon: cloud, color: green, desc: AWS]
  Integration Platform [icon: cable, color: green]
  Identity [icon: fingerprint, color: green]
}
Customer Acquisition > CRM: served by
Lending > Loan Origination: served by
Payments > Payments Hub: served by
Risk & Compliance > Risk Engine: served by
CRM > Customer Master
Loan Origination > Transaction Store
Payments Hub > Transaction Store
Risk Engine > Analytics Platform
Customer Master > Public Cloud
Analytics Platform > Public Cloud
Payments Hub > Integration Platform
CRM > Identity
```
