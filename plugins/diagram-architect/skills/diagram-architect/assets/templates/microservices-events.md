# Template: microservices-events

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Food Delivery — Event-Driven Microservices
description: Services communicate through Kafka topics; each service owns its data.
type: microservices
level: L2
direction: right
edges: curved

Client Apps [color: indigo] {
  Customer App [icon: smartphone]
  Courier App [icon: bike]
}
Gateway [icon: door-open, tech: GraphQL BFF]
Services [color: blue] {
  Order Service [icon: shopping-cart, tech: Kotlin]
  Payment Service [icon: credit-card, tech: Go]
  Restaurant Service [icon: store, tech: Node.js]
  Dispatch Service [icon: map-pin, tech: Rust]
  Notification Service [icon: bell, tech: Python]
}
Kafka [shape: queue, icon: waypoints, color: kafka, tech: Topics orders / payments / dispatch]
Data [color: purple] {
  Orders DB [shape: cylinder]
  Payments DB [shape: cylinder]
  Dispatch DB [shape: cylinder]
}
Customer App > Gateway
Courier App > Gateway
Gateway > Order Service: placeOrder
Order Service --> Kafka: OrderPlaced
Kafka --> Payment Service: OrderPlaced
Kafka --> Restaurant Service: OrderPaid
Kafka --> Dispatch Service: OrderReady
Kafka --> Notification Service: All events
Payment Service --> Kafka: PaymentFailed (compensate)
Order Service > Orders DB
Payment Service > Payments DB
Dispatch Service > Dispatch DB
```
