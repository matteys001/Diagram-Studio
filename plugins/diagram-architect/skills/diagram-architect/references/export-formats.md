# Export formats and when to use each

| Output | How | Best for |
|---|---|---|
| **Diagram Studio artifact** | Publish the DSL in the Diagram Studio page, or hand the user the code to paste | Interactive editing, AI modify/review, drag to fine-tune |
| **SVG** | Diagram Studio → Export → SVG | Web, Confluence, Notion, print; crisp at any zoom |
| **PNG** | Diagram Studio → Export → PNG (2×) | Slides, chat, email |
| **draw.io** | Diagram Studio → Export → draw.io editable SVG, or mxGraph XML written with the mapping below | Fully editable in diagrams.net; imports into Lucidchart; draw.io can save as .vsdx for Microsoft Visio |
| **Mermaid (.md)** | Diagram Studio → Export → Mermaid, or written by hand with the mapping below | GitHub/GitLab READMEs, docs-as-code, Notion |
| **Inline SVG in chat** | A visual tool in the chat, drawing the same layout as plain SVG | Quick look inside a conversation |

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

## PlantUML C4
If a team standardises on PlantUML, translate the diagram by hand with the C4-PlantUML library:
- a person becomes `Person`
- a system boundary group becomes `System_Boundary`
- a container becomes `Container` (or `ContainerDb` for a store), with its tech as the third argument
- each connector becomes `Rel(from, to, label, protocol)`
