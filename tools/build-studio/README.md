# Build the bundled Diagram Studio

`plugins/diagram-architect/skills/diagram-architect/assets/diagram-studio.html` is generated from the sources in `studio/`. It is one self-contained file: the engine, templates, help, app and a 328-icon Lucide subset, with no minification.

After changing anything in `studio/`, rebuild it (Node.js 18 or later):

```bash
node tools/build-studio/build.js
```

Keep the plugin folder under 500 KiB in total, which the Anthropic directory requires.
