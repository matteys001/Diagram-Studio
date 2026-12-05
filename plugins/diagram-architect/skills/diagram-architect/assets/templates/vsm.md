# Template: vsm

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Customer Onboarding — Current-State Value Stream
description: From signed contract to live account; timeline shows waiting vs value-adding time.
type: vsm
level: L2
direction: right

Sales [shape: factory, icon: handshake]
Ops Control [shape: rect, icon: monitor, desc: Weekly batch scheduling, rank: 2]
Contract Review [shape: process, ct: 45m, co: 10m, uptime: 90%, ops: 2]
Q1 [shape: inventory, wait: 3d, qty: 40 files]
KYC Checks [shape: process, ct: 2h, ops: 3, fpy: 70%]
Q2 [shape: inventory, wait: 5d, qty: 65 files]
Account Setup [shape: process, ct: 30m, ops: 1]
Q3 [shape: inventory, wait: 1d]
Welcome Call [shape: process, ct: 20m, ops: 1]
Customer [shape: factory, icon: user]
Sales ==> Contract Review
Contract Review ==> Q1
Q1 ==> KYC Checks
KYC Checks ==> Q2
Q2 ==> Account Setup
Account Setup ==> Q3
Q3 ==> Welcome Call
Welcome Call ==> Customer
Ops Control --> Contract Review: Weekly schedule [norank]
Ops Control --> KYC Checks [norank]
```
