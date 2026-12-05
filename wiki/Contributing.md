# Contributing

Suggestions and fixes are welcome.

1. **Discuss first.** Open an [issue](https://github.com/matteys001/Diagram-Studio/issues/new) describing the change.
2. **Keep the plugin small.** Under `plugins/diagram-architect/`, keep only Markdown, JSON, images and the bundled `assets/diagram-studio.html`, all under 500 KiB. Put source code in `studio/` (web app) or `tools/` (renderer and build).
3. **New templates:**
   - Add a section to `references/diagram-types.md`, with the diagram code in a fenced text block.
   - Add the same template to `studio/templates-v2.js` and `tools/renderer/templates.js`.
4. **Engine changes:** keep `studio/engine-v2.js` and `tools/renderer/engine.js` identical.
5. **Rebuild the bundled studio** after any change in `studio/`: `node tools/build-studio/build.js`.
6. **Release:** raise `version` in `plugins/diagram-architect/.claude-plugin/plugin.json` and add a CHANGELOG entry.
