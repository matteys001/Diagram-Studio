# Template: erd

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: E-commerce — Logical Data Model
description: Core order entities with keys and cardinalities.
type: erd
level: L4

customers [icon: user] {
  id uuid pk
  email varchar unique
  name varchar
  created_at timestamp
}
orders [icon: shopping-cart] {
  id uuid pk
  customer_id uuid fk
  status varchar
  total numeric
}
order_items [icon: list-checks] {
  id uuid pk
  order_id uuid fk
  product_id uuid fk
  qty int
}
products [icon: package] {
  id uuid pk
  sku varchar unique
  price numeric
}
payments [icon: credit-card] {
  id uuid pk
  order_id uuid fk
  amount numeric
}
customers.id < orders.customer_id: places
orders.id < order_items.order_id: contains
products.id < order_items.product_id: sold as
orders.id < payments.order_id [optional]: paid by
```
