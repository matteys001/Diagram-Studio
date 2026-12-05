# Template: application

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Claims Portal — Application Architecture
description: Three-tier web application with supporting cloud services.
type: architecture
level: L2
direction: right

Presentation [color: indigo] {
  Web UI [shape: browser, icon: app-window, tech: Next.js]
  Admin UI [shape: browser, icon: layout-dashboard, tech: React]
}
Business Logic [color: blue] {
  Claims API [icon: server-cog, tech: Node.js]
  Rules Engine [icon: gavel, tech: Drools]
  Document Service [icon: file-text, tech: Python]
  Worker [icon: cog, tech: Celery]
}
Data [color: purple] {
  Claims DB [shape: cylinder, tech: PostgreSQL]
  Cache [shape: cylinder, icon: database-zap, tech: Redis]
  Document Store [icon: archive, tech: S3]
}
Cross-cutting [color: gray] {
  Identity Provider [icon: fingerprint, tech: Okta]
  Observability [icon: activity, tech: Datadog]
}
Web UI > Claims API: REST
Admin UI > Claims API: REST
Web UI > Identity Provider: OIDC login
Claims API > Rules Engine: Evaluate claim
Claims API > Claims DB: SQL
Claims API > Cache: Session/cache
Claims API --> Worker: Queue OCR job
Worker > Document Service: Extract
Document Service > Document Store: Store files
Claims API ..> Observability: Traces & logs
```
