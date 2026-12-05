# Contributing

Suggestions and fixes are welcome.

1. **Discuss first.** Open an [issue](https://github.com/matteys001/Diagram-Studio/issues/new) describing the change.
2. **Keep the plugin code-free.** Everything under `plugins/diagram-architect/` must be Markdown, JSON or images, which the Anthropic directory requires. Put code in `studio/` (web app) or `tools/renderer/` (command-line renderer).
3. **New templates:**
   - Add a Markdown file to `plugins/diagram-architect/skills/diagram-architect/assets/templates/`, with the diagram code in a fenced text block.
   - Add the same template to `studio/templates-v2.js` and `tools/renderer/templates.js`.
4. **Engine changes:** keep `studio/engine-v2.js` and `tools/renderer/engine.js` identical.
5. **Release:** raise `version` in `plugins/diagram-architect/.claude-plugin/plugin.json` and add a CHANGELOG entry.
