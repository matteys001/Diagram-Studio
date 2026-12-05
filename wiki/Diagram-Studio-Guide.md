# Diagram Studio guide

## Canvas navigation

- **Pan**: drag empty canvas with the Hand tool (H), hold Space and drag, use the scroll wheel / two fingers, or drag with one finger on touch.

- **Zoom**: Ctrl/⌘ + scroll, pinch on a trackpad or touch screen, or the + / − buttons. Press 0 for 100% and F to fit.

- **Select**: click a box; Shift-click adds to the selection; with the Select tool (V) drag on empty canvas to draw a selection rectangle. Ctrl/⌘+A selects everything.

- **Minimap**: the small map at the bottom right shows where you are — click or drag inside it to jump.

## Working with boxes

- **Add**: drag from the Shapes panel, double-click empty canvas, press B, or drag from a port into empty space (creates and connects a new box).

- **Rename**: double-click the box or press F2 / Enter. Renaming updates every connector that uses it.

- **Move**: drag. Pink alignment guides appear when edges or centres line up; snapping to the 10 px grid is on when the grid button is active.

- **Resize**: drag the square handle at the bottom-right of a selected box. Sizes are stored as w: and h: in the code.

- **Style**: use the floating toolbar above the selection or the Inspector — colour, shape, icon (1,700+), technology / description line.

- **Copy, paste, duplicate**: Ctrl/⌘+C, V, D. Pasted boxes keep their connectors to each other.

- **Delete**: Delete or Backspace. Connectors attached to the box are removed with it; Undo brings everything back.

### Properties explained

- **Label** — display text (the box keeps its name in the code).

- **Technology / description** — the grey second line: product, version or purpose.

- **Shape** — the notation: cylinder = data store, queue = message queue, person = actor, hexagon = API, diamond = decision, start/end = BPMN events.

- **Colour** — should mean something (layer, owner, vendor). Explain it with a legend line.

## Working with connectors

- **Connect**: hover a box and drag from one of its ports onto another box. Alt/Shift-drag from anywhere on a box also works, and so does Connect in the floating toolbar.

- **Label**: select the connector and type in the Inspector. Say what moves and how: “Publishes OrderCreated [Kafka]”.

- **Disconnect**: select the connector and press Delete.

### Relationship types

- Solid arrow `>` — synchronous request / call.

- Dashed arrow `-->` — asynchronous message or event.

- Dotted arrow `..>` — batch / replication, or a BPMN message flow between pools.

- Thick arrow `==>` — critical path or VSM push flow.

- Two-way `<>`, reverse `<`, plain line `-`.

The legend is generated from the styles you actually use, so give each style one meaning.

Routing is automatic: connectors avoid boxes, spread across ports and reroute as you move things. Toggle curved connectors from the toolbar.

## Boundaries, groups and lanes

Groups draw a labelled boundary around boxes — a trust zone, cloud account, VPC, subnet, system boundary or architecture layer.

- **Create**: select boxes and press Ctrl/⌘+G (or right-click → Group into boundary). Rename it by double-clicking its title.

- **Trust boundary**: set the border to dashed and the colour to red; every connector crossing it is a threat-model candidate.

- **Nest**: groups can contain groups — e.g. AWS › Region › VPC › Private subnet.

- **Move**: drag a group’s frame to move everything inside.

- **Ungroup**: Ctrl/⌘+Shift+G or right-click → Ungroup.

In swimlane and BPMN diagrams, top-level groups become full-width **lanes** and a group of lanes is a **pool**.

```text
Customer Trust Zone [color: red, style: dashed] {
  Web App [icon: app-window]
  API [icon: webhook]
}
```

## Views

Switch between **Canvas**, **Split** and **Code** at the top right, or press 1, 2 or 3. Canvas and code always stay in sync: every visual edit rewrites the code, and every valid code change redraws the canvas. While the code has a syntax error, the canvas keeps showing the last valid diagram.

## Command palette

Press **Ctrl/⌘ K** to search every command, diagram, template and help topic.

See also: [[Keyboard Shortcuts]] · [[Saving and Managing Diagrams]]
