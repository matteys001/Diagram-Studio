# Diagram Architect

Diagram Architect is a Claude skill for designing correct, readable technical and business diagrams. It writes them as diagram-as-code.

Ask Claude for a diagram in plain language. Claude then:
- picks the right diagram type and architecture level (Salesforce Diagrams L1–L4, aligned with C4)
- applies the notation rules for that type
- writes the diagram code
- checks it against a review checklist

## Supported diagrams

- **Architecture:** system context, block / functional, enterprise (layered), Salesforce solution landscape, capability map
- **Software:** C4 container and component, application, integration / API-led, event-driven microservices, sequence, state machine
- **Infrastructure:** deployment / cloud, network topology
- **Data:** data flow (DFD / STRIDE), ERD (crow's foot), Salesforce data model
- **Process:** swimlane, BPMN 2.0, flowchart, ITSM major incident, value stream map, SIPOC

The skill includes 23 templates and reference guides on notation, layout and exports.

## Install

In Claude Code:

```text
/plugin install diagram-architect --marketplace matteys001/Diagram-Studio
```

## How to use it

Ask Claude, for example:
- "Draw an L1 landscape of our Salesforce org with Data Cloud, MuleSoft and SAP."
- "Sequence diagram for OAuth 2.0 PKCE login."
- "Review this architecture diagram and fix it."

Claude returns the diagram code and, when asked, a Mermaid version. To edit the diagram visually and export it to PNG, SVG, draw.io (Lucidchart, Visio) or Mermaid, paste the code into Diagram Studio. Diagram Studio is a free web app in this project's repository: https://github.com/matteys001/Diagram-Studio

## Setup

None. The plugin contains only instructions and reference material; it runs no code on your machine.

## Documentation, support and policies

- Documentation: https://github.com/matteys001/Diagram-Studio/blob/main/DOCUMENTATION.md
- Support: https://github.com/matteys001/Diagram-Studio/blob/main/SUPPORT.md (sumit@matteys.com, sumitmattey2026@gmail.com)
- Privacy Policy: https://github.com/matteys001/Diagram-Studio/blob/main/PRIVACY.md
- Terms of Service: https://github.com/matteys001/Diagram-Studio/blob/main/TERMS.md

## Licence

MIT © Sumit Mattey
