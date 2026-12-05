/* Diagram Studio engine — DSL parser, auto-layout, scene model, SVG / draw.io / Mermaid exporters.
   Pure functions, no DOM required (text measurement and icons are injectable). */
(function (G) {
'use strict';

/* ---------- palette & helpers ---------- */
const PAL = {blue:'#2563eb',sky:'#0284c7',green:'#16a34a',lime:'#65a30d',red:'#dc2626',orange:'#ea580c',amber:'#d97706',yellow:'#ca8a04',
  purple:'#7c3aed',violet:'#7c3aed',pink:'#db2777',teal:'#0d9488',cyan:'#0891b2',indigo:'#4f46e5',gray:'#64748b',grey:'#64748b',
  slate:'#475569',black:'#1f2937',brown:'#92400e',salesforce:'#0176d3',aws:'#ff9900',azure:'#0078d4',gcp:'#4285f4',mulesoft:'#00a0df',
  tableau:'#e97627',slack:'#611f69',snowflake:'#29b5e8',databricks:'#ff3621',kafka:'#334155',sap:'#0a6ed1',oracle:'#c74634',servicenow:'#62d84e',workday:'#f38b00'};
const DEFAULT_C = '#3b5bdb';
const col = c => !c ? null : (PAL[String(c).toLowerCase()] || (/^#[0-9a-f]{3,8}$/i.test(c) ? c : null));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function hex2rgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h.slice(0,6),16);return[(n>>16)&255,(n>>8)&255,n&255];}
function mix(a,b,t){const A=hex2rgb(a),B=hex2rgb(b);return'#'+A.map((v,i)=>Math.round(v*t+B[i]*(1-t)).toString(16).padStart(2,'0')).join('');}
const r1 = v => Math.round(v * 10) / 10;

/* ---------- injectable text measure & icons ---------- */
let measureFn = (t, size, bold) => String(t).length * size * (bold ? 0.6 : 0.56);
let ICONS = null;
const ICON_ALIAS = {
  db:'database',sql:'database',postgres:'database',postgresql:'database',mysql:'database',oracle:'database',mongodb:'database',dynamodb:'database',rds:'database',datastore:'database',
  cache:'database-zap',redis:'database-zap',memcached:'database-zap',queue:'inbox',sqs:'inbox',mq:'inbox',rabbitmq:'inbox',kafka:'waypoints',stream:'waypoints',kinesis:'waypoints',
  eventbus:'waypoints','event-bus':'waypoints',events:'waypoints',pubsub:'waypoints',lambda:'zap',function:'zap',faas:'zap',serverless:'zap',api:'webhook',rest:'webhook',
  'api-gateway':'door-open',gateway:'door-open',apigw:'door-open',lb:'split',loadbalancer:'split','load-balancer':'split',alb:'split',elb:'split',cdn:'globe',dns:'globe',internet:'earth',
  web:'app-window',browser:'app-window',webapp:'app-window',spa:'app-window',mobile:'smartphone',ios:'smartphone',android:'smartphone',desktop:'monitor',
  k8s:'container',kubernetes:'container',pod:'box',docker:'container',vm:'server',ec2:'server',compute:'cpu',storage:'hard-drive',s3:'archive',bucket:'archive',blob:'archive',
  'data-lake':'waves',lake:'waves',warehouse:'warehouse',dwh:'warehouse',snowflake:'snowflake',analytics:'chart-line',bi:'chart-bar',dashboard:'layout-dashboard',report:'chart-bar',
  security:'shield-check',auth:'key-round',idp:'fingerprint',sso:'fingerprint',iam:'shield',firewall:'brick-wall',waf:'shield',vpn:'lock',secrets:'key',vault:'vault',
  user:'user',users:'users',customer:'user',person:'user',admin:'user-cog',agent:'bot',ai:'sparkles',llm:'brain',ml:'brain',model:'brain',bot:'bot',chatbot:'message-square',
  email:'mail',sms:'message-square',notification:'bell',push:'bell',salesforce:'cloud',crm:'contact',erp:'building-2',sap:'building-2',payment:'credit-card',billing:'receipt',
  monitoring:'activity',observability:'activity',logs:'scroll-text',logging:'scroll-text',metrics:'gauge',alert:'siren',ci:'git-branch',cd:'rocket',git:'git-branch',github:'git-branch',
  router:'router',switch:'network',network:'network',wifi:'wifi',vpc:'cloud',region:'map-pin',az:'map',subnet:'layers',integration:'cable',mulesoft:'cable',esb:'cable',etl:'repeat',
  batch:'files',file:'file-text',document:'file-text',doc:'file-text',ftp:'folder',sftp:'folder',search:'search',elastic:'search',scheduler:'calendar-clock',cron:'clock',
  workflow:'workflow',process:'workflow',rules:'gavel',service:'server-cog',microservice:'box',supplier:'factory',factory:'factory',truck:'truck',shipping:'truck',store:'store',
  order:'shopping-cart',cart:'shopping-cart',inventory:'package',product:'package',ticket:'ticket',case:'life-buoy',incident:'siren',change:'refresh-cw',problem:'bug',knowledge:'book-open',
  cmdb:'library',phone:'phone',call:'phone',contact:'contact',finance:'landmark',bank:'landmark',ledger:'book-open',money:'coins',approval:'badge-check',timer:'timer',clock:'clock'};
function iconNode(name) {
  if (!ICONS || !name) return null;
  const k = String(name).toLowerCase().trim(); const nm = ICON_ALIAS[k] || k;
  const pas = nm.replace(/(^|[-_ ])([a-z0-9])/g, (m, a, b) => b.toUpperCase());
  return ICONS[pas] || (ICON_ALIAS[nm] ? null : null);
}
function iconSVG(name, x, y, s, stroke) {
  const n = iconNode(name); if (!n) return '';
  const kids = (n[2] || []).map(c => '<' + c[0] + ' ' + Object.entries(c[1]).map(([k, v]) => k + '="' + esc(v) + '"').join(' ') + '/>').join('');
  return `<svg x="${r1(x)}" y="${r1(y)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${kids}</svg>`;
}

/* ---------- parser ---------- */
const META = /^(title|description|type|direction|level|style|author|date|version|autonumber|edges|status|audience|notation|spacing|subtitle|owner|legend)\s*:\s*(.*)$/i;
const OPS = ['<-->', '<->', '-->', '<--', '->', '<-', '<>', '==>', '..>', '--', '>', '<', '-'];
const OPRE = /\s(<-->|<->|-->|<--|->|<-|<>|==>|\.\.>|--|>|<|-)\s/;
const TYPES = {architecture:'graph',flow:'graph',flowchart:'graph',context:'graph',c4:'graph',container:'graph',component:'graph',block:'graph',functional:'graph',enterprise:'graph',
  integration:'graph',microservices:'graph',deployment:'graph',cloud:'graph',network:'graph',dfd:'graph',dataflow:'graph',capability:'graph',mindmap:'graph',state:'graph',
  swimlane:'lanes',bpmn:'lanes',sequence:'sequence',erd:'erd',er:'erd',datamodel:'erd',sipoc:'sipoc',vsm:'vsm',valuestream:'vsm'};

function parseAttrs(s) {
  const o = {}; if (!s) return o; let parts = [], cur = '', q = null;
  for (const ch of s) { if (q) { if (ch === q) q = null; cur += ch; } else if (ch === '"' || ch === "'") { q = ch; cur += ch; } else if (ch === ',') { parts.push(cur); cur = ''; } else cur += ch; }
  parts.push(cur);
  for (let p of parts) { p = p.trim(); if (!p) continue; const i = p.indexOf(':');
    if (i < 0) { o[p.toLowerCase()] = true; continue; }
    o[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim().replace(/^["']|["']$/g, ''); }
  return o;
}
function splitLine(t) { // -> {body, attrs, open}
  let open = false; if (/\{\s*$/.test(t)) { open = true; t = t.replace(/\{\s*$/, '').trim(); }
  let attrs = {};
  const isAttr = s => /:/.test(s) || /^\s*(norank|optional|thick|dashed|dotted|zero|bold)(\s*,\s*(norank|optional|thick|dashed|dotted|zero|bold))*\s*$/i.test(s);
  let m = t.match(/^(.*?)\s*\[([^\[\]]*)\]\s*$/);
  if (m && isAttr(m[2])) { t = m[1].trim(); attrs = parseAttrs(m[2]); }
  else { m = t.match(/^(.*?)\s*\[([^\[\]]*)\]\s*(:.*)$/); if (m && isAttr(m[2]) && !/:/.test(m[1].split(/\s(?:<-->|<->|-->|<--|->|<-|<>|==>|\.\.>|--|>|<|-)\s/).pop() || '')) { t = (m[1].trim() + m[3]); attrs = parseAttrs(m[2]); } }
  return { body: t, attrs, open };
}
const opStyle = op => ({ arrowEnd: /[>]$/.test(op) && op !== '<>' || op === '<>' || op === '<->' || op === '<-->',
  arrowStart: /^</.test(op), dash: /--/.test(op) && op !== '--' ? 'dashed' : op === '--' ? 'dashed' : op === '..>' ? 'dotted' : 'solid', thick: op === '==>', op });

function parse(src) {
  src = String(src || '').replace(/\r/g, '');
  const tm = src.match(/^\s*type\s*:\s*([\w-]+)/im); const typeName = (tm ? tm[1] : 'architecture').toLowerCase();
  const kind = TYPES[typeName] || 'graph';
  const ast = { meta: { type: typeName }, kind, nodes: {}, order: [], groups: {}, gorder: [], edges: [], legend: [], seq: [], parts: [], sipoc: {}, errors: [], errLines: [] };
  const root = { id: '__root', name: '', parent: null, items: [], attrs: {}, depth: 0 }; ast.root = root;
  const stack = [root]; let declIx = 0;
  const lines = src.split('\n');
  const ensureNode = (name, grp, attrs, line, implicit) => {
    name = name.trim(); if (!name) return null;
    if (ast.groups[name] && !ast.nodes[name]) return ast.groups[name];
    let n = ast.nodes[name];
    if (!n) { n = ast.nodes[name] = { id: name, name, attrs: {}, group: grp, implicit: !!implicit, line: implicit ? -1 : line, first: line, ix: declIx++, fields: [] }; ast.order.push(name); grp.items.push({ t: 'n', id: name }); }
    else if (!implicit && n.implicit) { const og = n.group; og.items = og.items.filter(x => !(x.t === 'n' && x.id === name)); n.group = grp; grp.items.push({ t: 'n', id: name }); n.implicit = false; n.line = line; }
    else if (!implicit && n.line < 0) n.line = line;
    Object.assign(n.attrs, attrs || {}); return n;
  };
  const seqPart = (name, attrs, line) => { name = name.trim(); let p = ast.parts.find(x => x.id === name); if (!p) { p = { id: name, name, attrs: {}, line: -1 }; ast.parts.push(p); } if (line != null && p.line < 0) p.line = line; Object.assign(p.attrs, attrs || {}); return p; };
  lines.forEach((raw, li) => {
    let t = raw.trim(); if (!t || t.startsWith('//') || t.startsWith('#')) return;
    const top = stack[stack.length - 1];
    if (t === '}') { if (stack.length > 1) { const g = stack.pop(); if (kind === 'sequence') ast.seq.push({ k: 'end' }); } else { ast.errors.push('Line ' + (li + 1) + ': “}” has no matching “{”'); ast.errLines.push(li); } return; }
    const mm = t.match(META);
    if (mm && stack.length === 1 && !(kind === 'sequence' && OPRE.test(' ' + t + ' '))) {
      const k = mm[1].toLowerCase(), v = mm[2].trim();
      if (k === 'legend' && v.includes('=')) { const [a, b] = v.split('='); ast.legend.push({ c: a.trim(), label: b.trim() }); }
      else ast.meta[k] = v; return;
    }
    if (kind === 'sipoc') { const s = t.match(/^(suppliers|inputs|process|outputs|customers)\s*:\s*(.*)$/i);
      if (s) { ast.sipoc[s[1].toLowerCase()] = s[2].split(';').map(x => x.trim()).filter(Boolean); return; } }
    if (kind === 'sequence') {
      let b = t.match(/^(loop|alt|opt|par|critical|break|group|region)\b\s*(.*?)\s*\{\s*$/i);
      if (b) { stack.push({ seq: true, line: li }); ast.seq.push({ k: 'start', type: b[1].toLowerCase(), label: b[2] }); return; }
      b = t.match(/^\}?\s*(else|and)\b\s*(.*?)\s*\{?\s*$/i);
      if (b && /^\}?\s*(else|and)\b/i.test(t)) { ast.seq.push({ k: 'else', label: b[2] }); return; }
      b = t.match(/^note\s+(over|left of|right of)\s+([^:]+):\s*(.*)$/i);
      if (b) { const ps = b[2].split(',').map(x => seqPart(x).id); ast.seq.push({ k: 'note', pos: b[1].toLowerCase(), ps, text: b[3] }); return; }
      b = t.match(/^(activate|deactivate)\s+(.+)$/i); if (b) { ast.seq.push({ k: b[1].toLowerCase(), p: seqPart(b[2]).id }); return; }
      b = t.match(/^(actor|participant|database|queue|boundary|control|entity)\s+(.+)$/i);
      if (b && !OPRE.test(' ' + b[2] + ' ')) { const s = splitLine(b[2]); const sh = { actor: 'person', database: 'cylinder', queue: 'queue' }[b[1].toLowerCase()]; if (sh && !s.attrs.shape) s.attrs.shape = sh; seqPart(s.body, s.attrs, li); return; }
      const s = splitLine(t); let body = s.body, label = '';
      if (OPRE.test(' ' + body.split(':')[0] + ' ')) { const ci = body.indexOf(':'); if (ci >= 0) { label = body.slice(ci + 1).trim(); body = body.slice(0, ci).trim(); }
        const p = (' ' + body + ' ').split(OPRE).map(x => x.trim()); if (p.length >= 3) { const a = seqPart(p[0]).id, c = seqPart(p[2]).id; ast.seq.push({ k: 'msg', from: a, to: c, label, ...opStyle(p[1]), attrs: s.attrs }); return; } }
      seqPart(s.body, s.attrs, li); return;
    }
    const s = splitLine(t);
    if (kind === 'erd' && top.table) { // field line inside table
      const f = s.body.split(/\s+/); const fld = { name: f[0], type: f[1] || '', flags: f.slice(2).map(x => x.toLowerCase()).concat(Object.keys(s.attrs)) };
      top.table.fields.push(fld); stack.push({ dummy: true }); stack.pop(); return;
    }
    if (s.open) {
      if (kind === 'erd') { const n = ensureNode(s.body, root, s.attrs, li, false); n.fields = []; stack.push({ table: n, items: [], line: li, name: n.name }); return; }
      const name = s.body.trim(); let g = ast.groups[name];
      if (!g) { g = ast.groups[name] = { id: name, name, parent: top, items: [], attrs: s.attrs, depth: (top.depth || 0) + 1, line: li }; ast.gorder.push(name); top.items.push({ t: 'g', id: name }); }
      stack.push(g); return;
    }
    let body = s.body, label = '';
    const head = body.split(/:\s/)[0];
    if (OPRE.test(' ' + head + ' ')) {
      const ci = body.search(/:\s|:$/); if (ci >= 0) { label = body.slice(ci + 1).trim(); body = body.slice(0, ci).trim(); }
      const parts = (' ' + body + ' ').split(OPRE).map(x => x.trim());
      const grp = top.table || top.seq ? root : top;
      for (let i = 0; i + 2 < parts.length; i += 2) {
        const A = parts[i].split(',').map(x => x.trim()).filter(Boolean), B = parts[i + 2].split(',').map(x => x.trim()).filter(Boolean);
        for (const a of A) for (const b of B) {
          const ea = { from: a, to: b, label: i + 3 >= parts.length - 1 ? label : '', ...opStyle(parts[i + 1]), attrs: s.attrs, line: li };
          if (kind === 'erd') { const [ta, fa] = a.split('.'), [tb, fb] = b.split('.'); ea.from = ta; ea.to = tb; ea.ff = fa; ea.tf = fb;
            ensureNode(ta, root, {}, li, true); ensureNode(tb, root, {}, li, true); }
          else { ensureNode(a, grp, {}, li, true); ensureNode(b, grp, {}, li, true); }
          ast.edges.push(ea);
        }
      }
      return;
    }
    ensureNode(body, top.items ? top : root, s.attrs, li, false);
  });
  if (stack.length > 1) { stack.slice(1).forEach(g => { const ln = g.line != null ? g.line : g.table ? g.table.line : null; ast.errors.push((ln != null ? 'Line ' + (ln + 1) + ': ' : '') + '“{” is never closed — add a “}”' + (g.name ? ' for ' + g.name : '')); if (ln != null) ast.errLines.push(ln); }); }
  if (TYPES[typeName] == null && tm) { ast.errors.push('Unknown type “' + typeName + '” — rendering as architecture'); }
  return ast;
}

/* ---------- text & node sizing ---------- */
function wrap(text, max, size, bold) {
  const words = String(text || '').split(/\s+/).filter(Boolean); const out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measureFn(t, size, bold) > max && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out.length ? out : [''];
}
const LBL = n => n.attrs.label || n.name;
const SUB = n => n.attrs.tech || n.attrs.note || n.attrs.desc || n.attrs.description || '';
const VSMKEYS = [['ct', 'C/T'], ['co', 'C/O'], ['uptime', 'Uptime'], ['ops', 'Operators'], ['batch', 'Batch'], ['fpy', 'FPY'], ['shifts', 'Shifts'], ['takt', 'Takt']];
function shapeOf(n, kind) {
  let s = (n.attrs.shape || '').toLowerCase();
  if (!s) { const ic = String(n.attrs.icon || '').toLowerCase();
    if (kind === 'erd') s = 'table'; else if (['db', 'database', 'postgres', 'mysql', 'oracle', 'datastore'].includes(ic)) s = 'cylinder';
    else if (['user', 'person', 'customer', 'actor'].includes(ic)) s = 'person'; else s = 'card'; }
  const al = { database: 'cylinder', db: 'cylinder', actor: 'person', user: 'person', decision: 'diamond', gateway: 'gateway-x', xor: 'gateway-x', and: 'gateway-plus', parallel: 'gateway-plus',
    or: 'gateway-o', inclusive: 'gateway-o', event: 'start', circle: 'start', io: 'parallelogram', terminal: 'stadium', pill: 'stadium', task: 'rounded', box: 'rect', square: 'rect', data: 'document' };
  return al[s] || s;
}
const BELOW = new Set(['person', 'start', 'end', 'timer', 'message', 'intermediate', 'diamond', 'gateway-x', 'gateway-plus', 'gateway-o', 'inventory']);
function sizeNode(n, kind) { sizeNode0(n, kind); const W = +n.attrs.w || +n.attrs.width, H = +n.attrs.h || +n.attrs.height;
  if (W > 0 && !BELOW.has(n.shape)) n.w = Math.max(n.w, Math.min(1200, W)); if (H > 0 && !BELOW.has(n.shape)) n.h = Math.max(n.h, Math.min(900, H)); return n; }
function sizeNode0(n, kind) {
  const sh = shapeOf(n, kind); n.shape = sh; const lab = LBL(n), sub = SUB(n);
  n.lines = wrap(lab, sh === 'table' ? 260 : 150, 13, true); n.sub = sub ? wrap(sub, 160, 11, false) : [];
  const tw = Math.max(...n.lines.map(l => measureFn(l, 13, true)), ...n.sub.map(l => measureFn(l, 11, false)), 0);
  const th = n.lines.length * 16 + n.sub.length * 14;
  const hasIcon = !!iconNode(n.attrs.icon);
  if (sh === 'table') { const fw = Math.max(0, ...n.fields.map(f => measureFn(f.name, 12, false) + measureFn(f.type, 11, false) + 56));
    n.w = Math.max(190, tw + 48, fw + 24); n.h = 34 + Math.max(1, n.fields.length) * 22 + 4; return n; }
  if (BELOW.has(sh)) { const core = sh === 'person' ? 46 : sh === 'inventory' ? 40 : sh.startsWith('gateway') || sh === 'diamond' ? 50 : 38;
    n.core = core; n.w = Math.max(core + 10, tw + 8); n.h = core + 8 + th; return n; }
  if (sh === 'cylinder') { n.w = Math.max(120, tw + 36); n.h = Math.max(78, th + 40 + (hasIcon ? 20 : 0)); return n; }
  if (sh === 'queue') { n.w = Math.max(140, tw + 60); n.h = Math.max(56, th + 24); return n; }
  if (sh === 'cloud') { n.w = Math.max(140, tw + 70); n.h = Math.max(84, th + 48); return n; }
  if (sh === 'hexagon') { n.w = Math.max(130, tw + 56); n.h = Math.max(60, th + 26); return n; }
  if (sh === 'parallelogram') { n.w = Math.max(130, tw + 56); n.h = Math.max(54, th + 24); return n; }
  if (sh === 'text') { n.w = tw + 8; n.h = th + 4; return n; }
  if (sh === 'factory') { n.w = Math.max(120, tw + 24); n.h = 74 + th; return n; }
  if (sh === 'process' && kind === 'vsm') { n.vsm = VSMKEYS.filter(([k]) => n.attrs[k] != null).map(([k, l]) => l + ' = ' + n.attrs[k]);
    n.w = Math.max(140, tw + 28, ...n.vsm.map(v => measureFn(v, 11) + 20)); n.h = 36 + th + n.vsm.length * 15 + (n.vsm.length ? 10 : 0); return n; }
  const iconW = hasIcon && sh !== 'stadium' ? 40 : 0;
  n.w = Math.max(sh === 'stadium' ? 110 : 140, tw + 32 + iconW); n.h = Math.max(sh === 'stadium' ? 44 : 56, th + 24) + (sh === 'document' ? 8 : 0) + (sh === 'browser' ? 14 : 0);
  return n;
}

/* ---------- graph layout (abstract: rank along x, bands along y) ---------- */
const XF = { right: [(x, y) => [x, y], (X, Y) => [X, Y]], down: [(x, y) => [y, x], (X, Y) => [Y, X]],
  left: [(x, y) => [-x, y], (X, Y) => [-X, Y]], up: [(x, y) => [y, -x], (X, Y) => [-Y, X]] };
function xfRect(f, r) { const a = f(r.x, r.y), b = f(r.x + r.w, r.y + r.h); return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) }; }

function layoutGraph(ast) {
  const lanes = ast.kind === 'lanes'; const erd = ast.kind === 'erd';
  let dir = (ast.meta.direction || (lanes || erd || ast.kind === 'vsm' ? 'right' : 'right')).toLowerCase();
  if (!XF[dir]) dir = 'right'; if (lanes) dir = 'right';
  const ids = ast.order; const N = ast.nodes;
  ids.forEach(id => sizeNode(N[id], ast.kind));
  const vert = dir === 'down' || dir === 'up';
  const AW = id => vert ? N[id].h : N[id].w, AH = id => vert ? N[id].w : N[id].h;
  // ranks with cycle breaking
  const out = {}, inn = {}; ids.forEach(i => { out[i] = []; inn[i] = []; });
  ast.edges.forEach(e => { if (N[e.from] && N[e.to] && e.from !== e.to && !(e.attrs && e.attrs.norank)) { out[e.from].push(e.to); } });
  const state = {}, dag = {}; ids.forEach(i => dag[i] = []);
  const dfs = u => { state[u] = 1; for (const v of out[u]) { if (state[v] === 1) continue; dag[u].push(v); if (!state[v]) dfs(v); } state[u] = 2; };
  ids.filter(i => !ast.edges.some(e => e.to === i && N[e.from])).concat(ids).forEach(i => { if (!state[i]) dfs(i); });
  ids.forEach(u => dag[u].forEach(v => inn[v].push(u)));
  const rank = {}; const visit = (u, seen) => { if (rank[u] != null) return rank[u]; let r = 0; for (const p of inn[u]) r = Math.max(r, visit(p) + 1); return rank[u] = r; };
  ids.forEach(i => visit(i));
  // pull sources toward their first successor (keeps leaf sources close)
  ids.forEach(u => { if (!inn[u].length && dag[u].length) { const m = Math.min(...dag[u].map(v => rank[v])); rank[u] = Math.max(rank[u], m - 1); } });
  ids.forEach(u => { const r = N[u].attrs.rank; if (r != null && !isNaN(+r)) rank[u] = +r; });
  const R = Math.max(0, ...ids.map(i => rank[i])) + 1;
  // gaps
  const maxDepth = Math.max(0, ...ast.gorder.map(g => ast.groups[g].depth));
  const maxLab = Math.max(0, ...ast.edges.map(e => measureFn(e.label || '', 11)));
  const sp = ast.meta.spacing === 'compact' ? 0.8 : ast.meta.spacing === 'loose' ? 1.3 : 1;
  const mainGap = Math.min(240, Math.max(vert ? 70 : 86, maxLab + 44) + (vert ? 26 : 16) * maxDepth) * sp;
  const crossGap = 26 * sp, bandGap = 22 * sp, PADS = lanes ? 18 : 40, PADE = lanes ? 18 : 18;
  // columns
  const colW = Array(R).fill(0); ids.forEach(i => colW[rank[i]] = Math.max(colW[rank[i]], AW(i)));
  const laneHead = lanes ? 48 + 30 * Math.max(0, maxDepth - 1) : 0;
  const colX = []; let acc = laneHead + (lanes ? 24 : 0); for (let r = 0; r < R; r++) { colX[r] = acc; acc += colW[r] + mainGap; }
  // bands
  const pos = {}; const segs = []; const bandExt = {};
  const rrOf = g => { if (g._rr) return g._rr; let a = 1e9, b = -1e9; g.items.forEach(it => { if (it.t === 'n') { a = Math.min(a, rank[it.id]); b = Math.max(b, rank[it.id]); } else { const r = rrOf(ast.groups[it.id]); a = Math.min(a, r[0]); b = Math.max(b, r[1]); } }); return g._rr = [a, b]; };
  const pack = !lanes && !/off|false|no/i.test(ast.meta.pack || '');
  function directSize(g) { const direct = g.items.filter(x => x.t === 'n').map(x => x.id); const per = Array(R).fill(0), cnt = Array(R).fill(0);
    direct.forEach(id => { per[rank[id]] += AH(id); cnt[rank[id]]++; }); let d = 0; for (let r = 0; r < R; r++) if (cnt[r]) d = Math.max(d, per[r] + crossGap * (cnt[r] - 1)); return { direct, d }; }
  function bandSize(g) {
    const { direct, d } = directSize(g); const units = [];
    if (direct.length) { const rs = direct.map(id => rank[id]); units.push({ kind: 'd', size: d, rr: [Math.min(...rs), Math.max(...rs)], order: g.items.findIndex(x => x.t === 'n') }); }
    g.items.forEach((it, i) => { if (it.t === 'g') { const cg = ast.groups[it.id]; units.push({ kind: 'g', id: it.id, size: bandSize(cg), rr: rrOf(cg), order: i }); } });
    const tracks = [];
    units.forEach(u => { let t = pack ? tracks.find(tr => tr.units.every(m => u.rr[0] > m.rr[1] || u.rr[1] < m.rr[0])) : null;
      if (!t) { t = { units: [], size: 0 }; tracks.push(t); } t.units.push(u); t.size = Math.max(t.size, u.size); });
    let sz = tracks.reduce((a, t) => a + t.size, 0) + Math.max(0, tracks.length - 1) * bandGap;
    if (g.id !== '__root') sz += PADS + PADE; if (g.id !== '__root' && !units.length) sz = 60;
    if (lanes && g.id !== '__root' && g.depth === 1) sz = Math.max(sz, 110);
    g._tracks = tracks; g._dsz = d; return g._size = sz;
  }
  bandSize(ast.root);
  function place(g, y0) {
    let y = y0 + (g.id !== '__root' ? PADS : 0);
    const { direct, d: dsz } = directSize(g);
    g._tracks.forEach(tr => { tr.units.forEach(u => { const yy = y + (tr.size - u.size) / 2;
        if (u.kind === 'g') { place(ast.groups[u.id], yy); return; }
        for (let r = 0; r < R; r++) { const list = direct.filter(id => rank[id] === r); if (!list.length) continue;
          const tot = list.reduce((a, id) => a + AH(id), 0) + crossGap * (list.length - 1); let y2 = yy + (dsz - tot) / 2;
          list.forEach(id => { pos[id] = { x: colX[r] + (colW[r] - AW(id)) / 2, y: y2 }; y2 += AH(id) + crossGap; }); segs.push({ list, top: yy, bot: yy + dsz }); } });
      y += tr.size + bandGap; });
    bandExt[g.id] = [y0, y0 + g._size];
  }
  place(ast.root, 0);
  // barycenter refinement
  const nb = {}; ids.forEach(i => nb[i] = []); ast.edges.forEach(e => { if (N[e.from] && N[e.to] && e.from !== e.to) { nb[e.from].push(e.to); nb[e.to].push(e.from); } });
  for (let it = 0; it < 4; it++) segs.forEach(sg => {
    const want = sg.list.map(id => { const ns = nb[id].filter(v => pos[v]); const c = ns.length ? ns.reduce((a, v) => a + pos[v].y + AH(v) / 2, 0) / ns.length : pos[id].y + AH(id) / 2; return { id, c }; });
    want.sort((a, b) => a.c - b.c || N[a.id].ix - N[b.id].ix);
    let prev = sg.top - crossGap; want.forEach(w => { const y = Math.max(w.c - AH(w.id) / 2, prev + crossGap, sg.top); pos[w.id].y = y; prev = y + AH(w.id); });
    let nxt = sg.bot + crossGap; for (let i = want.length - 1; i >= 0; i--) { const id = want[i].id; pos[id].y = Math.min(pos[id].y, nxt - crossGap - AH(id)); nxt = pos[id].y; }
    sg.list = want.map(w => w.id);
  });
  const [f] = XF[dir]; const auto = {};
  ids.forEach(id => { const p = pos[id]; const rr = xfRect(f, { x: p.x, y: p.y, w: AW(id), h: AH(id) }); auto[id] = rr; });
  const lanesExt = {}; Object.keys(bandExt).forEach(k => lanesExt[k] = bandExt[k]);
  return { dir, auto, rank, R, colX, colW, mainGap, lanes, bandExt: lanesExt, totalMain: acc - mainGap, laneHead };
}

/* ---------- routing ---------- */
function segHits(a, b, rects) {
  let h = 0; const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  for (const r of rects) if (x1 > r.x + 3 && x0 < r.x + r.w - 3 && y1 > r.y + 3 && y0 < r.y + r.h - 3) h++;
  return h;
}
function segOverlap(a, b, used) { let c = 0; const hz = Math.abs(a[1] - b[1]) < .5, vt = Math.abs(a[0] - b[0]) < .5; if (!hz && !vt) return 0;
  for (const u of used) { if (hz && u.hz && Math.abs(u.y0 - a[1]) < 5) { const o = Math.min(Math.max(a[0], b[0]), u.x1) - Math.max(Math.min(a[0], b[0]), u.x0); if (o > 2) c += o; }
    if (vt && u.vt && Math.abs(u.x0 - a[0]) < 5) { const o = Math.min(Math.max(a[1], b[1]), u.y1) - Math.max(Math.min(a[1], b[1]), u.y0); if (o > 2) c += o; } }
  return c; }
function polyScore(pts, rects, used, soft) { let h = 0, L = 0, ov = 0, sf = 0; for (let i = 0; i < pts.length - 1; i++) { h += segHits(pts[i], pts[i + 1], rects); if (soft) sf += segHits(pts[i], pts[i + 1], soft); if (used) ov += segOverlap(pts[i], pts[i + 1], used); L += Math.abs(pts[i][0] - pts[i + 1][0]) + Math.abs(pts[i][1] - pts[i + 1][1]); } return h * 5000 + sf * 260 + ov * 6 + L + pts.length * 14; }
function addUsed(pts, used) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; used.push({ x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]), hz: Math.abs(a[1] - b[1]) < .5, vt: Math.abs(a[0] - b[0]) < .5 }); } }
function simplify(p) { const o = []; for (const q of p) { const l = o[o.length - 1]; if (l && Math.abs(l[0] - q[0]) < .5 && Math.abs(l[1] - q[1]) < .5) continue; o.push(q); }
  for (let i = o.length - 2; i > 0; i--) { const a = o[i - 1], b = o[i], c = o[i + 1]; if ((Math.abs(a[0] - b[0]) < .5 && Math.abs(b[0] - c[0]) < .5) || (Math.abs(a[1] - b[1]) < .5 && Math.abs(b[1] - c[1]) < .5)) o.splice(i, 1); }
  return o; }
function routeAll(edges, rectOf, allRects, gap, curved, erdField, soft) {
  const used = [];
  // decide sides
  const ends = []; const sideLists = {};
  edges.forEach((e, k) => {
    const S = rectOf(e.from), T = rectOf(e.to); if (!S || !T) return;
    let ss, ts;
    if (e.from === e.to) { ss = 'r'; ts = 't'; }
    else if (T.x >= S.x + S.w - 2) { ss = 'r'; ts = 'l'; }
    else if (T.x + T.w <= S.x + 2) { if (erdField) { ss = 'l'; ts = 'r'; } else { ss = 'b'; ts = 'b'; } }
    else if (erdField) { ss = 'r'; ts = 'r'; }
    else if (T.y >= S.y + S.h) { ss = 'b'; ts = 't'; } else { ss = 't'; ts = 'b'; }
    ends[k] = { S, T, ss, ts };
    (sideLists[e.from + '|' + ss] = sideLists[e.from + '|' + ss] || []).push({ k, end: 's', other: T });
    (sideLists[e.to + '|' + ts] = sideLists[e.to + '|' + ts] || []).push({ k, end: 't', other: S });
  });
  const off = {};
  Object.entries(sideLists).forEach(([key, L]) => { const side = key.split('|')[1]; const horiz = side === 't' || side === 'b';
    L.sort((a, b) => horiz ? (a.other.x + a.other.w / 2) - (b.other.x + b.other.w / 2) : (a.other.y + a.other.h / 2) - (b.other.y + b.other.h / 2));
    L.forEach((it, i) => { off[it.k + it.end] = L.length === 1 ? 0 : (i - (L.length - 1) / 2) / L.length; }); });
  const portPt = (R, side, o, fy) => { if (fy != null && (side === 'l' || side === 'r')) return [side === 'l' ? R.x : R.x + R.w, fy];
    const sx = R.w * 0.7, sy = R.h * 0.62; return side === 'r' ? [R.x + R.w, R.y + R.h / 2 + o * sy] : side === 'l' ? [R.x, R.y + R.h / 2 + o * sy] : side === 't' ? [R.x + R.w / 2 + o * sx, R.y] : [R.x + R.w / 2 + o * sx, R.y + R.h]; };
  return edges.map((e, k) => {
    const en = ends[k]; if (!en) return null; const { S, T, ss, ts } = en;
    const fy = erdField ? erdField(e, 'from') : null, ty = erdField ? erdField(e, 'to') : null;
    const P1 = portPt(S, ss, off[k + 's'] || 0, fy), P2 = portPt(T, ts, off[k + 't'] || 0, ty);
    const rects = allRects.filter(r => r !== S && r !== T);
    let best = null; const cand = [];
    if (e.from === e.to) { const x = S.x + S.w, y = S.y + S.h / 2; cand.push([[x, y - 8], [x + 26, y - 8], [x + 26, S.y - 18], [S.x + S.w * 0.7, S.y - 18], [S.x + S.w * 0.7, S.y]]); }
    else if (ss === 'r' && ts === 'l') {
      const [x1, y1] = P1, [x2, y2] = P2; const g2 = Math.min(gap / 2, (x2 - x1) / 2);
      if (Math.abs(y1 - y2) < 1) cand.push([P1, P2]);
      [(x1 + x2) / 2, x1 + g2, x2 - g2, (x1 + x2) / 2 - 12, (x1 + x2) / 2 + 12, (x1 + x2) / 2 - 24, (x1 + x2) / 2 + 24, x1 + g2 * .5, x2 - g2 * .5].forEach(c => cand.push([P1, [c, y1], [c, y2], P2]));
      const lanesY = new Set([y1, y2]); rects.forEach(r => { if (r.x + r.w > x1 && r.x < x2) { lanesY.add(r.y - 13); lanesY.add(r.y + r.h + 13); } });
      lanesY.forEach(L => { cand.push([P1, [x1 + g2, y1], [x1 + g2, L], [x2 - g2, L], [x2 - g2, y2], P2]); cand.push([P1, [x1 + g2 * .5, y1], [x1 + g2 * .5, L], [x2 - g2 * .5, L], [x2 - g2 * .5, y2], P2]); });
    } else if (ss === 'r' && ts === 'r') { const x = Math.max(S.x + S.w, T.x + T.w) + 26 + (k % 4) * 6; cand.push([P1, [x, P1[1]], [x, P2[1]], P2]); }
    else if (ss === 'l' && ts === 'r') { const [x1, y1] = P1, [x2, y2] = P2; const m = (x1 + x2) / 2; cand.push([P1, [m, y1], [m, y2], P2]); }
    else if (ss === 'b' && ts === 'b') {
      const base = Math.max(S.y + S.h, T.y + T.h); const top = Math.min(S.y, T.y);
      [base + 22 + (k % 3) * 8, base + 50].forEach(L => cand.push([P1, [P1[0], L], [P2[0], L], P2]));
      const Q1 = portPt(S, 't', off[k + 's'] || 0), Q2 = portPt(T, 't', off[k + 't'] || 0);
      [top - 22 - (k % 3) * 8].forEach(L => cand.push([Q1, [Q1[0], L], [Q2[0], L], Q2]));
      rects.forEach(r => { if (r.y > base) cand.push([P1, [P1[0], r.y - 14], [P2[0], r.y - 14], P2]); });
    } else { // vertical
      const [x1, y1] = P1, [x2, y2] = P2; if (Math.abs(x1 - x2) < 1) cand.push([P1, P2]);
      cand.push([P1, [x1, (y1 + y2) / 2], [x2, (y1 + y2) / 2], P2]);
      cand.push([P1, [x1, y1 + (ss === 'b' ? 14 : -14)], [x2, y1 + (ss === 'b' ? 14 : -14)], P2]);
    }
    for (const c of cand) { const s = polyScore(c, rects, used, soft); if (!best || s < best.s) best = { s, p: c }; }
    const fin = simplify(best.p); addUsed(fin, used);
    return { pts: fin, ss, ts, curved };
  });
}

/* ---------- build scene for graph-like kinds ---------- */
function buildGraph(ast, L, ov) {
  ov = ov || {}; const N = ast.nodes; const scene = { items: [], w: 0, h: 0 };
  const rects = {};
  ast.order.forEach(id => { const a = L.auto[id]; const d = ov[id]; rects[id] = d && d.x != null ? { x: d.x, y: d.y, w: a.w, h: a.h } : { x: a.x + (d ? d.dx || 0 : 0), y: a.y + (d ? d.dy || 0 : 0), w: a.w, h: a.h }; });
  // groups (real coords)
  const gr = {};
  const gbox = g => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    g.items.forEach(it => { const r = it.t === 'n' ? rects[it.id] : gbox(ast.groups[it.id]); if (!r) return; x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); });
    if (x0 > x1) return null; const top = 32; const b = { x: x0 - 16, y: y0 - top, w: x1 - x0 + 32, h: y1 - y0 + top + 16 }; gr[g.id] = b; return b; };
  if (!L.lanes) ast.root.items.filter(i => i.t === 'g').forEach(i => gbox(ast.groups[i.id]));
  else {
    let minX = 1e9, maxX = -1e9; ast.order.forEach(id => { minX = Math.min(minX, rects[id].x); maxX = Math.max(maxX, rects[id].x + rects[id].w); });
    if (minX > maxX) { minX = 0; maxX = 300; }
    const x0 = Math.min(0, minX - L.laneHead - 24), x1 = maxX + 30;
    ast.gorder.forEach(gid => { const g = ast.groups[gid]; const be = L.bandExt[gid]; if (!be) return; const ind = (g.depth - 1) * 30;
      let y0 = be[0], y1 = be[1]; const mem = []; const walk = gg => gg.items.forEach(it => it.t === 'n' ? mem.push(rects[it.id]) : walk(ast.groups[it.id])); walk(g);
      mem.forEach(r => { y0 = Math.min(y0, r.y - 10); y1 = Math.max(y1, r.y + r.h + 10); });
      gr[gid] = { x: x0 + ind, y: y0, w: x1 - x0 - ind, h: y1 - y0, lane: true, head: 30 }; });
  }
  // routing in abstract coords
  const [f, inv] = XF[L.dir]; const absRect = {}; const all = [];
  ast.order.forEach(id => { absRect[id] = xfRect(inv, rects[id]); all.push(absRect[id]); });
  Object.keys(gr).forEach(g => { absRect['g:' + g] = xfRect(inv, gr[g]); });
  const rectOf = id => absRect[id] || absRect['g:' + id];
  const erdField = ast.kind === 'erd' ? (e, end) => { const n = N[end === 'from' ? e.from : e.to]; const fn = end === 'from' ? e.ff : e.tf; const R = absRect[n.id];
    const i = n.fields.findIndex(x => x.name === fn); return i < 0 ? R.y + 17 : R.y + 34 + i * 22 + 11; } : null;
  const curved = /curv|spline/i.test(ast.meta.edges || '');
  const soft = Object.keys(gr).filter(g => !gr[g].lane).map(g => xfRect(inv, { x: gr[g].x, y: gr[g].y, w: Math.min(gr[g].w, measureFn(ast.groups[g].attrs.label || g, 12, true) + 44), h: 26 }));
  const routes = routeAll(ast.edges, rectOf, all, L.mainGap, curved, erdField, soft);
  // emit groups
  ast.gorder.forEach(gid => { const b = gr[gid]; if (!b) return; const g = ast.groups[gid];
    scene.items.push({ k: 'group', id: gid, x: b.x, y: b.y, w: b.w, h: b.h, label: g.attrs.label || g.name, color: col(g.attrs.color) || '#64748b', icon: g.attrs.icon, dash: g.attrs.style || (L.lanes ? 'solid' : 'dashed'), lane: !!b.lane, depth: g.depth, head: b.head }); });
  // edges
  ast.edges.forEach((e, k) => { const r = routes[k]; if (!r) return;
    const pts = r.pts.map(p => f(p[0], p[1]));
    scene.items.push({ k: 'edge', i: k, from: e.from, to: e.to, pts, label: e.label, color: col(e.attrs.color), dash: e.attrs.style || e.dash, thick: e.thick || !!e.attrs.thick,
      aEnd: e.arrowEnd, aStart: e.arrowStart, curved: r.curved, erd: ast.kind === 'erd' ? erdCard(e) : null, rel: e.attrs.rel }); });
  // nodes
  ast.order.forEach(id => { const n = N[id], r = rects[id]; scene.items.push({ k: 'node', id, x: r.x, y: r.y, w: r.w, h: r.h, shape: n.shape, lines: n.lines, sub: n.sub,
    icon: n.attrs.icon, color: col(n.attrs.color), fields: n.fields, vsm: n.vsm, attrs: n.attrs, core: n.core, line: n.line }); });
  if (ast.kind === 'vsm') vsmLadder(ast, rects, scene, L);
  return scene;
}
function erdCard(e) { // returns [fromCard, toCard]
  const opt = e.attrs.optional || e.attrs.zero; const o = e.op;
  if (o === '<') return ['one', opt ? 'zmany' : 'many']; if (o === '>') return [opt ? 'zmany' : 'many', 'one'];
  if (o === '<>' || o === '<->' || o === '<-->') return ['many', 'many']; return ['one', opt ? 'zone' : 'one'];
}
function durSec(v) { const m = String(v || '').match(/([\d.]+)\s*(ms|s|sec|m|min|h|hr|d|day|days|w|wk)?/i); if (!m) return 0;
  const u = (m[2] || 's').toLowerCase(); return +m[1] * ({ ms: .001, s: 1, sec: 1, m: 60, min: 60, h: 3600, hr: 3600, d: 86400, day: 86400, days: 86400, w: 604800, wk: 604800 }[u] || 1); }
function fmtDur(s) { return s >= 86400 ? r1(s / 86400) + ' d' : s >= 3600 ? r1(s / 3600) + ' h' : s >= 60 ? r1(s / 60) + ' min' : r1(s) + ' s'; }
function vsmLadder(ast, rects, scene, L) {
  const seq = ast.order.filter(id => ['process', 'inventory'].includes(ast.nodes[id].shape)).sort((a, b) => rects[a].x - rects[b].x);
  if (!seq.length) return; let bottom = -1e9; Object.values(rects).forEach(r => bottom = Math.max(bottom, r.y + r.h));
  const y0 = bottom + 50; let va = 0, lead = 0; const pts = [];
  seq.forEach(id => { const n = ast.nodes[id], r = rects[id];
    if (n.shape === 'inventory') { const w = durSec(n.attrs.wait || n.attrs.time); lead += w; pts.push({ x0: r.x - 10, x1: r.x + r.w + 10, up: true, t: fmtDur(w) }); }
    else { const c = durSec(n.attrs.ct); va += c; lead += c; pts.push({ x0: r.x, x1: r.x + r.w, up: false, t: fmtDur(c) }); } });
  scene.items.push({ k: 'ladder', y: y0, steps: pts, lead: fmtDur(lead), va: fmtDur(va), pce: lead ? r1(va / lead * 100) + '%' : '—' });
}

/* ---------- sequence ---------- */
function buildSequence(ast) {
  const P = ast.parts; const scene = { items: [] };
  P.forEach(p => { const n = { name: p.name, attrs: p.attrs, fields: [] }; sizeNode(n, 'sequence'); p.n = n; p.w = Math.max(110, n.w); });
  const idx = {}; P.forEach((p, i) => idx[p.id] = i);
  const gap = P.map(() => 0);
  ast.seq.forEach(ev => { if (ev.k !== 'msg') return; const a = idx[ev.from], b = idx[ev.to]; const lw = measureFn(ev.label, 12) + 46;
    if (a === b) { gap[a] = Math.max(gap[a], lw + 10); return; } const lo = Math.min(a, b), hi = Math.max(a, b); const need = lw / (hi - lo); for (let i = lo; i < hi; i++) gap[i] = Math.max(gap[i], need); });
  ast.seq.forEach(ev => { if (ev.k === 'note' && ev.pos !== 'over') { const i = idx[ev.ps[0]]; const w = Math.min(200, measureFn(ev.text, 11) + 30); if (ev.pos === 'right of') gap[i] = Math.max(gap[i], w + 30); else if (i > 0) gap[i - 1] = Math.max(gap[i - 1], w + 30); } });
  const X = []; let x = 20; P.forEach((p, i) => { x += p.w / 2; X[i] = x; x += p.w / 2 + Math.max(40, gap[i] - (p.w + (P[i + 1] ? P[i + 1].w : 0)) / 2 + 20); });
  const headH = Math.max(56, ...P.map(p => p.n.h));
  let y = headH + 34; const frames = []; const stack = []; let num = 0; const auto = /on|true|yes/i.test(ast.meta.autonumber || '');
  const act = {}; const acts = [];
  ast.seq.forEach(ev => {
    if (ev.k === 'start') { const fr = { type: ev.type, label: ev.label, y0: y, touch: new Set(), elses: [], depth: stack.length }; stack.push(fr); frames.push(fr); y += 34; return; }
    if (ev.k === 'else') { const fr = stack[stack.length - 1]; if (fr) { fr.elses.push({ y: y + 4, label: ev.label }); y += 30; } return; }
    if (ev.k === 'end') { const fr = stack.pop(); if (fr) { fr.y1 = y + 6; y += 20; } return; }
    if (ev.k === 'activate') { act[ev.p] = y; return; }
    if (ev.k === 'deactivate') { if (act[ev.p] != null) { acts.push({ i: idx[ev.p], y0: act[ev.p], y1: y }); delete act[ev.p]; } return; }
    if (ev.k === 'note') { const is = ev.ps.map(p => idx[p]); const spanW = ev.pos === 'over' ? Math.max(190, X[Math.max(...is)] - X[Math.min(...is)] + 80) : 190; const lines = wrap(ev.text, spanW, 11); const h = lines.length * 14 + 14;
      let nx, nw; if (ev.pos === 'over') { const lo = Math.min(...is), hi = Math.max(...is); nx = X[lo] - 60; nw = X[hi] - X[lo] + 120; nw = Math.max(nw, Math.max(...lines.map(l => measureFn(l, 11))) + 24); nx = (X[lo] + X[hi]) / 2 - nw / 2; }
      else { nw = Math.min(210, Math.max(...lines.map(l => measureFn(l, 11))) + 24); nx = ev.pos === 'right of' ? X[is[0]] + 14 : X[is[0]] - 14 - nw; }
      scene.items.push({ k: 'note', x: nx, y, w: nw, h, lines }); stack.forEach(fr => is.forEach(i => fr.touch.add(i))); y += h + 14; return; }
    if (ev.k === 'msg') { const a = idx[ev.from], b = idx[ev.to]; num++; const label = (auto ? num + '. ' : '') + (ev.label || '');
      stack.forEach(fr => { fr.touch.add(a); fr.touch.add(b); });
      if (a === b) { const x0 = X[a]; scene.items.push({ k: 'edge', pts: [[x0, y], [x0 + 44, y], [x0 + 44, y + 24], [x0 + 4, y + 24]], label, labelAt: [x0 + 50, y + 12], labelLeft: true, dash: ev.dash, aEnd: true, color: col(ev.attrs.color), seq: true }); y += 46; }
      else { const dirn = b > a ? 1 : -1; const nl = Math.max(1, wrap(label, 170, 11).length); const ay = y + 8 + nl * 14;
        scene.items.push({ k: 'edge', pts: [[X[a] + dirn * 4, ay], [X[b] - dirn * 4, ay]], label, labelAt: [(X[a] + X[b]) / 2, ay], dash: ev.dash, aEnd: ev.arrowEnd || !ev.arrowStart, aStart: ev.arrowStart, color: col(ev.attrs.color), seq: true, open: ev.dash !== 'solid' }); y = ay + 22; }
    }
  });
  Object.keys(act).forEach(p => acts.push({ i: idx[p], y0: act[p], y1: y }));
  const bottom = y + 10;
  frames.forEach(fr => { const t = [...fr.touch]; const lo = t.length ? Math.min(...t) : 0, hi = t.length ? Math.max(...t) : P.length - 1;
    const pad = 70 - fr.depth * 10; const x0 = Math.min(X[lo] - pad, X[lo] - P[lo].w / 2 + fr.depth * 10 - 6), x1 = Math.max(X[hi] + pad, X[hi] + 40);
    scene.items.unshift({ k: 'frame', x: x0, y: fr.y0, w: x1 - x0, h: (fr.y1 || bottom) - fr.y0, type: fr.type, label: fr.label, elses: fr.elses }); });
  P.forEach((p, i) => { scene.items.unshift({ k: 'lifeline', x: X[i], y0: headH, y1: bottom + 6, color: col(p.attrs.color) });
    const top = { k: 'node', id: p.id, x: X[i] - p.w / 2, y: headH - p.n.h, w: p.w, h: p.n.h, shape: p.n.shape, lines: p.n.lines, sub: p.n.sub, icon: p.attrs.icon, color: col(p.attrs.color), attrs: p.attrs, core: p.n.core };
    scene.items.push(top); scene.items.push(Object.assign({}, top, { id: p.id + '::foot', y: bottom + 6, foot: true })); });
  acts.forEach(a => scene.items.push({ k: 'activation', x: X[a.i] - 6, y: a.y0, w: 12, h: Math.max(16, a.y1 - a.y0) }));
  return scene;
}

/* ---------- SIPOC ---------- */
function buildSipoc(ast) {
  const cols = [['suppliers', 'Suppliers', '#0d9488'], ['inputs', 'Inputs', '#2563eb'], ['process', 'Process', '#7c3aed'], ['outputs', 'Outputs', '#ea580c'], ['customers', 'Customers', '#db2777']];
  const scene = { items: [] }; const W = 200, G = 18; let maxH = 0;
  cols.forEach(([k, lab, c], i) => { const x = i * (W + G); const list = ast.sipoc[k] || []; let y = 58;
    scene.items.push({ k: 'colhead', x, y: 0, w: W, h: 44, label: lab, letter: lab[0], color: c });
    list.forEach((t, j) => { const lines = wrap(t, W - 30, 12); const h = lines.length * 15 + 20;
      scene.items.push({ k: 'node', id: k + j, x: x + 8, y, w: W - 16, h, shape: k === 'process' ? 'rounded' : 'rect', lines, sub: [], color: c, attrs: {}, small: true });
      if (k === 'process' && j < list.length - 1) scene.items.push({ k: 'edge', pts: [[x + W / 2, y + h], [x + W / 2, y + h + 18]], aEnd: true, color: c, dash: 'solid' });
      y += h + (k === 'process' ? 18 : 10); });
    maxH = Math.max(maxH, y); });
  cols.forEach((c, i) => scene.items.unshift({ k: 'colbg', x: i * (W + G), y: 0, w: W, h: maxH + 10, color: c[2] }));
  for (let i = 0; i < 4; i++) scene.items.push({ k: 'edge', pts: [[i * (W + G) + W + 2, 22], [(i + 1) * (W + G) - 2, 22]], aEnd: true, dash: 'solid' });
  return scene;
}

/* ---------- top-level render ---------- */
function layout(ast) { return (ast.kind === 'sequence' || ast.kind === 'sipoc') ? null : layoutGraph(ast); }
function build(ast, L, ov, opts) {
  opts = opts || {};
  let sc = ast.kind === 'sequence' ? buildSequence(ast) : ast.kind === 'sipoc' ? buildSipoc(ast) : buildGraph(ast, L, ov);
  // bounds
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const grow = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
  sc.items.forEach(it => { if (it.k === 'edge') it.pts.forEach(p => grow(p[0], p[1], p[0], p[1]));
    else if (it.k === 'lifeline') grow(it.x, it.y0, it.x, it.y1); else if (it.k === 'ladder') { it.steps.forEach(s => grow(s.x0, it.y - 10, s.x1 + 160, it.y + 70)); }
    else if (it.w != null) grow(it.x, it.y, it.x + it.w, it.y + it.h); });
  if (x0 > x1) { x0 = 0; y0 = 0; x1 = 400; y1 = 200; }
  const M = 32; const m = ast.meta;
  const header = opts.header !== false && (m.title || m.description) ;
  const hdrLines = m.description ? wrap(m.description, Math.max(420, Math.min(900, x1 - x0)), 13) : [];
  const chips = [m.level && 'Level ' + m.level.replace(/^L/i, ''), m.style && cap(m.style), m.status && cap(m.status), m.version && 'v' + m.version.replace(/^v/i, ''), m.author, m.date, m.audience && 'For ' + m.audience].filter(Boolean);
  const hh = header ? 44 + hdrLines.length * 18 + (chips.length ? 30 : 0) + 18 : 0;
  // legend
  const leg = []; const edges = sc.items.filter(i => i.k === 'edge' && !i.seq);
  if (!/off|false|none/i.test(m.legend || '')) {
    const has = s => edges.some(e => (e.dash || 'solid') === s);
    if (ast.kind !== 'erd' && ast.kind !== 'sipoc' && edges.length) { if (has('solid')) leg.push({ t: 'line', dash: 'solid', label: ast.kind === 'vsm' ? 'Material / push flow' : 'Synchronous call / flow' });
      if (has('dashed')) leg.push({ t: 'line', dash: 'dashed', label: ast.kind === 'vsm' ? 'Information flow' : 'Asynchronous / event' }); if (has('dotted')) leg.push({ t: 'line', dash: 'dotted', label: ast.kind === 'lanes' ? 'Message flow' : 'Batch / data replication' });
      if (edges.some(e => e.thick)) leg.push({ t: 'line', dash: 'solid', thick: true, label: 'Critical path' }); }
    if (ast.kind === 'erd' && edges.length) { leg.push({ t: 'erd', c: 'one', label: 'Exactly one' }); leg.push({ t: 'erd', c: 'many', label: 'One or many' }); if (edges.some(e => e.erd && /^z/.test(e.erd.join()))) leg.push({ t: 'erd', c: 'zmany', label: 'Zero or many' });
      if (edges.some(e => e.rel)) { leg.push({ t: 'line', dash: 'solid', thick: true, label: 'Master-detail' }); leg.push({ t: 'line', dash: 'dashed', label: 'Lookup' }); } }
    ast.legend.forEach(l => leg.push({ t: 'sw', c: col(l.c) || l.c, label: l.label }));
  }
  const legW = leg.length ? Math.max(...leg.map(l => measureFn(l.label, 11))) + 64 : 0, legH = leg.length ? leg.length * 20 + 34 : 0;
  const dx = M - x0, dy = M + hh - y0;
  const sh = it => { if (it.k === 'edge') { it.pts = it.pts.map(p => [p[0] + dx, p[1] + dy]); if (it.labelAt) it.labelAt = [it.labelAt[0] + dx, it.labelAt[1] + dy]; }
    else if (it.k === 'lifeline') { it.x += dx; it.y0 += dy; it.y1 += dy; } else if (it.k === 'ladder') { it.y += dy; it.steps.forEach(s => { s.x0 += dx; s.x1 += dx; }); }
    else { it.x += dx; it.y += dy; if (it.elses) it.elses.forEach(e => e.y += dy); } };
  sc.items.forEach(sh);
  let W = x1 - x0 + 2 * M, H = y1 - y0 + 2 * M + hh;
  if (leg.length) { H += legH + 10; W = Math.max(W, legW + 2 * M); }
  W = Math.max(W, header ? Math.min(980, Math.max(...[m.title || ''].map(t => measureFn(t, 22, true))) + 2 * M + 40) : 0);
  sc.w = Math.ceil(W); sc.h = Math.ceil(H); sc.header = header ? { title: m.title || '', lines: hdrLines, chips, h: hh } : null;
  sc.legend = leg.length ? { x: W - M - legW, y: H - M - legH + 6, w: legW, h: legH, items: leg } : null;
  sc.kind = ast.kind; sc.shift = [dx, dy]; sc.type = m.type;
  return sc;
}
const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);

/* ---------- SVG ---------- */
const THEMES = { light: { bg: '#ffffff', paper: '#ffffff', ink: '#0f172a', muted: '#64748b', line: '#475569', grid: '#e2e8f0' },
  dark: { bg: '#0b1220', paper: '#111a2e', ink: '#e5e7eb', muted: '#94a3b8', line: '#94a3b8', grid: '#1e293b' } };
function roundedPath(p, rad) {
  if (p.length < 3) return 'M' + p.map(q => r1(q[0]) + ' ' + r1(q[1])).join(' L');
  let d = 'M' + r1(p[0][0]) + ' ' + r1(p[0][1]);
  for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], c = p[i + 1];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]); const r = Math.min(rad, l1 / 2, l2 / 2);
    const p1 = [b[0] - (b[0] - a[0]) / l1 * r, b[1] - (b[1] - a[1]) / l1 * r], p2 = [b[0] + (c[0] - b[0]) / l2 * r, b[1] + (c[1] - b[1]) / l2 * r];
    d += ' L' + r1(p1[0]) + ' ' + r1(p1[1]) + ' Q' + r1(b[0]) + ' ' + r1(b[1]) + ' ' + r1(p2[0]) + ' ' + r1(p2[1]); }
  const z = p[p.length - 1]; return d + ' L' + r1(z[0]) + ' ' + r1(z[1]);
}
function curvePath(p, side) { const a = p[0], b = p[p.length - 1]; const dx = Math.max(40, Math.abs(b[0] - a[0]) / 2), dy = Math.max(40, Math.abs(b[1] - a[1]) / 2);
  const h = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
  return h ? `M${r1(a[0])} ${r1(a[1])} C${r1(a[0] + Math.sign(b[0] - a[0]) * dx)} ${r1(a[1])} ${r1(b[0] - Math.sign(b[0] - a[0]) * dx)} ${r1(b[1])} ${r1(b[0])} ${r1(b[1])}`
    : `M${r1(a[0])} ${r1(a[1])} C${r1(a[0])} ${r1(a[1] + Math.sign(b[1] - a[1]) * dy)} ${r1(b[0])} ${r1(b[1] - Math.sign(b[1] - a[1]) * dy)} ${r1(b[0])} ${r1(b[1])}`; }
function arrowHead(tip, from, c, open) { const ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]), L = 10, Wd = 5;
  const bx = tip[0] - Math.cos(ang) * L, by = tip[1] - Math.sin(ang) * L, px = -Math.sin(ang) * Wd, py = Math.cos(ang) * Wd;
  const pts = `${r1(bx + px)},${r1(by + py)} ${r1(tip[0])},${r1(tip[1])} ${r1(bx - px)},${r1(by - py)}`;
  return open ? `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="1.6"/>` : `<polygon points="${pts}" fill="${c}"/>`; }
function crow(tip, from, c, kind) { const ang = Math.atan2(from[1] - tip[1], from[0] - tip[0]); const ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux;
  const P = (d, o) => [tip[0] + ux * d + px * o, tip[1] + uy * d + py * o]; const ln = (a, b) => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${c}" stroke-width="1.5"/>`;
  let s = ''; if (kind === 'many' || kind === 'zmany') { s += ln(P(12, 0), P(0, 7)) + ln(P(12, 0), P(0, -7)) + ln(P(12, 0), P(0, 0)); }
  if (kind === 'one' || kind === 'many') s += ln(P(16, 6), P(16, -6)); if (kind === 'one') s += ln(P(10, 6), P(10, -6));
  if (kind === 'zmany' || kind === 'zone') { const q = P(20, 0); s += `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="4" fill="var(--paper,#fff)" stroke="${c}" stroke-width="1.5"/>`; if (kind === 'zone') s += ln(P(10, 6), P(10, -6)); }
  return s; }
function textLines(lines, x, y, size, fill, weight, anchor, lh) { lh = lh || size + 3; return lines.map((l, i) => `<text x="${r1(x)}" y="${r1(y + i * lh)}" font-size="${size}" fill="${fill}"${weight ? ` font-weight="${weight}"` : ''} text-anchor="${anchor || 'middle'}" dominant-baseline="middle">${esc(l)}</text>`).join(''); }

function nodeSVG(it, th) {
  const c = it.color || (it.shape === 'table' ? '#0176d3' : DEFAULT_C); const fill = mix(c, th.paper, 0.1), stk = c, ink = th.ink, mut = th.muted;
  const { x, y, w, h } = it; const cx = x + w / 2; let s = '';
  const lab = (cy, anchor, lx) => { const tot = it.lines.length * 16 + it.sub.length * 14; let y0 = cy - tot / 2 + 8;
    return textLines(it.lines, lx != null ? lx : cx, y0, it.small ? 12 : 13, ink, 600, anchor, 16) + textLines(it.sub, lx != null ? lx : cx, y0 + it.lines.length * 16 - 1, 11, mut, null, anchor, 14); };
  const below = top => textLines(it.lines, cx, top + 9, 12.5, ink, 600, 'middle', 15) + textLines(it.sub, cx, top + 9 + it.lines.length * 15, 11, mut, null, 'middle', 14);
  const sh = it.shape;
  if (sh === 'table') {
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${th.paper}" stroke="${stk}" stroke-width="1.4"/>`;
    s += `<path d="M${x} ${y + 8} a8 8 0 0 1 8 -8 h${w - 16} a8 8 0 0 1 8 8 v26 h${-w} z" fill="${stk}"/>`;
    s += iconSVG(it.icon || 'table', x + 10, y + 9, 16, '#fff') + `<text x="${x + (iconNode(it.icon || 'table') ? 32 : 12)}" y="${y + 18}" font-size="13" font-weight="700" fill="#fff" dominant-baseline="middle">${esc(it.lines.join(' '))}</text>`;
    (it.fields || []).forEach((f, i) => { const fy = y + 34 + i * 22; const pk = f.flags.includes('pk'), fk = f.flags.includes('fk');
      if (i % 2) s += `<rect x="${x + 1}" y="${fy}" width="${w - 2}" height="22" fill="${mix(c, th.paper, 0.05)}"/>`;
      if (pk || fk) s += `<text x="${x + 10}" y="${fy + 11}" font-size="9" font-weight="700" fill="${pk ? '#d97706' : stk}" dominant-baseline="middle">${pk ? 'PK' : 'FK'}</text>`;
      s += `<text x="${x + 32}" y="${fy + 11}" font-size="12" fill="${ink}"${pk ? ' font-weight="600"' : ''} dominant-baseline="middle">${esc(f.name)}${f.flags.includes('unique') ? ' ◆' : ''}${f.flags.includes('required') || f.flags.includes('notnull') ? ' *' : ''}</text>`;
      s += `<text x="${x + w - 10}" y="${fy + 11}" font-size="11" fill="${mut}" text-anchor="end" dominant-baseline="middle">${esc(f.type)}</text>`; });
    return s;
  }
  if (sh === 'person') { const k = it.core, hx = cx, hy = y + 10; s += `<g stroke="${stk}" stroke-width="2" fill="${fill}" stroke-linecap="round"><circle cx="${hx}" cy="${hy}" r="9"/><path d="M${hx - 17} ${y + k} q0 -${k - 24} 17 -${k - 24} q17 0 17 ${k - 24} z"/></g>` + below(y + k + 2); return s; }
  if (['start', 'end', 'timer', 'message', 'intermediate'].includes(sh)) { const r = it.core / 2, ccy = y + r;
    s += `<circle cx="${cx}" cy="${ccy}" r="${r}" fill="${fill}" stroke="${stk}" stroke-width="${sh === 'end' ? 4 : 1.8}"/>`;
    if (sh !== 'start' && sh !== 'end') s += `<circle cx="${cx}" cy="${ccy}" r="${r - 4}" fill="none" stroke="${stk}" stroke-width="1.2"/>`;
    if (sh === 'timer') s += iconSVG('clock', cx - 9, ccy - 9, 18, stk); else if (sh === 'message') s += iconSVG('mail', cx - 9, ccy - 9, 18, stk); else if (it.icon) s += iconSVG(it.icon, cx - 9, ccy - 9, 18, stk);
    return s + below(y + it.core + 2); }
  if (sh === 'diamond' || sh.startsWith('gateway')) { const k = it.core / 2, ccy = y + k;
    s += `<polygon points="${cx},${y} ${cx + k},${ccy} ${cx},${ccy + k} ${cx - k},${ccy}" fill="${fill}" stroke="${stk}" stroke-width="1.8"/>`;
    if (sh === 'gateway-x') s += `<path d="M${cx - 8} ${ccy - 8} l16 16 M${cx + 8} ${ccy - 8} l-16 16" stroke="${stk}" stroke-width="3"/>`;
    if (sh === 'gateway-plus') s += `<path d="M${cx} ${ccy - 10} v20 M${cx - 10} ${ccy} h20" stroke="${stk}" stroke-width="3"/>`;
    if (sh === 'gateway-o') s += `<circle cx="${cx}" cy="${ccy}" r="9" fill="none" stroke="${stk}" stroke-width="3"/>`;
    if (sh === 'diamond' && it.icon) s += iconSVG(it.icon, cx - 9, ccy - 9, 18, stk);
    return s + below(y + it.core + 2); }
  if (sh === 'inventory') { const k = it.core; s += `<polygon points="${cx},${y} ${cx + k / 2 + 4},${y + k} ${cx - k / 2 - 4},${y + k}" fill="${mix('#f59e0b', th.paper, .2)}" stroke="#d97706" stroke-width="1.8"/><text x="${cx}" y="${y + k - 11}" text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">I</text>`;
    const extra = it.attrs.qty ? [it.attrs.qty] : []; return s + textLines(it.lines.concat(extra, it.attrs.wait ? ['wait ' + it.attrs.wait] : []), cx, y + k + 11, 11, ink, null, 'middle', 14); }
  if (sh === 'cylinder') { const e = 10; s += `<path d="M${x} ${y + e} a${w / 2} ${e} 0 0 1 ${w} 0 v${h - 2 * e} a${w / 2} ${e} 0 0 1 ${-w} 0 z" fill="${fill}" stroke="${stk}" stroke-width="1.6"/><path d="M${x} ${y + e} a${w / 2} ${e} 0 0 0 ${w} 0" fill="none" stroke="${stk}" stroke-width="1.6"/>`;
    const ic = iconSVG(it.icon, cx - 10, y + 2 * e + 2, 20, stk); return s + ic + lab(y + h / 2 + (ic ? 14 : 6)); }
  if (sh === 'queue') { const e = 12; s += `<path d="M${x + e} ${y} h${w - 2 * e} a${e} ${h / 2} 0 0 1 0 ${h} h${-(w - 2 * e)} a${e} ${h / 2} 0 0 1 0 ${-h} z" fill="${fill}" stroke="${stk}" stroke-width="1.6"/><path d="M${x + w - e} ${y} a${e} ${h / 2} 0 0 0 0 ${h}" fill="none" stroke="${stk}" stroke-width="1.6"/>`;
    const ic = iconSVG(it.icon, x + e + 8, y + h / 2 - 10, 20, stk); return s + ic + lab(y + h / 2, ic ? 'start' : 'middle', ic ? x + e + 36 : null); }
  if (sh === 'cloud') { s += `<path d="M${x + w * .25} ${y + h * .85} h${w * .55} a${w * .18} ${h * .22} 0 0 0 ${w * .02} ${-h * .44} a${w * .2} ${h * .3} 0 0 0 ${-w * .3} ${-h * .22} a${w * .22} ${h * .3} 0 0 0 ${-w * .3} ${h * .14} a${w * .16} ${h * .26} 0 0 0 ${w * .03} ${h * .52} z" fill="${fill}" stroke="${stk}" stroke-width="1.6"/>`;
    return s + lab(y + h * .56); }
  if (sh === 'factory') { s += `<path d="M${x + 6} ${y + 66} V${y + 26} l${(w - 12) / 3} -14 v14 l${(w - 12) / 3} -14 v14 l${(w - 12) / 3} -14 V${y + 66} z" fill="${fill}" stroke="${stk}" stroke-width="1.6"/>`; return s + below(y + 68); }
  // box-like shapes
  const rr = sh === 'rect' || sh === 'process' ? 3 : sh === 'stadium' ? h / 2 : sh === 'note' ? 2 : 10;
  if (sh === 'hexagon') s += `<polygon points="${x + 16},${y} ${x + w - 16},${y} ${x + w},${y + h / 2} ${x + w - 16},${y + h} ${x + 16},${y + h} ${x},${y + h / 2}" fill="${fill}" stroke="${stk}" stroke-width="1.6"/>`;
  else if (sh === 'parallelogram') s += `<polygon points="${x + 16},${y} ${x + w},${y} ${x + w - 16},${y + h} ${x},${y + h}" fill="${fill}" stroke="${stk}" stroke-width="1.6"/>`;
  else if (sh === 'document') s += `<path d="M${x} ${y + 4} q0 -4 4 -4 h${w - 8} q4 0 4 4 v${h - 12} q${-w / 4} -12 ${-w / 2} 0 t${-w / 2} 0 z" fill="${fill}" stroke="${stk}" stroke-width="1.6"/>`;
  else if (sh === 'folder') s += `<path d="M${x} ${y + 8} v${h - 8} h${w} v${h - 16 - h} q0 -4 -4 -4 h${-w / 2} l-6 -6 h${-w / 2 + 14} q-4 0 -4 4 z" fill="${fill}" stroke="${stk}" stroke-width="1.6"/>`;
  else if (sh === 'note') s += `<path d="M${x} ${y} h${w - 12} l12 12 v${h - 12} h${-w} z" fill="${mix('#fde68a', th.paper, .45)}" stroke="#ca8a04" stroke-width="1.2"/>`;
  else if (sh === 'text') return lab(y + h / 2);
  else { const card = sh === 'card'; s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="${card ? th.paper : fill}" stroke="${stk}" stroke-width="${card ? 1.4 : 1.6}"${it.attrs && it.attrs.style === 'dashed' ? ' stroke-dasharray="5 4"' : ''}/>`;
    if (card) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="${fill}" opacity=".55"/>`;
    if (sh === 'subprocess') s += `<rect x="${cx - 7}" y="${y + h - 16}" width="14" height="14" fill="none" stroke="${stk}"/><path d="M${cx} ${y + h - 13} v8 M${cx - 4} ${y + h - 9} h8" stroke="${stk}"/>`;
    if (sh === 'component') s += `<rect x="${x + w - 22}" y="${y + 8}" width="14" height="16" fill="none" stroke="${stk}"/><rect x="${x + w - 26}" y="${y + 11}" width="8" height="3" fill="${th.paper}" stroke="${stk}"/><rect x="${x + w - 26}" y="${y + 17}" width="8" height="3" fill="${th.paper}" stroke="${stk}"/>`;
    if (sh === 'browser') s += `<path d="M${x} ${y + 16} h${w}" stroke="${stk}"/><circle cx="${x + 9}" cy="${y + 8}" r="2.5" fill="${stk}"/><circle cx="${x + 17}" cy="${y + 8}" r="2.5" fill="${stk}"/>`;
    if (sh === 'process' && it.vsm) { const top = y + 18 + it.lines.length * 16; s += `<path d="M${x} ${top} h${w}" stroke="${stk}"/>` + textLines(it.lines, cx, y + 16, 13, ink, 700, 'middle', 16)
      + it.vsm.map((v, i) => `<text x="${x + 10}" y="${top + 14 + i * 15}" font-size="11" fill="${ink}" dominant-baseline="middle">${esc(v)}</text>`).join(''); return s; }
  }
  const icon = iconNode(it.icon) && sh !== 'stadium' && sh !== 'note' ? it.icon : null;
  if (icon) { const bx = x + 12, by = y + h / 2 - 15; s += `<rect x="${bx}" y="${by}" width="30" height="30" rx="8" fill="${mix(c, th.paper, .16)}"/>` + iconSVG(icon, bx + 6, by + 6, 18, stk);
    return s + lab(y + h / 2 - (sh === 'document' ? 4 : 0) + (sh === 'browser' ? 7 : 0), 'start', bx + 40); }
  return s + lab(y + h / 2 - (sh === 'document' ? 4 : 0) + (sh === 'browser' ? 7 : 0));
}

function toSVG(sc, theme, opts) {
  opts = opts || {}; const th = typeof theme === 'object' ? theme : THEMES[theme] || THEMES.light; const o = [];
  const font = opts.font || "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif";
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sc.w} ${sc.h}" width="${sc.w}" height="${sc.h}" font-family="${esc(font)}" style="--paper:${th.paper}">`);
  if (!opts.transparent) o.push(`<rect width="${sc.w}" height="${sc.h}" fill="${th.bg}"/>`);
  if (opts.grid) { o.push(`<defs><pattern id="dg" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="${th.grid}"/></pattern></defs><rect width="${sc.w}" height="${sc.h}" fill="url(#dg)"/>`); }
  if (sc.header) { const H = sc.header; o.push(`<g class="hdr"><text x="32" y="${32 + 14}" font-size="22" font-weight="700" fill="${th.ink}">${esc(H.title)}</text>`);
    o.push(textLines(H.lines, 32, 32 + 42, 13, th.muted, null, 'start', 18));
    let cx = 32; const cy = 32 + 40 + H.lines.length * 18 + 4;
    H.chips.forEach((c, i) => { const w = measureFn(c, 11, true) + 20; o.push(`<rect x="${cx}" y="${cy}" width="${w}" height="22" rx="11" fill="${i === 0 ? mix('#0176d3', th.paper, .14) : mix(th.muted, th.paper, .12)}"/><text x="${cx + w / 2}" y="${cy + 11.5}" font-size="11" font-weight="600" text-anchor="middle" dominant-baseline="middle" fill="${i === 0 ? '#0176d3' : th.muted}">${esc(c)}</text>`); cx += w + 6; });
    o.push(`<line x1="32" x2="${sc.w - 32}" y1="${H.h + 18}" y2="${H.h + 18}" stroke="${th.grid}"/></g>`); }
  const items = sc.items; const pass = k => items.filter(i => i.k === k);
  pass('colbg').forEach(i => o.push(`<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="10" fill="${mix(i.color, th.paper, .06)}"/>`));
  pass('colhead').forEach(i => o.push(`<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" rx="10" fill="${i.color}"/><text x="${i.x + 14}" y="${i.y + 23}" font-size="20" font-weight="800" fill="#fff" dominant-baseline="middle" opacity=".55">${esc(i.letter)}</text><text x="${i.x + 38}" y="${i.y + 23}" font-size="14" font-weight="700" fill="#fff" dominant-baseline="middle">${esc(i.label)}</text>`));
  pass('group').sort((a, b) => a.depth - b.depth).forEach(g => { const c = g.color; const dash = g.dash === 'dashed' ? ' stroke-dasharray="6 4"' : g.dash === 'dotted' ? ' stroke-dasharray="2 3"' : '';
    if (g.lane) { o.push(`<g data-group="${esc(g.id)}"><rect x="${r1(g.x)}" y="${r1(g.y)}" width="${r1(g.w)}" height="${r1(g.h)}" fill="${mix(c, th.paper, .05)}" stroke="${mix(c, th.paper, .55)}" stroke-width="1.2"/><rect x="${r1(g.x)}" y="${r1(g.y)}" width="${g.head}" height="${r1(g.h)}" fill="${mix(c, th.paper, .16)}" stroke="${mix(c, th.paper, .55)}" stroke-width="1.2"/>`);
      o.push(`<text transform="translate(${r1(g.x + g.head / 2)} ${r1(g.y + g.h / 2)}) rotate(-90)" text-anchor="middle" dominant-baseline="middle" font-size="12.5" font-weight="700" fill="${th.ink}">${esc(g.label)}</text></g>`); return; }
    o.push(`<g data-group="${esc(g.id)}"><rect x="${r1(g.x)}" y="${r1(g.y)}" width="${r1(g.w)}" height="${r1(g.h)}" rx="12" fill="${mix(c, th.paper, g.depth > 1 ? .07 : .045)}" stroke="${mix(c, th.paper, .7)}" stroke-width="1.3"${dash}/>`);
    const ic = iconSVG(g.icon, g.x + 10, g.y + 8, 16, c); o.push(ic + `<text x="${r1(g.x + (ic ? 32 : 12))}" y="${r1(g.y + 17)}" font-size="12" font-weight="700" fill="${mix(c, th.ink, .75)}" dominant-baseline="middle">${esc(g.label)}</text></g>`); });
  pass('frame').forEach(f => { const tw = measureFn(f.type, 11, true) + 20; o.push(`<g><rect x="${r1(f.x)}" y="${r1(f.y)}" width="${r1(f.w)}" height="${r1(f.h)}" rx="4" fill="${mix('#7c3aed', th.paper, .03)}" stroke="${th.muted}" stroke-width="1"/><path d="M${r1(f.x)} ${r1(f.y)} h${tw} v14 l-6 7 h${-tw + 6} z" fill="${mix('#7c3aed', th.paper, .16)}" stroke="${th.muted}"/><text x="${r1(f.x + 7)}" y="${r1(f.y + 11)}" font-size="11" font-weight="700" fill="${th.ink}" dominant-baseline="middle">${esc(f.type)}</text>`
    + (f.label ? `<text x="${r1(f.x + tw + 10)}" y="${r1(f.y + 12)}" font-size="11" font-style="italic" fill="${th.muted}" dominant-baseline="middle">[${esc(f.label)}]</text>` : '')
    + f.elses.map(e => `<line x1="${r1(f.x)}" x2="${r1(f.x + f.w)}" y1="${r1(e.y)}" y2="${r1(e.y)}" stroke="${th.muted}" stroke-dasharray="5 4"/><text x="${r1(f.x + 8)}" y="${r1(e.y + 13)}" font-size="11" font-style="italic" fill="${th.muted}" dominant-baseline="middle">[${esc(e.label || 'else')}]</text>`).join('') + '</g>'); });
  pass('lifeline').forEach(l => o.push(`<line x1="${r1(l.x)}" x2="${r1(l.x)}" y1="${r1(l.y0)}" y2="${r1(l.y1)}" stroke="${l.color || th.muted}" stroke-dasharray="5 5" stroke-width="1.2"/>`));
  pass('activation').forEach(a => o.push(`<rect x="${r1(a.x)}" y="${r1(a.y)}" width="${a.w}" height="${r1(a.h)}" fill="${th.paper}" stroke="${th.line}"/>`));
  // edges
  const labels = [];
  pass('edge').forEach(e => { const c = e.color || th.line; const p = e.pts; const dash = e.dash === 'dashed' ? ' stroke-dasharray="7 5"' : e.dash === 'dotted' ? ' stroke-dasharray="2 4"' : '';
    const sw = e.thick ? 2.8 : 1.6; const rel = e.rel ? (/master/i.test(e.rel) ? 2.6 : 1.4) : sw; const dsh = e.rel ? (/lookup/i.test(e.rel) ? ' stroke-dasharray="7 5"' : '') : dash;
    const d = e.curved && p.length > 1 ? curvePath(p) : roundedPath(p, 9);
    o.push(`<g data-edge="${e.i == null ? '' : e.i}">${opts.hit && e.i != null ? `<path d="${d}" fill="none" stroke="transparent" stroke-width="14" pointer-events="stroke"/>` : ''}<path d="${d}" fill="none" stroke="${c}" stroke-width="${rel}"${dsh} stroke-linejoin="round"/>`);
    if (e.erd) { o.push(crow(p[0], p[1], c, e.erd[0]) + crow(p[p.length - 1], p[p.length - 2], c, e.erd[1])); }
    else { const q = e.curved ? [p[p.length - 1][0] - (p[p.length - 1][0] - p[0][0]) * .01, p[p.length - 1][1]] : p[p.length - 2];
      if (e.aEnd) o.push(arrowHead(p[p.length - 1], e.curved ? (Math.abs(p[p.length - 1][0] - p[0][0]) > Math.abs(p[p.length - 1][1] - p[0][1]) ? [p[p.length - 1][0] - Math.sign(p[p.length - 1][0] - p[0][0]), p[p.length - 1][1]] : [p[p.length - 1][0], p[p.length - 1][1] - Math.sign(p[p.length - 1][1] - p[0][1])]) : q, c, e.open));
      if (e.aStart) o.push(arrowHead(p[0], p[1], c, e.open)); }
    o.push('</g>');
    if (e.label) labels.push({ at: e.labelAt, pts: p, text: e.label, c: e.color, left: e.labelLeft, seq: e.seq, i: e.i }); });
  // nodes
  pass('node').forEach(n => o.push(`<g data-node="${esc(n.id)}" class="nd">${nodeSVG(n, th)}</g>`));
  pass('note').forEach(n => o.push(`<path d="M${r1(n.x)} ${r1(n.y)} h${r1(n.w - 10)} l10 10 v${r1(n.h - 10)} h${r1(-n.w)} z" fill="${mix('#fde68a', th.paper, .5)}" stroke="#ca8a04"/>` + textLines(n.lines, n.x + 10, n.y + 14, 11, th.ink, null, 'start', 14)));
  // labels on top
  const obst = items.filter(i => i.k === 'node').map(n => ({ x: n.x, y: n.y, w: n.w, h: n.h })); const placed = [];
  const ovl = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  labels.forEach(l => { const lines = wrap(l.text, 170, 11); const w = Math.max(...lines.map(t => measureFn(t, 11))) + 12, h = lines.length * 14 + 6;
    let x, y;
    if (l.at) { x = l.left ? l.at[0] : l.at[0] - w / 2; y = l.seq && !l.left ? l.at[1] - h - 1 : l.at[1] - h / 2; }
    else { const p = l.pts; let best = null; const tot = p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
      for (let i = 0; i < p.length - 1; i++) { const len = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); if (len < 4) continue; const hz = Math.abs(p[i][1] - p[i + 1][1]) < 1;
        for (const t of [.5, .3, .7, .15, .85]) { const cx = p[i][0] + (p[i + 1][0] - p[i][0]) * t, cy = p[i][1] + (p[i + 1][1] - p[i][1]) * t; const r = { x: cx - w / 2, y: cy - h / 2, w, h };
          let sc = obst.reduce((a, o) => a + ovl(r, o), 0) * 4 + placed.reduce((a, o) => a + ovl(r, o), 0) * 6 + Math.abs(t - .5) * 40 + (hz ? 0 : 25) + (len < w + 10 ? 60 : 0) + i * 2;
          if (!best || sc < best.sc) best = { sc, r }; } }
      if (!best) { const q = p[0]; best = { r: { x: q[0] - w / 2, y: q[1] - h / 2 } }; } x = best.r.x; y = best.r.y; }
    placed.push({ x, y, w, h });
    o.push((l.i != null ? `<g data-edge="${l.i}">` : '<g>') + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${h}" rx="5" fill="${th.bg}" opacity="${l.seq ? .85 : .94}"/>` + textLines(lines, x + w / 2, y + 10, 11, l.c || th.muted, 500, 'middle', 14) + '</g>'); });
  pass('ladder').forEach(L => { const up = L.y, dn = L.y + 30; let d = ''; const c = th.ink;
    L.steps.forEach((s, i) => { const yy = s.up ? up : dn; d += (i ? ' L' : 'M') + r1(s.x0) + ' ' + yy + ' L' + r1(s.x1) + ' ' + yy;
      o.push(`<text x="${r1((s.x0 + s.x1) / 2)}" y="${s.up ? up - 9 : dn + 14}" font-size="11" text-anchor="middle" fill="${s.up ? '#d97706' : '#16a34a'}" font-weight="600">${esc(s.t)}</text>`); });
    const ex = L.steps[L.steps.length - 1].x1 + 16;
    o.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="1.8"/><rect x="${r1(ex)}" y="${up - 6}" width="150" height="58" rx="6" fill="${th.paper}" stroke="${th.muted}"/><text x="${r1(ex + 10)}" y="${up + 10}" font-size="11" fill="${th.ink}">Lead time: <tspan font-weight="700">${esc(L.lead)}</tspan></text><text x="${r1(ex + 10)}" y="${up + 26}" font-size="11" fill="${th.ink}">Value-add: <tspan font-weight="700">${esc(L.va)}</tspan></text><text x="${r1(ex + 10)}" y="${up + 42}" font-size="11" fill="${th.ink}">PCE: <tspan font-weight="700">${esc(L.pce)}</tspan></text>`); });
  if (sc.legend) { const L = sc.legend; o.push(`<g class="legend"><rect x="${r1(L.x)}" y="${r1(L.y)}" width="${L.w}" height="${L.h}" rx="8" fill="${th.paper}" stroke="${th.grid}"/><text x="${r1(L.x + 12)}" y="${r1(L.y + 16)}" font-size="11" font-weight="700" fill="${th.ink}">Legend</text>`);
    L.items.forEach((it, i) => { const y = L.y + 36 + i * 20, x = L.x + 12;
      if (it.t === 'line') o.push(`<line x1="${x}" x2="${x + 30}" y1="${y}" y2="${y}" stroke="${th.line}" stroke-width="${it.thick ? 2.8 : 1.6}"${it.dash === 'dashed' ? ' stroke-dasharray="7 5"' : it.dash === 'dotted' ? ' stroke-dasharray="2 4"' : ''}/>` + arrowHead([x + 32, y], [x, y], th.line));
      else if (it.t === 'erd') o.push(`<line x1="${x}" x2="${x + 32}" y1="${y}" y2="${y}" stroke="${th.line}" stroke-width="1.5"/>` + crow([x + 32, y], [x, y], th.line, it.c));
      else o.push(`<rect x="${x + 4}" y="${y - 7}" width="22" height="14" rx="4" fill="${mix(it.c, th.paper, .2)}" stroke="${it.c}"/>`);
      o.push(`<text x="${x + 44}" y="${y}" font-size="11" fill="${th.ink}" dominant-baseline="middle">${esc(it.label)}</text>`); });
    o.push('</g>'); }
  o.push('</svg>'); return o.join('');
}

/* ---------- draw.io (mxGraph) export — opens in diagrams.net, Lucidchart import, Visio via draw.io ---------- */
function toDrawio(sc, title) {
  const cells = []; let id = 2; const nid = {}; const X = s => esc(s).replace(/\n/g, '&#xa;');
  const shapeStyle = n => { const c = n.color || DEFAULT_C, f = mix(c, '#ffffff', .12);
    const base = `fillColor=${f};strokeColor=${c};fontColor=#0f172a;whiteSpace=wrap;html=1;`;
    const m = { cylinder: 'shape=cylinder3;boundedLbl=1;size=10;', queue: 'shape=cylinder3;direction=south;boundedLbl=1;', person: 'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;',
      cloud: 'ellipse;shape=cloud;', diamond: 'rhombus;', 'gateway-x': 'rhombus;', 'gateway-plus': 'rhombus;', 'gateway-o': 'rhombus;', start: 'ellipse;aspect=fixed;', end: 'ellipse;aspect=fixed;strokeWidth=4;',
      timer: 'ellipse;shape=doubleEllipse;', message: 'ellipse;shape=doubleEllipse;', hexagon: 'shape=hexagon;perimeter=hexagonPerimeter2;size=0.12;', parallelogram: 'shape=parallelogram;size=0.1;',
      document: 'shape=document;boundedLbl=1;size=0.15;', stadium: 'rounded=1;arcSize=50;', note: 'shape=note;size=12;fillColor=#fef3c7;strokeColor=#ca8a04;', folder: 'shape=folder;', component: 'shape=component;',
      inventory: 'triangle;direction=north;fillColor=#fde68a;strokeColor=#d97706;', factory: 'shape=mxgraph.lean_mapping.outside_sources;', process: 'rounded=0;', rect: 'rounded=0;', subprocess: 'rounded=1;' };
    return (m[n.shape] || 'rounded=1;arcSize=12;') + base; };
  const below = s => /person|start|end|timer|message|diamond|gateway|inventory/.test(s);
  sc.items.forEach(it => {
    if (it.k === 'group') { cells.push(`<mxCell id="${id}" value="${X(it.label)}" style="rounded=${it.lane ? 0 : 1};arcSize=4;${it.dash === 'dashed' ? 'dashed=1;' : ''}fillColor=${mix(it.color, '#ffffff', .05)};strokeColor=${mix(it.color, '#ffffff', .7)};verticalAlign=top;align=left;spacingLeft=10;fontStyle=1;fontColor=#334155;${it.lane ? 'horizontal=0;align=center;verticalAlign=middle;' : ''}container=0;" vertex="1" parent="1"><mxGeometry x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}" as="geometry"/></mxCell>`); id++; }
    else if (it.k === 'colbg' || it.k === 'frame') { cells.push(`<mxCell id="${id}" value="${it.k === 'frame' ? X(it.type + (it.label ? ' [' + it.label + ']' : '')) : ''}" style="rounded=1;arcSize=2;fillColor=${it.k === 'frame' ? 'none' : mix(it.color, '#ffffff', .06)};strokeColor=${it.k === 'frame' ? '#64748b' : 'none'};verticalAlign=top;align=left;spacingLeft=6;fontStyle=1;" vertex="1" parent="1"><mxGeometry x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}" as="geometry"/></mxCell>`); id++; }
    else if (it.k === 'colhead') { cells.push(`<mxCell id="${id}" value="${X(it.label)}" style="rounded=1;fillColor=${it.color};strokeColor=none;fontColor=#ffffff;fontStyle=1;fontSize=14;" vertex="1" parent="1"><mxGeometry x="${r1(it.x)}" y="${r1(it.y)}" width="${it.w}" height="${it.h}" as="geometry"/></mxCell>`); id++; }
  });
  sc.items.forEach(it => {
    if (it.k === 'lifeline') { cells.push(`<mxCell id="${id++}" style="endArrow=none;dashed=1;strokeColor=#94a3b8;" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(it.x)}" y="${r1(it.y0)}" as="sourcePoint"/><mxPoint x="${r1(it.x)}" y="${r1(it.y1)}" as="targetPoint"/></mxGeometry></mxCell>`); }
    if (it.k === 'node') { let label = it.lines.join(' '); if (it.sub && it.sub.length) label += '\n' + it.sub.join(' ');
      if (it.shape === 'table') { const rows = it.fields.length; cells.push(`<mxCell id="${id}" value="${X(label)}" style="swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize=30;fillColor=${it.color || '#0176d3'};fontColor=#ffffff;strokeColor=${it.color || '#0176d3'};rounded=1;arcSize=6;" vertex="1" parent="1"><mxGeometry x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}" as="geometry"/></mxCell>`);
        const pid = id; nid[it.id] = id; id++; it.fields.forEach((f, i) => { cells.push(`<mxCell id="${id++}" value="${X((f.flags.includes('pk') ? 'PK ' : f.flags.includes('fk') ? 'FK ' : '') + f.name + ' : ' + f.type)}" style="text;align=left;verticalAlign=middle;spacingLeft=8;fontSize=12;" vertex="1" parent="${pid}"><mxGeometry y="${34 + i * 22}" width="${r1(it.w)}" height="22" as="geometry"/></mxCell>`); }); return; }
      if (it.vsm) label += '\n' + it.vsm.join('\n');
      const st = shapeStyle(it); const geo = below(it.shape) && it.core ? { x: it.x + it.w / 2 - it.core / 2, y: it.y, w: it.core, h: it.core } : { x: it.x, y: it.y, w: it.w, h: it.h };
      cells.push(`<mxCell id="${id}" value="${X(label)}" style="${st}${below(it.shape) ? 'verticalLabelPosition=bottom;verticalAlign=top;' : ''}" vertex="1" parent="1"><mxGeometry x="${r1(geo.x)}" y="${r1(geo.y)}" width="${r1(geo.w)}" height="${r1(geo.h)}" as="geometry"/></mxCell>`);
      if (!it.foot) nid[it.id] = id; id++; }
    if (it.k === 'note') { cells.push(`<mxCell id="${id++}" value="${X(it.lines.join(' '))}" style="shape=note;size=10;fillColor=#fef3c7;strokeColor=#ca8a04;whiteSpace=wrap;html=1;align=left;spacingLeft=6;" vertex="1" parent="1"><mxGeometry x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}" as="geometry"/></mxCell>`); }
  });
  sc.items.filter(i => i.k === 'edge').forEach(e => { const p = e.pts; const s = nid[e.from], t = nid[e.to];
    const st = `edgeStyle=${e.curved ? 'orthogonalEdgeStyle;curved=1' : 'orthogonalEdgeStyle'};rounded=1;html=1;strokeColor=${e.color || '#475569'};${e.dash === 'dashed' ? 'dashed=1;' : e.dash === 'dotted' ? 'dashed=1;dashPattern=2 4;' : ''}${e.thick ? 'strokeWidth=3;' : ''}`
      + (e.erd ? `startArrow=${ERM[e.erd[0]]};endArrow=${ERM[e.erd[1]]};startFill=0;endFill=0;` : `endArrow=${e.aEnd ? (e.open ? 'open' : 'block') : 'none'};startArrow=${e.aStart ? 'block' : 'none'};`);
    const pts = p.slice(1, -1).map(q => `<mxPoint x="${r1(q[0])}" y="${r1(q[1])}"/>`).join('');
    cells.push(`<mxCell id="${id++}" value="${X(e.label || '')}" style="${st}fontSize=11;labelBackgroundColor=#ffffff;" edge="1" parent="1"${s && !e.seq ? ` source="${s}"` : ''}${t && !e.seq ? ` target="${t}"` : ''}><mxGeometry relative="1" as="geometry"><mxPoint x="${r1(p[0][0])}" y="${r1(p[0][1])}" as="sourcePoint"/><mxPoint x="${r1(p[p.length - 1][0])}" y="${r1(p[p.length - 1][1])}" as="targetPoint"/>${pts ? `<Array as="points">${pts}</Array>` : ''}</mxGeometry></mxCell>`); });
  if (sc.header) { cells.unshift(`<mxCell id="${id++}" value="${X(sc.header.title)}" style="text;fontSize=22;fontStyle=1;align=left;" vertex="1" parent="1"><mxGeometry x="32" y="28" width="${sc.w - 64}" height="32" as="geometry"/></mxCell>` + (sc.header.lines.length ? `<mxCell id="${id++}" value="${X(sc.header.lines.join(' ') + (sc.header.chips.length ? '\n' + sc.header.chips.join('  •  ') : ''))}" style="text;fontSize=13;align=left;verticalAlign=top;whiteSpace=wrap;fontColor=#64748b;" vertex="1" parent="1"><mxGeometry x="32" y="62" width="${sc.w - 64}" height="${sc.header.h - 40}" as="geometry"/></mxCell>` : '')); }
  return `<mxfile host="Diagram Studio"><diagram name="${X(title || 'Diagram')}"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel></diagram></mxfile>`;
}
const ERM = { one: 'ERmandOne', many: 'ERoneToMany', zmany: 'ERzeroToMany', zone: 'ERzeroToOne' };

/* ---------- Mermaid export ---------- */
function toMermaid(ast) {
  const sid = s => 'n_' + String(s).replace(/[^A-Za-z0-9_]/g, '_'); const q = s => '"' + String(s).replace(/"/g, "'") + '"';
  if (ast.kind === 'sequence') { const o = ['sequenceDiagram']; if (/on|true/i.test(ast.meta.autonumber || '')) o.push('  autonumber');
    ast.parts.forEach(p => o.push(`  ${/person/.test(p.attrs.shape || '') ? 'actor' : 'participant'} ${sid(p.id)} as ${p.name}`));
    let d = 1; ast.seq.forEach(e => { const pad = '  '.repeat(d);
      if (e.k === 'msg') o.push(`${pad}${sid(e.from)}${e.dash === 'solid' ? '->>' : '-->>'}${sid(e.to)}: ${e.label || ' '}`);
      else if (e.k === 'start') { o.push(`${pad}${e.type === 'region' || e.type === 'group' ? 'rect rgba(124,58,237,.08)' : e.type} ${e.label || ''}`); d++; }
      else if (e.k === 'else') o.push(`${'  '.repeat(d - 1)}${'else'} ${e.label || ''}`); else if (e.k === 'end') { d = Math.max(1, d - 1); o.push(`${'  '.repeat(d)}end`); }
      else if (e.k === 'note') o.push(`${pad}Note ${e.pos} ${e.ps.map(sid).join(',')}: ${e.text}`); });
    return o.join('\n'); }
  if (ast.kind === 'erd') { const o = ['erDiagram']; const card = { one: '||', many: '|{', zmany: 'o{', zone: 'o|' }; const cardR = { one: '||', many: '}|', zmany: '}o', zone: '|o' };
    ast.edges.forEach(e => { const c = erdCard(e); o.push(`  ${sid(e.from)} ${cardR[c[0]]}--${card[c[1]]} ${sid(e.to)} : ${q(e.label || 'relates')}`); });
    ast.order.forEach(id => { const n = ast.nodes[id]; o.push(`  ${sid(id)} {`); n.fields.forEach(f => o.push(`    ${(f.type || 'string').replace(/\W/g, '_')} ${f.name.replace(/\W/g, '_')}${f.flags.includes('pk') ? ' PK' : f.flags.includes('fk') ? ' FK' : ''}`)); o.push('  }'); });
    return o.join('\n'); }
  if (ast.kind === 'sipoc') return 'flowchart LR\n' + ['suppliers', 'inputs', 'process', 'outputs', 'customers'].map(k => `  subgraph ${k}\n${(ast.sipoc[k] || []).map((t, i) => `    ${k}${i}[${q(t)}]`).join('\n')}\n  end`).join('\n');
  const dir = { right: 'LR', down: 'TB', left: 'RL', up: 'BT' }[(ast.meta.direction || 'right').toLowerCase()] || 'LR';
  const o = ['flowchart ' + (ast.kind === 'lanes' ? 'LR' : dir)];
  const shp = n => { const l = q(LBL(n)); const s = shapeOf(n, ast.kind); return s === 'cylinder' ? `[(${l})]` : s === 'diamond' || s.startsWith('gateway') ? `{${l}}` : s === 'start' || s === 'end' ? `((${l}))` : s === 'stadium' ? `([${l}])` : s === 'hexagon' ? `{{${l}}}` : s === 'parallelogram' ? `[/${l}/]` : s === 'queue' ? `[(${l})]` : s === 'rect' || s === 'process' ? `[${l}]` : `(${l})`; };
  const emit = (g, pad) => g.items.forEach(it => { if (it.t === 'n') o.push(pad + sid(it.id) + shp(ast.nodes[it.id])); else { const gg = ast.groups[it.id]; o.push(`${pad}subgraph ${sid(gg.id)}[${q(gg.attrs.label || gg.name)}]`); emit(gg, pad + '  '); o.push(pad + 'end'); } });
  emit(ast.root, '  ');
  ast.edges.forEach(e => { const a = e.dash === 'dashed' ? '-.->' : e.dash === 'dotted' ? '-.->' : e.thick ? '==>' : e.arrowEnd ? '-->' : '---'; const ar = e.arrowStart && e.arrowEnd ? (e.dash === 'solid' ? '<-->' : '<-.->') : a;
    o.push(`  ${sid(e.from)} ${ar}${e.label ? '|' + q(e.label) + '|' : ''} ${sid(e.to)}`); });
  return o.join('\n');
}

/* ---------- lint: architecture quality checks ---------- */
function lint(ast) {
  const w = []; const n = ast.kind === 'sequence' ? ast.parts.length : ast.order.length;
  if (!ast.meta.title) w.push(['warn', 'Add a title: every diagram needs a header that states its scope.']);
  if (!ast.meta.description) w.push(['info', 'Add a description: one sentence on purpose and audience.']);
  if (!ast.meta.level && /architecture|context|container|component|enterprise|integration|deployment|c4/.test(ast.meta.type)) w.push(['info', 'Set level: L1–L4 so readers know the zoom level.']);
  if (n > 40) w.push(['warn', n + ' elements — consider splitting into a higher-level and a detail view (keep under ~30).']);
  const unl = ast.edges.filter(e => !e.label).length; if (ast.kind === 'graph' && unl > 2) w.push(['info', unl + ' unlabelled connectors — label each with the verb, protocol or data that moves.']);
  if (ast.kind !== 'sequence' && ast.kind !== 'sipoc') { const deg = {}; ast.edges.forEach(e => { deg[e.from] = 1; deg[e.to] = 1; });
    const iso = ast.order.filter(id => !deg[id]); if (iso.length && ast.edges.length) w.push(['warn', 'Not connected: ' + iso.slice(0, 5).join(', ') + (iso.length > 5 ? '…' : '')]); }
  if (ast.kind === 'erd') ast.order.forEach(id => { if (!ast.nodes[id].fields.some(f => f.flags.includes('pk'))) w.push(['warn', id + ' has no primary key']); });
  if (ast.kind === 'lanes') { if (!ast.order.some(id => shapeOf(ast.nodes[id], ast.kind) === 'start' || shapeOf(ast.nodes[id], ast.kind) === 'message')) w.push(['info', 'Add a start event (shape: start).']); if (!ast.order.some(id => shapeOf(ast.nodes[id], ast.kind) === 'end')) w.push(['info', 'Add an end event (shape: end).']); }
  ast.errors.forEach(e => w.push(['error', e]));
  return w;
}

function render(src, opts) { opts = opts || {}; const ast = parse(src); const L = layout(ast); const sc = build(ast, L, opts.overrides, opts); return { ast, L, scene: sc, svg: toSVG(sc, opts.theme || 'light', opts) }; }

const API = { shapeOf, wrap, parseAttrs, splitLine, TYPES, parse, layout, build, toSVG, toDrawio, toMermaid, lint, render, THEMES, PAL, ICON_ALIAS,
  setMeasure: f => { measureFn = f; }, setIcons: i => { ICONS = i; }, iconSVG, iconNode, esc, mix, col };
G.DiagramEngine = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
