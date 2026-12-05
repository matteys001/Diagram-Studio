# Template: system-context

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Customer Onboarding Platform — System Context
description: How customers, staff and partner systems interact with the onboarding platform.
type: context
level: L1
style: documentation
direction: right
legend: blue = System in scope
legend: gray = External system

Customer [shape: person, icon: user, desc: Applies for an account]
Onboarding Agent [shape: person, icon: user-cog, desc: Reviews applications]
Onboarding Platform [icon: layers, color: blue, desc: Captures and decisions applications]
Identity Verification [icon: fingerprint, color: gray, desc: KYC provider]
Core Banking [icon: landmark, color: gray, desc: System of record]
Email Service [icon: mail, color: gray]

Customer > Onboarding Platform: Submits application
Onboarding Agent > Onboarding Platform: Reviews and approves
Onboarding Platform > Identity Verification: Verifies identity
Onboarding Platform > Core Banking: Opens account
Onboarding Platform --> Email Service: Sends status updates
```
