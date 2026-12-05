# Getting started

Diagram Studio turns a description, a template or a few lines of code into a professional architecture or process diagram. Layout, connector routing, the header and the legend are automatic.

### Three ways to begin

- **Describe it** — type what you need in the AI bar at the top and press Create.

- **Start from a template** — 23 proven patterns, from C4 and Salesforce landscapes to BPMN, ERD and value streams.

- **Draw it** — drag shapes from the Shapes panel onto the canvas and connect them.

Whatever you do on the canvas is written into the diagram code, and whatever you type in the code redraws the canvas. You never have to choose one or the other.

## Create your first diagram

1. Click **New** (or press N) and choose *Blank canvas*.

2. Open the **Shapes** panel and drag a *User*, a *Web app* and a *Database* onto the canvas.

3. Hover a box: four round **ports** appear. Drag from a port onto another box to connect them.

4. Double-click a connector label area — or select the connector — and type what flows, e.g. “Reads orders [SQL]”.

5. Give the diagram a name with the title at the top left. It is saved automatically.

Tip: press F at any time to fit the whole diagram on screen.

## Install the Claude plugin

In Claude Code:

```text
/plugin install diagram-architect --marketplace matteys001/Diagram-Studio
```

On claude.ai, upload the folder `plugins/diagram-architect/skills/diagram-architect` as a zip in **Settings → Capabilities → Skills** (your organization must allow custom skills).

Next: [[Diagram Studio Guide]] · [[Diagram Types]]
