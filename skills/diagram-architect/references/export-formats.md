# Export formats and when to use each

| Output | How | Best for |
|---|---|---|
| **Diagram Studio artifact** | Publish the DSL in the Diagram Studio page, or hand the user the code to paste | Interactive editing, AI modify/review, drag to fine-tune |
| **SVG** | `render.js --formats svg` | Web, Confluence, Notion, print; crisp at any zoom |
| **PNG** | `render.js --formats png` (rsvg-convert or sharp) | Slides, chat, email |
| **draw.io (.drawio)** | `render.js --formats drawio` | Fully editable in diagrams.net; imports into Lucidchart; draw.io can save as .vsdx for Microsoft Visio |
| **Mermaid (.md)** | `render.js --formats mermaid` | GitHub/GitLab READMEs, docs-as-code, Notion |
| **Inline SVG in chat** | The Visualizer / show_widget with the SVG string from render.js | Quick look inside a conversation |

## draw.io / mxGraph mapping used by the exporter
| DSL shape | mxGraph style |
|---|---|
| card/rounded | `rounded=1;arcSize=12` |
| cylinder | `shape=cylinder3;boundedLbl=1` |
| queue | `shape=cylinder3;direction=south` |
| person | `shape=umlActor` |
| cloud | `ellipse;shape=cloud` |
| diamond / gateways | `rhombus` |
| start / end | `ellipse` (end: `strokeWidth=4`) |
| hexagon | `shape=hexagon` |
| parallelogram | `shape=parallelogram` |
| document | `shape=document` |
| note | `shape=note` |
| ERD table | `swimlane;childLayout=stackLayout` with field rows |
| ERD cardinality | `startArrow/endArrow = ERmandOne / ERoneToMany / ERzeroToMany / ERzeroToOne` |
| async edge | `dashed=1` |
| batch edge | `dashed=1;dashPattern=2 4` |

Edges keep `source` and `target` cell ids, so connectors stay attached when boxes are moved in draw.io. Waypoints from the auto-layout are kept.

## Mermaid mapping
- Graph types become `flowchart LR|TB` with `subgraph` per group. Shapes map to `[( )]`, `{ }`, `(( ))`, `([ ])`, `{{ }}` and `[/ /]`.
- Sequence becomes `sequenceDiagram` with `alt/else/loop/opt/par`, `Note` and `autonumber`.
- ERD becomes `erDiagram` with `||--|{` style cardinalities.

## PlantUML C4 (hand translation when a team standardises on it)
```
@startuml
!include <C4/C4_Container>
Person(customer, "Customer")
System_Boundary(ib, "Internet Banking") {
  Container(spa, "Single-Page App", "React")
  ContainerDb(db, "Accounts DB", "PostgreSQL")
}
Rel(customer, spa, "Uses", "HTTPS")
@enduml
```
