# Layout and visual style — what the best tools get right

This file distils the practices that make Lucid, Visio, Miro, draw.io and Eraser diagrams readable. The renderer implements them; apply them when choosing structure and wording.

## Composition
1. **One diagram, one message.** Write the message as the description line. If a stakeholder cannot say what the diagram is for in 10 seconds, split it.
2. **Element budget.** Use these targets: L1 ≤ 12, L2 ≤ 20, L3 ≤ 30, L4 ≤ 12 entities. Over 40, split into a parent view and child views (drill-down pack).
3. **Reading direction.**
   - Flows, pipelines and integrations go left → right.
   - Layered stacks (enterprise layers, networks, block diagrams) go top → bottom.
   - Sequences go top → bottom in time.
4. **Actors at the edges.** People and channels go on the left or top. Systems of record and external parties go on the right or bottom.
5. **Group before you connect.** Boundaries show ownership, trust zones, deployment units or lanes. A good grouping removes the need for half the arrows.
6. **Minimise crossings.** Order elements so that connected things are adjacent; the engine's barycentre pass does this automatically. If crossings remain, reorder the declarations or change direction.

## Connectors
- Label every connector with a **verb + data or protocol** ("Publishes OrderCreated [Kafka]"). Unlabelled lines are the most common review finding.
- Give each line style one meaning per diagram: solid is sync, dashed is async, dotted is batch, thick is the critical path. The legend explains them automatically.
- Use orthogonal routing for technical diagrams and curved routing for marketecture and concept maps.
- Avoid fan-in spaghetti. Introduce a bus, queue or API layer node rather than drawing n×m lines.

## Colour
- Colour encodes meaning (layer, ownership, maturity, vendor), never decoration. Add a `legend:` line for every colour you use.
- Use at most 4–5 semantic colours plus neutral gray for external or out-of-scope elements.
- Use brand colours only for vendor products, and keep your own components neutral or blue.
- Never rely on colour alone. Shape, icon or label must carry the meaning too, for accessibility.

## Text
- Keep names to 1–4 words and put detail in `desc`/`tech`.
- Use title case for elements and sentence case for labels.
- Be consistent: say "Order Service" everywhere, never "Orders svc" in one place and "OrderService" in another.

## Icons
- Use icons to recognise element types quickly (database, queue, user, cloud), not to decorate.
- Use one icon family (Lucide) for a consistent stroke weight. Do not mix icons with vendor logos in the same diagram.
- The renderer does not draw trademarked vendor logos. Use brand colour plus the product name instead.

## Lessons from each tool, built into this skill
| Tool | Strength adopted |
|---|---|
| Eraser | Diagram-as-code, instant re-layout, AI prompt-to-diagram |
| Lucidchart | Containers and swimlanes as first-class objects, data-linked styles, auto-layout |
| Visio | Strict stencil semantics (BPMN, network, VSM), standards compliance |
| Miro | Fast collaborative ideation; capability maps and board-style groupings |
| draw.io | Open file format. The skill exports mxGraph XML, which also imports into Lucid and saves to .vsdx for Visio |
| Mermaid/PlantUML | Text in Git, reviewable diffs. Mermaid export is included |
| Salesforce Diagrams | Levels L1–L4, header, cards, legend, data-model notation |

## Review checklist (use before delivering)
- [ ] The header has a title, a one-sentence description, a level and a style; version and author if formal
- [ ] The type matches the question asked (see diagram-types.md)
- [ ] The element count is within budget for the level
- [ ] Every connector is labelled, and each line style has one meaning
- [ ] Boundaries reflect real ownership, trust or deployment
- [ ] Colours have a legend, and gray marks external or out-of-scope elements
- [ ] Notation rules for the type are met (notation-standards.md)
- [ ] No secrets, credentials, personal data or internal hostnames that should not be shared
- [ ] Lint rules in dsl-reference.md pass (Diagram Studio shows them in its Checks panel)
