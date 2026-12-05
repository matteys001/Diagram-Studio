# AI features

## Create

Describe the diagram in the AI bar with the **Create** mode selected and press Enter.

### Write a great prompt

- **Scope**: what system or process, and the boundary (“our order-to-cash on Salesforce and SAP”).

- **Audience and level**: “L1 for the CIO” or “L3 for the integration team”.

- **Elements**: the systems, actors, data stores and protocols you know about.

- **Type** (optional): pick it under ⚙ Options, or say “as a sequence diagram”.

Claude returns a preview first. Choose **Open as new diagram** — your current diagram is never overwritten by Create.

## Modify

Switch the AI bar to **Modify** and describe the change: “Add an authentication layer between the web app and the API gateway”, “Make this suitable for a CIO presentation”, “Create an L3 view of Payments”.

- If boxes are selected, Claude focuses the change on them (the bar shows “2 selected”).

- You always see a **preview with a change summary** — added, removed and changed boxes and connectors — before anything is applied.

- After applying, Undo (Ctrl/⌘+Z) restores the previous version.

## Review and Explain

**Review** scores the diagram out of 10 against C4, the Salesforce Diagrams framework, Well-Architected and the notation rules for its type, then lists fixes and missing elements. Press **Apply fixes** to turn the review into a previewed change.

**Explain** answers questions about the current diagram, e.g. “Explain how data moves through this architecture” or “Which flows cross a trust boundary?”.

Answers appear in the AI tab of the side panel, so you never leave the canvas.

## Where AI works

AI features run when Diagram Studio is opened as a Claude artifact; the first use asks for your permission. Elsewhere the AI bar shows “Templates only”, and Create opens the closest template instead.
