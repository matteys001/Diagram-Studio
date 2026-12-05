// Builds the self-contained diagram-studio.html that the skill publishes as an artifact,
// from the studio/ sources. Run from anywhere: node tools/build-studio/build.js [output-path]
// Builds one self-contained diagram-studio.html from the studio sources, with a curated Lucide icon subset.
global.document = {}; global.window = global;
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), S = path.join(ROOT, 'studio') + path.sep;
const lucide = require(path.join(S, 'vendor', 'lucide.min.js'));
require(S + 'help-v2.js'); const T = require(S + 'templates-v2.js'); const E = require(S + 'engine-v2.js');
const kebab = k => k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();
const pas = n => n.replace(/(^|-)([a-z0-9])/g, (m, a, b) => b.toUpperCase());
const want = new Set();
const src = ['app-v2.js', 'index.html', 'help-v2.js'].map(f => fs.readFileSync(S + f, 'utf8')).join('\n');
for (const m of src.matchAll(/'([a-z][a-z0-9-]+)'/g)) if (lucide.icons[pas(m[1])]) want.add(pas(m[1]));
for (const m of src.matchAll(/data-i="([a-z0-9-]+)"/g)) want.add(pas(m[1]));
Object.values(E.ICON_ALIAS).forEach(n => want.add(pas(n)));
T.forEach(t => { for (const m of t.dsl.matchAll(/icon:\s*([a-z0-9-]+)/g)) { const n = E.ICON_ALIAS[m[1]] || m[1]; want.add(pas(n)); } });
window.DS_HELP.components.forEach(c => c.attrs.icon && want.add(pas(c.attrs.icon)));
// extra icons architects commonly need
('server server-cog server-crash database database-backup database-zap hard-drive hard-drive-download cloud cloud-cog cloud-upload cloud-download cloud-off cloudy cpu memory-stick microchip ' +
 'container box boxes package package-check layers layers-2 layout-dashboard layout-grid app-window monitor laptop tablet smartphone watch tv printer router network wifi signal antenna satellite radio cable plug ' +
 'globe earth map map-pin compass navigation building building-2 factory warehouse store landmark school hospital home house ' +
 'user users user-check user-cog user-plus user-round users-round contact id-card badge badge-check fingerprint scan-face key key-round lock lock-open shield shield-check shield-alert shield-off brick-wall ' +
 'mail inbox send message-square message-circle messages-square phone phone-call headphones bell bell-ring megaphone rss ' +
 'file file-text files file-code file-json file-spreadsheet file-check folder folder-open archive clipboard clipboard-list notebook book book-open library scroll-text ' +
 'chart-bar chart-line chart-pie chart-area trending-up trending-down activity gauge timer clock calendar calendar-clock hourglass alarm-clock ' +
 'workflow git-branch git-merge git-pull-request git-commit-horizontal github gitlab code code-xml terminal braces bug wrench hammer settings settings-2 cog sliders-horizontal toggle-left ' +
 'zap bolt flame sparkles bot brain cpu wand-sparkles lightbulb rocket target flag trophy award star heart thumbs-up ' +
 'shopping-cart shopping-bag credit-card wallet receipt banknote coins dollar-sign euro indian-rupee piggy-bank handshake briefcase ' +
 'truck plane ship car bike train-front bus package-open ticket life-buoy siren triangle-alert circle-alert info circle-help check circle-check x circle-x ban ' +
 'refresh-cw repeat rotate-ccw undo-2 redo-2 arrow-right arrow-left arrow-up arrow-down arrow-left-right arrows-up-from-line move split merge filter funnel search scan-search eye eye-off ' +
 'link unlink share share-2 upload download external-link webhook waypoints route door-open log-in log-out power plug-zap battery leaf recycle snowflake waves sun moon ' +
 'square circle triangle diamond hexagon pentagon octagon star shapes type text-cursor-input list list-checks table rows-3 columns-2 columns-3 grid-3x3 kanban ' +
 'image camera video film mic music palette pen pencil pencil-ruler ruler scissors paperclip pin tag tags bookmark hash at-sign ' +
 'heart-pulse stethoscope pill graduation-cap scale gavel vote landmark church').split(/\s+/).forEach(n => { if (lucide.icons[pas(n)]) want.add(pas(n)); });
const icons = {}; [...want].sort().forEach(k => { if (lucide.icons[k]) icons[k] = lucide.icons[k]; });
const shapes = {}; Object.keys(icons).forEach(k => { shapes[k] = icons[k][2]; });
const iconJs = '/* Icons: subset of Lucide v0.460.0 — ISC License, Copyright (c) Lucide Contributors (https://lucide.dev). See NOTICE.\n   Each entry lists the shapes inside one 24x24 icon; the shared SVG attributes are added below. */\n' +
  'window.lucide = { icons: {} };\n(function (shapes) {\n  for (const name in shapes) window.lucide.icons[name] = [\'svg\', {}, shapes[name]];\n})(' +
  JSON.stringify(shapes).replace(/\],"/g, '],\n"') + ');';
let html = fs.readFileSync(S + 'index.html', 'utf8');
const inline = (tag, code) => { if (!html.includes(tag)) throw new Error('missing ' + tag); html = html.replace(tag, () => '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script>'); };
inline('<script src="vendor/lucide.min.js"></script>', iconJs);
inline('<script src="engine-v2.js"></script>', fs.readFileSync(S + 'engine-v2.js', 'utf8'));
inline('<script src="templates-v2.js"></script>', fs.readFileSync(S + 'templates-v2.js', 'utf8'));
inline('<script src="help-v2.js"></script>', fs.readFileSync(S + 'help-v2.js', 'utf8'));
html = html.replace('<script src="app-v2.js"></script>', () => '<!-- DIAGRAM SEED: Claude replaces the text between the two markers below with diagram code (write each "<" as \\u003c). Leave it empty to open the start screen. -->\n<script type="text/plain" id="ds-seed">\n=== SEED START ===\n=== SEED END ===\n</script>\n<script>\n' + fs.readFileSync(S + 'app-v2.js', 'utf8') + '\n</script>');
html = html.replace('<link rel="artifact-thumbnail" href="thumb.png">\n', '');
const OUT = process.argv[2] || path.join(ROOT, 'plugins', 'diagram-architect', 'skills', 'diagram-architect', 'assets', 'diagram-studio.html');
fs.writeFileSync(OUT, html);
console.log('icons', Object.keys(icons).length, 'bytes', Buffer.byteLength(html));
