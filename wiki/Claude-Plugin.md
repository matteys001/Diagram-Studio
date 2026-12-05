# Claude plugin (Diagram Architect)

## Install

In Claude Code:

```text
/plugin install diagram-architect --marketplace matteys001/Diagram-Studio
```

On claude.ai, upload the folder `plugins/diagram-architect/skills/diagram-architect` as a zip in **Settings → Capabilities → Skills**. Your organization must allow custom skills.

## What Claude does with it

1. **Frames the request.** Claude works out the question, the audience and level, the diagram type and the inputs. It asks only when the answer would change the diagram.
2. **Designs the model.** Claude lists the elements, boundaries and labelled relationships, within an element budget for the level.
3. **Writes the diagram code**, starting from the closest template.
4. **Validates it** against the lint rules and a review checklist.
5. **Opens Diagram Studio.** Claude publishes Diagram Studio as an artifact with the diagram loaded, where you can edit, ask AI for changes and export. Without artifacts, Claude delivers the code instead.
   - Say "Open Diagram Studio" to open it empty.
6. **Reviews diagrams on request.** It scores an existing diagram out of 10, lists fixes and gaps, and returns an improved version.

## Example requests

- "Draw an L1 landscape of our Salesforce org with Data Cloud, MuleSoft and SAP."
- "C4 container diagram for this repository."
- "Sequence diagram for OAuth 2.0 PKCE with token refresh."
- "BPMN for purchase-to-pay with CFO approval above 10k."
- "Review this architecture diagram and fix it."

## Governance

- The plugin contains instructions, reference material and the Diagram Studio page. It changes no systems.
- Diagrams that support decisions, compliance evidence or threat models should stay `status: draft` until an accountable architect approves them.

## Files

- [SKILL.md](https://github.com/matteys001/Diagram-Studio/blob/main/plugins/diagram-architect/skills/diagram-architect/SKILL.md)
- [references](https://github.com/matteys001/Diagram-Studio/tree/main/plugins/diagram-architect/skills/diagram-architect/references)
- [Diagram Studio, bundled](https://github.com/matteys001/Diagram-Studio/blob/main/plugins/diagram-architect/skills/diagram-architect/assets/diagram-studio.html)
