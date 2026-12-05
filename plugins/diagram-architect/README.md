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

Claude then opens **Diagram Studio**, an interactive editor, as an artifact with your diagram already loaded. This works in Claude apps that support interactive artifacts, such as claude.ai. In Diagram Studio you can drag and restyle, ask AI for changes, review the diagram and export to PNG, SVG, draw.io (Lucidchart, Visio) or Mermaid. Elsewhere, Claude returns the diagram code.

## Setup

None. The plugin contains instructions, reference material and one self-contained web page (`assets/diagram-studio.html`), which Claude publishes as an artifact. Nothing runs on your machine. The page's first AI action asks permission to use your Claude usage, and your saved diagrams are private to your account.

## Documentation, support and policies

- Documentation: https://github.com/matteys001/Diagram-Studio/blob/main/DOCUMENTATION.md
- Support: https://github.com/matteys001/Diagram-Studio/blob/main/SUPPORT.md (sumit@matteys.com, sumitmattey2026@gmail.com)
- Privacy Policy: https://github.com/matteys001/Diagram-Studio/blob/main/PRIVACY.md
- Terms of Service: https://github.com/matteys001/Diagram-Studio/blob/main/TERMS.md

## Licence

MIT © Sumit Mattey
