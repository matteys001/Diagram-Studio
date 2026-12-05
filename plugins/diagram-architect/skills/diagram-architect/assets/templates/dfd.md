# Template: dfd

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Card Payments — Data Flow (Level 1)
description: Personal and card data moving through the payment process, with trust boundaries for threat modelling.
type: dfd
level: L2
direction: right

Cardholder [shape: rect, icon: user]
Merchant Trust Boundary [style: dashed, color: red] {
  1.0 Capture Payment [shape: stadium, color: blue]
  2.0 Tokenise Card [shape: stadium, color: blue]
  3.0 Authorise [shape: stadium, color: blue]
  Token Vault [shape: cylinder, color: purple]
  Orders Store [shape: cylinder, color: purple]
}
Card Network [shape: rect, icon: landmark, color: gray]
Finance Team [shape: rect, icon: users, color: gray]
Cardholder > 1.0 Capture Payment: Card details (PAN, CVV)
1.0 Capture Payment > 2.0 Tokenise Card: PAN
2.0 Tokenise Card > Token Vault: Encrypted PAN
2.0 Tokenise Card > 3.0 Authorise: Token
3.0 Authorise > Card Network: Auth request
Card Network > 3.0 Authorise: Approval code
3.0 Authorise > Orders Store: Payment status
Orders Store ..> Finance Team: Daily settlement report
```
