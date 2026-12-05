# Changelog

## 1.0.2 — 2026-12-05
- Added Documentation, Support, Privacy Policy and Terms of Service documents.
- Added directory listing fields (documentationUrl, supportUrl, privacyPolicyUrl, termsOfServiceUrl, icon) to plugin.json; category and tags to the marketplace entry.

## 1.0.1 — 2026-12-05
- Moved the plugin to `plugins/diagram-architect/` so it holds only Markdown, JSON and images, as the Anthropic directory requires.
- Templates are now Markdown files.
- The skill no longer runs scripts.
- Moved the renderer to `tools/renderer/` (optional, outside the plugin).
- Removed the PlantUML code sample from export-formats.md and replaced it with a prose mapping.

## 1.0.0 — 2026-12-05
- diagram-architect skill:
  - SKILL.md plus five reference guides
  - 23 templates covering 20 diagram types
  - CLI renderer (SVG, PNG, draw.io, Mermaid, `--check` validation)
- Diagram Studio web app:
  - Canvas, Split and Code views; drag-to-connect ports, alignment guides, multi-select, copy/paste, group/ungroup, resize, minimap
  - Autosave with My Diagrams, folders, stars and lifecycle status (Draft / In review / Approved / Archived)
  - AI Create / Modify / Review / Explain with preview and diff, when opened as a Claude artifact
  - Contextual help, guided tour, command palette
