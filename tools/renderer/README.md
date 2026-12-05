# Diagram code renderer (optional)

Renders Diagram Studio diagram code to SVG, PNG, draw.io and Mermaid files, and validates it. This tool is not part of the Claude plugin; the plugin contains no code.

Requirements: Node.js 18 or later. Optional: the `lucide` icon package (see `package.json`) for icons, and `rsvg-convert` or `sharp` for PNG output.

Usage:

```bash
node render.js --list
node render.js my-diagram.txt --out my-diagram --formats svg,png,drawio,mermaid
node render.js my-diagram.txt --check
```

`--check` exits with code 2 when it finds errors.
