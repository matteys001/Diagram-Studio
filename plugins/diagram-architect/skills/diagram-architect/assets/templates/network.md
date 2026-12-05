# Template: network

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: HQ Campus Network — Logical Topology
description: Internet edge, DMZ, core and access layers with VLAN segmentation.
type: network
level: L3
direction: down

Internet [shape: cloud, color: gray]
Edge [color: red] {
  ISP Router A [icon: router]
  ISP Router B [icon: router]
  Edge Firewall Cluster [icon: brick-wall, color: red, tech: HA pair]
}
DMZ [color: orange] {
  Reverse Proxy [icon: server]
  VPN Concentrator [icon: lock]
}
Core [color: blue] {
  Core Switch 1 [icon: network, tech: L3]
  Core Switch 2 [icon: network, tech: L3]
}
Access [color: teal] {
  Users VLAN 10 [icon: users]
  Voice VLAN 20 [icon: phone]
  Servers VLAN 30 [icon: server]
  Wi-Fi VLAN 40 [icon: wifi]
}
Internet > ISP Router A: 1 Gbps
Internet > ISP Router B: 1 Gbps
ISP Router A > Edge Firewall Cluster
ISP Router B > Edge Firewall Cluster
Edge Firewall Cluster > Reverse Proxy
Edge Firewall Cluster > VPN Concentrator
Edge Firewall Cluster > Core Switch 1: 10G
Edge Firewall Cluster > Core Switch 2: 10G
Core Switch 1 <> Core Switch 2: LACP
Core Switch 1 > Users VLAN 10
Core Switch 1 > Voice VLAN 20
Core Switch 2 > Servers VLAN 30
Core Switch 2 > Wi-Fi VLAN 40
```
