#!/usr/bin/env node
/* Diagram Architect — command-line renderer.
   Usage:
     node render.js <input.dsl> [--out <basename>] [--formats svg,drawio,mermaid,png] [--theme light|dark] [--check]
     node render.js --template <id> --out <basename>       (render a bundled template)
     node render.js --list                                  (list bundled templates)
   Outputs:  <basename>.svg  <basename>.drawio  <basename>.md (Mermaid)  <basename>.png (needs rsvg-convert, or the 'sharp' package)
   Icons:    install once with `npm i lucide@0.460.0` next to this script (or anywhere on NODE_PATH) for 1,700+ icons; without it diagrams render without icons.
   Exit code 2 when --check finds errors. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const E = require(path.join(__dirname, 'engine.js'));
const T = require(path.join(__dirname, 'templates.js'));

function loadIcons() {
  const tries = ['lucide', path.join(__dirname, 'node_modules', 'lucide'), path.join(process.cwd(), 'node_modules', 'lucide')];
  for (const t of tries) { try { global.document = global.document || {}; const l = require(t); if (l && l.icons) return l.icons; } catch (e) { /* next */ } }
  return null;
}
const args = process.argv.slice(2); const opt = {}; const pos = [];
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a.startsWith('--')) { const k = a.slice(2); const n = args[i + 1]; if (n && !n.startsWith('--')) { opt[k] = n; i++; } else opt[k] = true; } else pos.push(a); }

if (opt.list) { T.forEach(t => console.log(t.id.padEnd(24), t.cat.padEnd(15), t.level, t.cx.padEnd(8), t.name)); process.exit(0); }
let src;
if (opt.template) { const t = T.find(x => x.id === opt.template); if (!t) { console.error('Unknown template: ' + opt.template + ' (use --list)'); process.exit(1); } src = t.dsl; }
else if (pos[0]) src = fs.readFileSync(pos[0], 'utf8');
else { console.error('Usage: node render.js <input.dsl> [--out name] [--formats svg,drawio,mermaid,png] [--check]'); process.exit(1); }

const icons = loadIcons(); if (icons) E.setIcons(icons); else console.warn('note: lucide not installed — rendering without icons (npm i lucide@0.460.0)');
const ast = E.parse(src); const issues = E.lint(ast);
issues.forEach(([lv, m]) => console.log(`[${lv}] ${m}`));
if (opt.check) process.exit(issues.some(i => i[0] === 'error') ? 2 : 0);

const L = E.layout(ast); const sc = E.build(ast, L, {}, {});
const base = opt.out || (pos[0] ? pos[0].replace(/\.[^.]+$/, '') : opt.template);
const formats = String(opt.formats || 'svg,drawio,mermaid').split(',').map(s => s.trim());
const theme = opt.theme === 'dark' ? 'dark' : 'light';
const svg = E.toSVG(sc, theme, {});
const written = [];
if (formats.includes('svg') || formats.includes('png')) { fs.writeFileSync(base + '.svg', svg); written.push(base + '.svg'); }
if (formats.includes('drawio')) { fs.writeFileSync(base + '.drawio', E.toDrawio(sc, ast.meta.title)); written.push(base + '.drawio'); }
if (formats.includes('mermaid')) { fs.writeFileSync(base + '.md', '# ' + (ast.meta.title || 'Diagram') + '\n\n```mermaid\n' + E.toMermaid(ast) + '\n```\n'); written.push(base + '.md'); }
if (formats.includes('png')) {
  const w = Math.min(4000, sc.w * 2);
  try { cp.execFileSync('rsvg-convert', ['-w', String(w), base + '.svg', '-o', base + '.png']); written.push(base + '.png'); }
  catch (e) { try { const sharp = require('sharp'); sharp(Buffer.from(svg)).resize({ width: w }).png().toFile(base + '.png').then(() => console.log('wrote ' + base + '.png')); }
    catch (x) { console.warn('PNG skipped: install rsvg-convert (librsvg2-bin) or `npm i sharp`'); } }
}
console.log(`${ast.meta.type} · ${ast.kind} · ${(ast.order.length || ast.parts.length)} elements · ${sc.w}×${sc.h}px`);
written.forEach(f => console.log('wrote ' + f));
