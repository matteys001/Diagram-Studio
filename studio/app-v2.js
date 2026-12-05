/* Diagram Studio — application layer (v2). Builds on the v1 app: same engine, DSL, templates and exports. */
{
const E = window.DiagramEngine, T = window.DS_TEMPLATES || [], H = window.DS_HELP || { articles: [], faq: [], tour: [], keys: [], components: [] };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const IC = (window.lucide && window.lucide.icons) || {};
E.setIcons(IC);
const ico = (n, s) => E.iconSVG(n, 0, 0, s || 16, 'currentColor').replace(' x="0" y="0"', '');
const paintIcons = root => (root || document).querySelectorAll('[data-i]').forEach(el => { if (!el.firstChild) el.innerHTML = ico(el.dataset.i); });
paintIcons();
const el = (tag, props, kids) => { const n = document.createElement(tag); if (props) for (const k in props) { if (k === 'style') n.style.cssText = props[k]; else if (k.startsWith('data-') || k === 'role' || k.startsWith('aria-')) n.setAttribute(k, props[k]); else n[k] = props[k]; } (kids || []).forEach(k => k != null && n.append(k)); return n; };
const icoEl = (n, s) => { const x = el('span', { style: 'display:inline-flex' }); x.innerHTML = ico(n, s); return x; };
const clone = o => JSON.parse(JSON.stringify(o));
const esc = E.esc;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');

/* ---------- text measurement with the real font ---------- */
const mctx = document.createElement('canvas').getContext('2d'); const mc = new Map();
E.setMeasure((t, size, bold) => { const k = size + (bold ? 'b' : 'n') + t; let v = mc.get(k);
  if (v == null) { mctx.font = (bold ? '600 ' : '400 ') + size + 'px Inter, system-ui, sans-serif'; v = mctx.measureText(String(t)).width; mc.set(k, v); } return v; });

const UI_THEMES = { light: { bg: '#f4f5f4', paper: '#ffffff', ink: '#0d1117', muted: '#6b7370', line: '#4b5563', grid: '#d6dcd8' },
  dark: { bg: '#0a1410', paper: '#0f1c16', ink: '#e6eee9', muted: '#8fa198', line: '#a3b5aa', grid: '#1e3229' } };
const themeName = () => { const t = document.documentElement.dataset.theme; if (t === 'dark' || t === 'light') return t; return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };

/* ---------- small storage helper (one viewer, best-effort) ---------- */
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

/* ---------- state ---------- */
const STATUSES = ['Draft', 'In review', 'Approved', 'Archived'];
const newId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let doc = { id: null, name: 'Untitled diagram', folder: '', status: 'Draft', starred: false, created: 0, updated: 0, where: null };
let S = { dsl: '', ov: {} };
let ast, L, scene, good = null; // good = last valid {ast, L}
let sel = { nodes: [], edge: null, group: null };
let tool = 'select', zoom = 1, panX = 0, panY = 0, prevShift = null, spaceDown = false, hoverId = null;
let grid = store.get('ds.grid', false), view = store.get('ds.view', innerWidth < 1100 ? 'canvas' : 'split');
let hist = [], fut = [], lastPush = 0;
let dirty = false, ver = 0, saving = false, pendingSave = false, asTimer = 0, autosave = store.get('ds.autosave', true);
let ctxName = 'canvas', guides = [], marquee = null, ghostLine = null, ghostRect = null;
const code = $('#code'), stage = $('#stage'), cv = $('#cv'), ghost = $('#ghost');

/* ---------- toast & dialogs ---------- */
function toast(msg, action, fn) { const t = $('#toast'); t.textContent = ''; t.append(el('span', { textContent: msg })); if (action) { const b = el('button', { textContent: action }); b.onclick = () => { t.classList.remove('on'); fn(); }; t.append(b); }
  t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), action ? 6000 : 2800); }
function dialog({ title, body, fields, ok = 'OK', danger, cancel = 'Cancel' }) {
  return new Promise(res => {
    const m = $('#dlgM'); $('#dlgH').textContent = title; const B = $('#dlgB'), F = $('#dlgF'); B.textContent = ''; F.textContent = '';
    if (body) B.append(el('p', { textContent: body, style: 'margin:0 0 10px;color:var(--ink2)' }));
    const inputs = {};
    (fields || []).forEach(f => { let inp;
      if (f.options) { inp = el('select'); f.options.forEach(o => inp.append(el('option', { value: o, textContent: o, selected: o === f.value }))); }
      else if (f.area) inp = el('textarea', { value: f.value || '', rows: 3 });
      else { inp = el('input', { value: f.value || '', placeholder: f.placeholder || '' }); if (f.list) { const id = 'dl' + Math.random().toString(36).slice(2); const dl = el('datalist', { id }); f.list.forEach(v => dl.append(el('option', { value: v }))); B.append(dl); inp.setAttribute('list', id); } }
      inputs[f.key] = inp; B.append(el('label', { className: 'fld', style: 'margin-bottom:10px' }, [el('span', { textContent: f.label }), inp])); });
    const close = v => { m.classList.remove('on'); document.removeEventListener('keydown', kd, true); res(v); };
    const okb = el('button', { className: 'btn ' + (danger ? 'pri' : 'acc'), textContent: ok }); if (danger) okb.style.cssText = 'background:var(--err);border-color:var(--err);color:#fff';
    okb.onclick = () => { const v = {}; for (const k in inputs) v[k] = inputs[k].value.trim(); close(fields ? v : true); };
    if (cancel) { const cb = el('button', { className: 'btn', textContent: cancel }); cb.onclick = () => close(null); F.append(cb); } F.append(okb);
    const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); okb.click(); } };
    document.addEventListener('keydown', kd, true); m.classList.add('on'); setTimeout(() => { const f = Object.values(inputs)[0]; f ? (f.focus(), f.select && f.select()) : okb.focus(); }, 30);
  });
}
const confirmDlg = (title, body, ok, danger) => dialog({ title, body, ok, danger });

/* ---------- render pipeline ---------- */
const structural = a => a.errLines && a.errLines.length > 0;
function relayout(opts) {
  ast = E.parse(S.dsl);
  const bad = structural(ast);
  if (!bad) { try { L = E.layout(ast); good = { ast, L }; } catch (e) { L = null; } }
  else if (!good) { try { L = E.layout(ast); } catch (e) { L = null; } }
  if (!bad) placeOrphans();
  paint(); renderChecks(); highlight(); syncDocFromAst(); syncBar(); renderCtxbar();
  const r = $('#banner'); if (bad && good) { $('#bannerMsg').textContent = 'Showing the last valid diagram — ' + ast.errors[0]; r.classList.add('on'); } else r.classList.remove('on');
  const eb = $('#errbar'); if (ast.errors.length && ast.errLines.length) { $('#errMsg').textContent = ast.errors[0]; eb.classList.add('on'); } else eb.classList.remove('on');
  const empty = !(ast.order.length || ast.parts.length || Object.keys(ast.sipoc).length);
  $('#cvEmpty').classList.toggle('on', empty && !bad); $('#tools').style.visibility = '';
}
function renderAst() { return structural(ast) && good ? good.ast : ast; }
function renderL() { return structural(ast) && good ? good.L : L; }
function paint() {
  const A = renderAst(), LL = renderL(); let svg;
  try { scene = E.build(A, LL, S.ov, {}); svg = E.toSVG(scene, UI_THEMES[themeName()], { grid, transparent: true, hit: true }); }
  catch (e) { console.error(e); return; }
  if (prevShift && (prevShift[0] !== scene.shift[0] || prevShift[1] !== scene.shift[1])) { panX -= (scene.shift[0] - prevShift[0]) * zoom; panY -= (scene.shift[1] - prevShift[1]) * zoom; }
  prevShift = scene.shift.slice();
  stage.innerHTML = svg; applyXf(); drawOverlay(); queueMini(svg);
}
/* newly added unpinned nodes that land on top of pinned ones are moved to free space */
function placeOrphans() {
  if (!L || !L.auto || ast.kind === 'sequence' || ast.kind === 'sipoc') return;
  const pinned = ast.order.filter(id => S.ov[id] && S.ov[id].x != null); if (!pinned.length) return;
  const R = id => { const a = L.auto[id], d = S.ov[id]; return d && d.x != null ? { x: d.x, y: d.y, w: a.w, h: a.h } : { x: a.x + (d ? d.dx || 0 : 0), y: a.y + (d ? d.dy || 0 : 0), w: a.w, h: a.h }; };
  const pr = pinned.map(R); let maxX = Math.max(...pr.map(r => r.x + r.w)), minY = Math.min(...pr.map(r => r.y)); let y = minY, moved = false;
  ast.order.filter(id => !(S.ov[id] && S.ov[id].x != null)).forEach(id => { const r = R(id);
    if (pr.some(p => r.x < p.x + p.w + 10 && r.x + r.w > p.x - 10 && r.y < p.y + p.h + 10 && r.y + r.h > p.y - 10)) { S.ov[id] = { x: maxX + 80, y }; y += r.h + 30; moved = true; } });
  if (moved) persistWork();
}

/* ---------- view, zoom, minimap ---------- */
function applyXf() { stage.style.transform = `translate(${panX}px,${panY}px) scale(${zoom})`; $('#zoomLbl').textContent = Math.round(zoom * 100) + '%'; drawOverlay(); miniVp(); }
function fit() { if (!scene) return; const W = cv.clientWidth, Hh = cv.clientHeight - 64; zoom = Math.max(.08, Math.min(1, Math.min((W - 40) / scene.w, (Hh - 20) / scene.h))); panX = (W - scene.w * zoom) / 2; panY = Math.max(10, (Hh - scene.h * zoom) / 2); applyXf(); }
function zoomAt(f, cx, cy) { const nz = Math.max(.08, Math.min(4, zoom * f)); panX = cx - (cx - panX) * nz / zoom; panY = cy - (cy - panY) * nz / zoom; zoom = nz; applyXf(); }
const toScene = (cx, cy) => { const r = cv.getBoundingClientRect(); return [(cx - r.left - panX) / zoom, (cy - r.top - panY) / zoom]; };
let miniT = 0; const mini = $('#mini');
function queueMini(svg) { clearTimeout(miniT); miniT = setTimeout(() => { const old = mini.querySelector('svg'); if (old) old.remove(); const d = document.createElement('div'); d.innerHTML = svg.replace(/<svg ([^>]*?)width="\d+" height="\d+"/, '<svg $1preserveAspectRatio="xMidYMid meet"'); const s = d.firstChild; if (s) { s.style.pointerEvents = 'none'; mini.prepend(s); } miniVp(); }, 250); }
function miniVp() { if (!scene) return; const W = 190, Hh = 124, k = Math.min(W / scene.w, Hh / scene.h), ox = (W - scene.w * k) / 2, oy = (Hh - scene.h * k) / 2;
  const x0 = -panX / zoom, y0 = -panY / zoom, w = cv.clientWidth / zoom, h = cv.clientHeight / zoom; const vp = $('#miniVp');
  vp.style.left = Math.max(0, ox + x0 * k) + 'px'; vp.style.top = Math.max(0, oy + y0 * k) + 'px'; vp.style.width = Math.min(W, w * k) + 'px'; vp.style.height = Math.min(Hh, h * k) + 'px'; mini._k = { k, ox, oy }; }
function miniJump(e) { const r = mini.getBoundingClientRect(), m = mini._k; if (!m) return; const sx = (e.clientX - r.left - m.ox) / m.k, sy = (e.clientY - r.top - m.oy) / m.k; panX = cv.clientWidth / 2 - sx * zoom; panY = cv.clientHeight / 2 - sy * zoom; applyXf(); }
mini.addEventListener('pointerdown', e => { e.stopPropagation(); miniJump(e); const mv = ev => miniJump(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
function setView(v) { view = v; store.set('ds.view', v); document.body.classList.remove('v-canvas', 'v-split', 'v-code'); document.body.classList.add('v-' + v); $$('#viewSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); setTimeout(() => { fit(); }, 200); if (v === 'code') showTab('tCode'); }
$$('#viewSeg button').forEach(b => b.onclick = () => setView(b.dataset.v));

/* ---------- code editor with syntax highlighting ---------- */
const META_RE = /^(\s*)(title|description|type|direction|level|style|author|date|version|autonumber|edges|status|audience|notation|spacing|subtitle|owner|legend|pack|suppliers|inputs|process|outputs|customers)(\s*:)(.*)$/i;
const TOK = /(\[[^\]]*\])|(\s(?:<-->|<->|-->|<--|->|<-|<>|==>|\.\.>|--|>|<|-)\s)|([{}])|(:\s.*$)/g;
function hlLine(l) {
  if (/^\s*(\/\/|#)/.test(l)) return `<span class="tk-c">${esc(l)}</span>`;
  const m = l.match(META_RE); if (m && !/\s(>|-->|<|<>|\.\.>|==>)\s/.test(l)) return esc(m[1]) + `<span class="tk-m">${esc(m[2])}</span>${esc(m[3])}<span class="tk-v">${esc(m[4])}</span>`;
  let out = '', last = 0, mm; TOK.lastIndex = 0; const grp = /\{\s*$/.test(l);
  while ((mm = TOK.exec(l))) { let pre = l.slice(last, mm.index); out += grp && !last ? `<span class="tk-g">${esc(pre)}</span>` : esc(pre);
    if (mm[1]) out += '<span class="tk-b">[</span>' + esc(mm[1].slice(1, -1)).replace(/([\w-]+)(\s*:)/g, '<span class="tk-k">$1</span>$2') + '<span class="tk-b">]</span>';
    else if (mm[2]) out += `<span class="tk-o">${esc(mm[2])}</span>`; else if (mm[3]) out += `<span class="tk-b">${esc(mm[3])}</span>`; else if (mm[4]) out += `<span class="tk-l">${esc(mm[4])}</span>`;
    last = mm.index + mm[0].length; }
  const tail = l.slice(last); out += grp && !last ? `<span class="tk-g">${esc(tail)}</span>` : esc(tail); return out;
}
function highlight() { const errs = new Set((ast && ast.errLines) || []); const ls = code.value.split('\n');
  $('#hl').innerHTML = ls.map((l, i) => errs.has(i) ? `<span class="ln-err" style="display:inline-block;min-width:100%">${hlLine(l) || ' '}</span>` : hlLine(l)).join('\n') + '\n ';
  let g = ''; for (let i = 1; i <= ls.length; i++) g += i + '\n'; $('#gut').textContent = g; syncScroll(); }
function syncScroll() { $('#hl').style.transform = `translate(${-code.scrollLeft}px,${-code.scrollTop}px)`; $('#gut').scrollTop = code.scrollTop; }
code.addEventListener('scroll', syncScroll);
let deb; code.addEventListener('input', () => { highlight(); clearTimeout(deb); deb = setTimeout(() => { pushHist(true); S.dsl = code.value; markDirty(); relayout(); }, 260); });
code.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = code.selectionStart; code.setRangeText('  ', s, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input')); } });
code.addEventListener('focus', () => setCtx('code'));
function gotoLine(n) { if (n == null || n < 0) return; if (view === 'canvas') setView('split'); showTab('tCode'); const ls = code.value.split('\n'); let p = 0; for (let i = 0; i < n && i < ls.length; i++) p += ls[i].length + 1;
  code.focus(); code.setSelectionRange(p, p + (ls[n] || '').length); code.scrollTop = Math.max(0, n * 20 - 100); syncScroll(); }
$('#errGo').onclick = $('#bannerGo').onclick = () => gotoLine(ast.errLines[0]);

/* ---------- history ---------- */
function pushHist(coalesce) { const now = Date.now(); if (coalesce && now - lastPush < 900) { lastPush = now; return; } hist.push(clone(S)); if (hist.length > 200) hist.shift(); fut.length = 0; lastPush = now; }
function setDsl(dsl, ov, noHist) { if (!noHist) pushHist(); S = { dsl, ov: ov || S.ov }; code.value = dsl; markDirty(); relayout(); renderInsp(); }
function undo() { if (!hist.length) return toast('Nothing to undo'); fut.push(clone(S)); S = hist.pop(); code.value = S.dsl; markDirty(); clearSelMissing(); relayout(); renderInsp(); }
function redo() { if (!fut.length) return toast('Nothing to redo'); hist.push(clone(S)); S = fut.pop(); code.value = S.dsl; markDirty(); clearSelMissing(); relayout(); renderInsp(); }

/* ---------- DSL rewriting ---------- */
const lines = () => S.dsl.split('\n');
const fmtVal = v => /[,\[\]]/.test(v) ? '"' + String(v).replace(/"/g, "'") + '"' : v;
const fmtAttrs = o => Object.entries(o).filter(([, v]) => v !== '' && v != null && v !== false).map(([k, v]) => v === true ? k : k + ': ' + fmtVal(v)).join(', ');
const OPS_SRC = '<-->|<->|-->|<--|->|<-|<>|==>|\\.\\.>|--|>|<|-';
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function rewriteDecl(ls, lineNo, patch, newName) {
  const raw = ls[lineNo]; const ind = raw.match(/^\s*/)[0]; let t = raw.trim();
  const pre = (t.match(/^(actor|participant|database|queue)\s+/i) || [''])[0]; t = t.slice(pre.length);
  const sp = E.splitLine(t); const attrs = Object.assign({}, sp.attrs, patch || {}); Object.keys(patch || {}).forEach(k => { if (patch[k] === '' || patch[k] == null) delete attrs[k]; });
  const a = fmtAttrs(attrs); ls[lineNo] = ind + pre + (newName || sp.body) + (a ? ' [' + a + ']' : '') + (sp.open ? ' {' : '');
}
const findNode = id => (ast.nodes && ast.nodes[id]) || (ast.parts || []).find(p => p.id === id);
function patchNodes(ids, patch) { const ls = lines(); let ins = 0;
  ids.forEach(id => { const n = findNode(id); if (!n) return;
    if (n.line >= 0) rewriteDecl(ls, n.line + ins, patch);
    else { const at = n.first != null && n.first >= 0 ? n.first + ins : ls.length; const ind = at < ls.length ? ls[at].match(/^\s*/)[0] : ''; const a = fmtAttrs(Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== '')));
      ls.splice(at, 0, ind + id + (a ? ' [' + a + ']' : '')); ins++; } });
  return ls.join('\n'); }
function setNodeAttrs(ids, patch) { ids = [].concat(ids); setDsl(patchNodes(ids, patch)); }
function setGroupAttrs(id, patch) { const g = ast.groups[id]; if (!g || g.line == null) return; const ls = lines(); rewriteDecl(ls, g.line, patch); setDsl(ls.join('\n')); }
function setMeta(dsl, key, val) { const ls = dsl.split('\n'); const re = new RegExp('^\\s*' + key + '\\s*:', 'i'); const i = ls.findIndex(l => re.test(l));
  if (val == null || val === '') { if (i >= 0) ls.splice(i, 1); } else if (i >= 0) ls[i] = key + ': ' + val;
  else { let at = 0; const order = ['title', 'description', 'type', 'level', 'style', 'status']; for (let k = 0; k < ls.length; k++) { if (/^\s*(title|description|type|level|style|status|direction|author|version)\s*:/i.test(ls[k])) at = k + 1; else if (ls[k].trim()) break; } ls.splice(at, 0, key + ': ' + val); }
  return ls.join('\n'); }
function edgeLine(e, patch) { const o = Object.assign({ from: e.ff ? e.from + '.' + e.ff : e.from, to: e.tf ? e.to + '.' + e.tf : e.to, op: e.op, label: e.label, attrs: Object.assign({}, e.attrs) }, patch);
  const a = fmtAttrs(o.attrs); return o.from + ' ' + o.op + ' ' + o.to + (o.label ? ': ' + o.label : '') + (a ? ' [' + a + ']' : ''); }
function updateEdge(i, patch) { const e = ast.edges[i]; if (!e) return; const ls = lines(); const same = ast.edges.filter(x => x.line === e.line).length; const ind = ls[e.line].match(/^\s*/)[0];
  if (same === 1) ls[e.line] = ind + edgeLine(e, patch); else ls.splice(e.line + 1, 0, ind + edgeLine(e, patch)); setDsl(ls.join('\n')); }
function validName(n) { return n && !/[:\[\]{}]/.test(n) && !new RegExp('\\s(' + OPS_SRC + ')\\s').test(' ' + n + ' ') && !/^(title|description|type|level|style|direction|legend|status)$/i.test(n); }
function renameIdent(oldN, newN) {
  const ls = lines(); const o = reEsc(oldN);
  const re = new RegExp('(^\\s*(?:actor\\s+|participant\\s+|database\\s+|queue\\s+|note\\s+(?:over|left of|right of)\\s+)?|,\\s*|\\s(?:' + OPS_SRC + ')\\s+)' + o + '(?=\\s*$|\\s*[,:\\[{.]|\\s+(?:' + OPS_SRC + ')\\s)', 'g');
  const out = ls.map(l => /^\s*(title|description|legend|type|level|style)\s*:/i.test(l) ? l : l.replace(re, (m, p) => p + newN)).join('\n');
  const ov = Object.assign({}, S.ov); if (ov[oldN]) { ov[newN] = ov[oldN]; delete ov[oldN]; }
  return { dsl: out, ov };
}
function renameNode(id, val) { val = (val || '').trim(); const n = findNode(id); if (!n || !val || val === (n.attrs.label || n.name)) return;
  if (validName(val) && !findNode(val) && !(ast.groups && ast.groups[val])) { const r = renameIdent(id, val); r.dsl = patchNodes0(r.dsl, val, { label: '' }); setDsl(r.dsl, r.ov); sel.nodes = sel.nodes.map(x => x === id ? val : x); renderInsp(); paint(); }
  else setNodeAttrs([id], { label: val }); }
function patchNodes0(dsl, id, patch) { const keep = S.dsl; S.dsl = dsl; const a0 = ast; ast = E.parse(dsl); const out = findNode(id) ? patchNodes([id], patch) : dsl; ast = a0; S.dsl = keep; return out; }
function renameGroup(id, val) { val = (val || '').trim(); if (!val || val === id) return; if (validName(val) && !findNode(val) && !ast.groups[val]) { const r = renameIdent(id, val); setDsl(r.dsl); sel.group = val; renderInsp(); } else setGroupAttrs(id, { label: val }); }
function uniqueName(base) { let n = base, i = 2; while (findNode(n) || (ast.groups && ast.groups[n])) n = base + ' ' + i++; return n; }

/* positions: pin = absolute layout coordinates so the canvas stays where people put things */
function curRects() { const m = {}; (scene ? scene.items : []).forEach(i => { if (i.k === 'node' && !i.foot) m[i.id] = { x: i.x - scene.shift[0], y: i.y - scene.shift[1], w: i.w, h: i.h }; }); return m; }
function pinAll(ov) { const r = curRects(); const o = Object.assign({}, ov || S.ov); Object.keys(r).forEach(id => { o[id] = { x: r[id].x, y: r[id].y }; }); return o; }
const movable = () => !!L && ast.kind !== 'sequence' && ast.kind !== 'sipoc';
/* apply a structural canvas edit while keeping everything else where it is */
function stableEdit(dsl, place) { // place: {id: [cx, cy] scene coords}
  pushHist(); const ov = movable() ? pinAll() : Object.assign({}, S.ov); const sh = scene ? scene.shift.slice() : [0, 0];
  S = { dsl, ov }; code.value = dsl; ast = E.parse(dsl); try { L = E.layout(ast); } catch (e) {}
  if (place && L && L.auto) Object.entries(place).forEach(([id, [cx, cy]]) => { const a = L.auto[id]; if (a) S.ov[id] = { x: cx - sh[0] - a.w / 2, y: cy - sh[1] - a.h / 2 }; });
  if (!store.get('ds.pinTip', false) && movable()) { store.set('ds.pinTip', true); setTimeout(() => toast('Your arrangement is kept as you edit. Reset layout re-arranges automatically.'), 400); }
  markDirty(); relayout(); renderInsp();
}

/* ---------- structural operations ---------- */
function addNode(at, attrs, connectFrom) {
  attrs = attrs || { icon: 'box' }; const base = attrs._name || (attrs.shape === 'person' ? 'User' : 'New box'); const a = Object.assign({}, attrs); delete a._name;
  const name = uniqueName(base); let dsl = S.dsl.replace(/\s*$/, '') + '\n' + name + (fmtAttrs(a) ? ' [' + fmtAttrs(a) + ']' : '') + '\n';
  if (connectFrom) dsl += (ast.kind === 'sequence' ? `${connectFrom} > ${name}: message\n` : `${connectFrom} > ${name}\n`);
  if (!at) at = freeSpot();
  stableEdit(dsl, movable() || !L ? { [name]: at } : null); select({ nodes: [name] });
  setTimeout(() => startInline(name), 60); return name;
}
function freeSpot() { const r = cv.getBoundingClientRect(); let [x, y] = toScene(r.left + cv.clientWidth / 2, r.top + cv.clientHeight / 2 - 30); const ns = sceneNodes();
  if (ns.length) { const sx = Math.max(...ns.map(n => n.x + n.w)); const vis = x + 90 < (cv.clientWidth - panX) / zoom; if (!vis || ns.some(n => Math.abs(n.x + n.w / 2 - x) < n.w / 2 + 90 && Math.abs(n.y + n.h / 2 - y) < n.h / 2 + 50)) {
    for (let k = 0; k < 40; k++) { const cx = x + (k % 6) * 200 - 400, cy = y + Math.floor(k / 6) * 110 - 110; if (!ns.some(n => Math.abs(n.x + n.w / 2 - cx) < n.w / 2 + 90 && Math.abs(n.y + n.h / 2 - cy) < n.h / 2 + 45)) return [cx, cy]; } return [sx + 120, y]; } }
  return [x, y]; }
function connect(a, b) { if (!a || !b || a === b) return; const line = ast.kind === 'sequence' ? `${a} > ${b}: message` : `${a} > ${b}`;
  stableEdit(S.dsl.replace(/\s*$/, '') + '\n' + line + '\n'); const i = ast.edges.length - 1; if (ast.kind !== 'sequence' && i >= 0) { select({ edge: i }); openRight('rInsp', true); setTimeout(() => { const f = $('#rInsp input'); if (f && innerWidth > 1100) f.focus(); }, 50); } toast('Connected ' + a + ' → ' + b + ' — add a label to say what flows'); }
function deleteSel() {
  if (sel.edge != null) { const e = ast.edges[sel.edge]; if (!e) return; const ls = lines(); const same = ast.edges.filter(x => x.line === e.line);
    if (same.length === 1) ls.splice(e.line, 1); else { const ind = ls[e.line].match(/^\s*/)[0]; ls.splice(e.line, 1, ...same.filter(x => x !== e).map(x => ind + edgeLine(x, {}))); }
    select({}); stableEdit(ls.join('\n')); return; }
  if (sel.group) { return ungroup(sel.group); }
  if (!sel.nodes.length) return; const ids = new Set(sel.nodes); const ls = lines(); const kill = new Set();
  ids.forEach(id => { const n = findNode(id); if (n && n.line >= 0) { kill.add(n.line); if (/\{\s*$/.test(ls[n.line])) { let d = 0; for (let i = n.line; i < ls.length; i++) { if (/\{\s*$/.test(ls[i])) d++; if (ls[i].trim() === '}') { d--; if (d === 0) { kill.add(i); break; } } kill.add(i); } } } });
  const rewrite = {};
  (ast.edges || []).forEach(e => { if (ids.has(e.from) || ids.has(e.to)) { (rewrite[e.line] = rewrite[e.line] || []); } });
  Object.keys(rewrite).forEach(ln => { ln = +ln; const keep = ast.edges.filter(x => x.line === ln && !ids.has(x.from) && !ids.has(x.to)); const ind = ls[ln].match(/^\s*/)[0];
    if (keep.length) ls[ln] = keep.map(x => ind + edgeLine(x, {})).join('\n'); else kill.add(ln); });
  if (ast.kind === 'sequence') ls.forEach((l, i) => { const t = l.trim(); if (new RegExp('\\s(' + OPS_SRC + ')\\s').test(' ' + t.split(':')[0] + ' ')) { const parts = (' ' + t.split(':')[0] + ' ').split(new RegExp('\\s(?:' + OPS_SRC + ')\\s')).map(x => x.trim()); if (parts.some(p => ids.has(p))) kill.add(i); } });
  const n = sel.nodes.length; select({}); stableEdit(ls.filter((_, i) => !kill.has(i)).join('\n')); ids.forEach(id => delete S.ov[id]);
  toast(n === 1 ? 'Deleted' : n + ' items deleted', 'Undo', undo);
}
let clip = null;
function copySel(silent) { if (!sel.nodes.length) return false; const ids = new Set(sel.nodes); const r = curRects();
  clip = { nodes: sel.nodes.map(id => { const n = findNode(id); return { name: id, attrs: clone(n.attrs), line: n.line, c: r[id] ? [r[id].x + r[id].w / 2 + scene.shift[0], r[id].y + r[id].h / 2 + scene.shift[1]] : null }; }),
    edges: (ast.edges || []).filter(e => ids.has(e.from) && ids.has(e.to)).map(e => ({ from: e.from, to: e.to, op: e.op, label: e.label, attrs: clone(e.attrs), ff: e.ff, tf: e.tf })) };
  try { navigator.clipboard.writeText(clip.nodes.map(n => n.name + (fmtAttrs(n.attrs) ? ' [' + fmtAttrs(n.attrs) + ']' : '')).concat(clip.edges.map(e => edgeLine(e, {}))).join('\n')).catch(() => {}); } catch (e) {}
  if (!silent) toast('Copied ' + clip.nodes.length + (clip.nodes.length === 1 ? ' item' : ' items')); return true; }
function paste(at) { if (!clip || !clip.nodes.length) return toast('Nothing to paste — copy a box first'); const map = {}; const ls = lines(); const place = {};
  const cx = clip.nodes.filter(n => n.c).map(n => n.c); const mid = cx.length ? [cx.reduce((a, c) => a + c[0], 0) / cx.length, cx.reduce((a, c) => a + c[1], 0) / cx.length] : [0, 0];
  const off = at ? [at[0] - mid[0], at[1] - mid[1]] : [36, 36]; const inserts = [];
  clip.nodes.forEach(n => { const nm = uniqueName(n.name.replace(/ copy( \d+)?$/, '') + ' copy'); map[n.name] = nm; ast.nodes[nm] = { name: nm }; const a = fmtAttrs(n.attrs);
    const orig = findNode(n.name); const decl = nm + (a ? ' [' + a + ']' : ''); if (orig && orig.line >= 0 && orig.line < ls.length) inserts.push([orig.line, ls[orig.line].match(/^\s*/)[0] + decl]); else inserts.push([ls.length, decl]);
    if (n.c) place[nm] = [n.c[0] + off[0], n.c[1] + off[1]]; });
  inserts.sort((a, b) => b[0] - a[0]).forEach(([ln, txt]) => ls.splice(ln + 1, 0, txt));
  clip.edges.forEach(e => ls.push(edgeLine({ from: map[e.from], to: map[e.to], op: e.op, label: e.label, attrs: e.attrs, ff: e.ff, tf: e.tf }, {})));
  stableEdit(ls.join('\n').replace(/\n{3,}/g, '\n\n'), movable() ? place : null); select({ nodes: Object.values(map) }); }
function duplicateSel() { if (copySel(true)) paste(); }
function groupSel() { if (sel.nodes.length < 1 || ast.kind === 'sequence' || ast.kind === 'sipoc' || ast.kind === 'erd') return toast('Select boxes to group'); const ids = sel.nodes; const ls = lines(); const kill = new Set(); const body = [];
  ids.forEach(id => { const n = findNode(id); if (n.line >= 0) { kill.add(n.line); body.push('  ' + ls[n.line].trim()); } else body.push('  ' + id); });
  const name = uniqueName(ast.kind === 'lanes' ? 'New lane' : 'New boundary');
  const out = ls.filter((_, i) => !kill.has(i)); let at = out.length; for (let i = 0; i < out.length; i++) { if (new RegExp('\\s(' + OPS_SRC + ')\\s').test(' ' + out[i].trim().split(/:\s/)[0] + ' ')) { at = i; break; } }
  out.splice(at, 0, name + ' [color: gray] {', ...body, '}');
  stableEdit(out.join('\n')); select({ group: name }); toast('Grouped — double-click the title to rename it'); }
function ungroup(id) { const g = ast.groups[id]; if (!g || g.line == null) return; const ls = lines(); let d = 0, end = -1; for (let i = g.line; i < ls.length; i++) { if (/\{\s*$/.test(ls[i])) d++; if (ls[i].trim() === '}') { d--; if (d === 0) { end = i; break; } } }
  if (end < 0) return; for (let i = g.line + 1; i < end; i++) ls[i] = ls[i].replace(/^ {2}/, ''); ls.splice(end, 1); ls.splice(g.line, 1); select({}); stableEdit(ls.join('\n')); toast('Ungrouped', 'Undo', undo); }
function moveSel(dx, dy) { if (!movable() || !sel.nodes.length) return; pushHist(true); const r = curRects(); sel.nodes.forEach(id => { if (r[id]) S.ov[id] = { x: r[id].x + dx, y: r[id].y + dy }; }); markDirty(); paint(); }
function align(mode) { if (!movable() || sel.nodes.length < 2) return; pushHist(); const r = curRects(); const ids = sel.nodes.filter(id => r[id]); const R = ids.map(id => r[id]);
  const minX = Math.min(...R.map(a => a.x)), maxX = Math.max(...R.map(a => a.x + a.w)), minY = Math.min(...R.map(a => a.y)), maxY = Math.max(...R.map(a => a.y + a.h));
  ids.forEach(id => { const a = r[id]; let x = a.x, y = a.y;
    if (mode === 'left') x = minX; if (mode === 'right') x = maxX - a.w; if (mode === 'hcenter') x = (minX + maxX) / 2 - a.w / 2;
    if (mode === 'top') y = minY; if (mode === 'bottom') y = maxY - a.h; if (mode === 'vcenter') y = (minY + maxY) / 2 - a.h / 2; S.ov[id] = { x, y }; });
  if (mode === 'hdist' || mode === 'vdist') { const k = mode === 'hdist' ? 'x' : 'y', s = mode === 'hdist' ? 'w' : 'h'; const o = ids.slice().sort((p, q) => r[p][k] - r[q][k]); const tot = o.reduce((a, id) => a + r[id][s], 0);
    const span = (r[o[o.length - 1]][k] + r[o[o.length - 1]][s]) - r[o[0]][k]; const gap = (span - tot) / (o.length - 1); let c = r[o[0]][k]; o.forEach(id => { S.ov[id] = Object.assign({ x: r[id].x, y: r[id].y }, { [k]: c }); c += r[id][s] + gap; }); }
  markDirty(); paint(); }

/* ---------- selection ---------- */
function select(s) { sel = { nodes: s.nodes || [], edge: s.edge != null ? s.edge : null, group: s.group || null }; renderInsp(); renderCtxbar(); drawOverlay(); updateSelChip();
  setCtx(sel.nodes.length ? 'node' : sel.edge != null ? 'edge' : sel.group ? 'group' : 'canvas'); }
function clearSelMissing() { const a = E.parse(S.dsl); sel.nodes = sel.nodes.filter(id => a.nodes[id] || a.parts.some(p => p.id === id)); if (sel.edge != null && !a.edges[sel.edge]) sel.edge = null; if (sel.group && !a.groups[sel.group]) sel.group = null; }
const isSel = id => sel.nodes.includes(id);
function updateSelChip() { const c = $('#selChip'); const n = sel.nodes.length; c.textContent = n ? n + ' selected' : ''; c.classList.toggle('on', n > 0 && aiMode === 'modify'); }

/* ---------- hit testing ---------- */
const baseId = id => String(id).replace(/::foot$/, '');
const sceneNodes = () => scene ? scene.items.filter(i => i.k === 'node' && !i.foot) : [];
function nodeAt(x, y) { const ns = sceneNodes(); for (let i = ns.length - 1; i >= 0; i--) { const n = ns[i]; if (x >= n.x - 3 && x <= n.x + n.w + 3 && y >= n.y - 3 && y <= n.y + n.h + 3) return n; } return null; }
function groupHeaderAt(x, y) { const gs = scene ? scene.items.filter(i => i.k === 'group').sort((a, b) => b.depth - a.depth) : [];
  for (const g of gs) { if (g.lane ? (x >= g.x && x <= g.x + (g.head || 30) && y >= g.y && y <= g.y + g.h) : (x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + 28)) return g; } return null; }
function groupMembers(gid) { const out = []; const walk = g => g.items.forEach(it => it.t === 'n' ? out.push(it.id) : walk(ast.groups[it.id])); if (ast.groups[gid]) walk(ast.groups[gid]); return out; }
const SX = x => x * zoom + panX, SY = y => y * zoom + panY;

/* ---------- overlay: selection, ports, handles, guides, marquee ---------- */
function drawOverlay() {
  if (!scene) return; let s = ''; const A = '#00a862';
  const sn = sceneNodes(); const byId = {}; sn.forEach(n => byId[n.id] = n);
  sel.nodes.forEach(id => { const n = byId[id]; if (!n) return; s += `<rect x="${SX(n.x) - 4}" y="${SY(n.y) - 4}" width="${n.w * zoom + 8}" height="${n.h * zoom + 8}" rx="9" fill="none" stroke="${A}" stroke-width="1.6"/>`; });
  if (sel.nodes.length > 1) { const R = sel.nodes.map(id => byId[id]).filter(Boolean); if (R.length) { const x0 = Math.min(...R.map(n => n.x)), y0 = Math.min(...R.map(n => n.y)), x1 = Math.max(...R.map(n => n.x + n.w)), y1 = Math.max(...R.map(n => n.y + n.h));
    s += `<rect x="${SX(x0) - 10}" y="${SY(y0) - 10}" width="${(x1 - x0) * zoom + 20}" height="${(y1 - y0) * zoom + 20}" rx="11" fill="none" stroke="${A}" stroke-dasharray="4 4" stroke-width="1"/>`; } }
  if (sel.nodes.length === 1 && movable() && !drag) { const n = byId[sel.nodes[0]]; if (n && !/person|start|end|timer|message|diamond|gateway|inventory/.test(n.shape)) s += `<rect class="hdl" data-node="${esc(n.id)}" x="${SX(n.x + n.w) - 1}" y="${SY(n.y + n.h) - 1}" width="10" height="10" rx="2" fill="#fff" stroke="${A}" stroke-width="1.6"/>`; }
  if (sel.edge != null) { const e = scene.items.find(i => i.k === 'edge' && i.i === sel.edge); if (e) s += `<polyline points="${e.pts.map(p => SX(p[0]) + ',' + SY(p[1])).join(' ')}" fill="none" stroke="${A}" stroke-width="6" opacity=".28" stroke-linejoin="round" stroke-linecap="round"/>`; }
  if (sel.group) { const g = scene.items.find(i => i.k === 'group' && i.id === sel.group); if (g) s += `<rect x="${SX(g.x) - 3}" y="${SY(g.y) - 3}" width="${g.w * zoom + 6}" height="${g.h * zoom + 6}" rx="14" fill="none" stroke="${A}" stroke-width="1.8"/>`; }
  const pid = (drag && drag.kind === 'connect') ? null : (hoverId || (sel.nodes.length === 1 ? sel.nodes[0] : null));
  if (pid && byId[pid] && ast.kind !== 'sipoc' && tool !== 'hand') { const n = byId[pid]; const cx = SX(n.x + n.w / 2), cy = SY(n.y + n.h / 2), l = SX(n.x), r = SX(n.x + n.w), t = SY(n.y), b = SY(n.y + n.h);
    [[cx, t - 9], [r + 9, cy], [cx, b + 9], [l - 9, cy]].forEach(([x, y]) => { s += `<circle class="port" data-node="${esc(pid)}" cx="${x}" cy="${y}" r="6" fill="#fff" stroke="${A}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2" fill="${A}" pointer-events="none"/>`; }); }
  guides.forEach(g => { s += g.v ? `<line x1="${SX(g.p)}" x2="${SX(g.p)}" y1="${SY(g.a) - 12}" y2="${SY(g.b) + 12}" stroke="#ec4899" stroke-width="1" stroke-dasharray="3 3"/>` : `<line y1="${SY(g.p)}" y2="${SY(g.p)}" x1="${SX(g.a) - 12}" x2="${SX(g.b) + 12}" stroke="#ec4899" stroke-width="1" stroke-dasharray="3 3"/>`; });
  if (marquee) { const x = Math.min(marquee[0], marquee[2]), y = Math.min(marquee[1], marquee[3]); s += `<rect x="${SX(x)}" y="${SY(y)}" width="${Math.abs(marquee[2] - marquee[0]) * zoom}" height="${Math.abs(marquee[3] - marquee[1]) * zoom}" fill="rgba(0,168,98,.08)" stroke="${A}" stroke-width="1"/>`; }
  if (ghostLine) { const [x1, y1, x2, y2, tid] = ghostLine; s += `<line x1="${SX(x1)}" y1="${SY(y1)}" x2="${SX(x2)}" y2="${SY(y2)}" stroke="${A}" stroke-width="2" stroke-dasharray="6 4"/><circle cx="${SX(x2)}" cy="${SY(y2)}" r="4" fill="${A}"/>`;
    if (tid && byId[tid]) { const n = byId[tid]; s += `<rect x="${SX(n.x) - 4}" y="${SY(n.y) - 4}" width="${n.w * zoom + 8}" height="${n.h * zoom + 8}" rx="9" fill="rgba(0,168,98,.08)" stroke="${A}" stroke-width="2"/>`; } }
  if (ghostRect) s += `<rect x="${SX(ghostRect.x)}" y="${SY(ghostRect.y)}" width="${ghostRect.w * zoom}" height="${ghostRect.h * zoom}" rx="8" fill="rgba(0,168,98,.06)" stroke="${A}" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${SX(ghostRect.x + ghostRect.w) + 6}" y="${SY(ghostRect.y + ghostRect.h) + 14}" font-size="11" fill="${A}" font-family="Inter">${Math.round(ghostRect.w)} × ${Math.round(ghostRect.h)}</text>`;
  ghost.innerHTML = s; placeCtxbar();
}

/* ---------- canvas pointer interaction ---------- */
const pts = new Map(); let drag = null, pinch = null, raf = 0;
const sched = fn => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fn); };
cv.addEventListener('pointerdown', e => {
  if (e.target.closest('.tools,.ctxbar,.mini,.banner,.cvempty .card,.inl')) return;
  closeMenus(); if (document.activeElement !== cv && !e.target.closest('input')) cv.focus({ preventScroll: true });
  if (e.button === 2) return;
  cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom }; drag = null; marquee = null; return; }
  const [x, y] = toScene(e.clientX, e.clientY); const base = { sx: e.clientX, sy: e.clientY, x, y, moved: false };
  const port = e.target.closest('.port'), hdl = e.target.closest('.hdl');
  if (e.button === 1 || tool === 'hand' || spaceDown) { drag = Object.assign(base, { kind: 'pan', px: panX, py: panY }); cv.classList.add('dragging'); return; }
  if (port) { const id = port.getAttribute('data-node'); drag = Object.assign(base, { kind: 'connect', from: id }); return; }
  if (hdl) { const n = sceneNodes().find(i => i.id === hdl.getAttribute('data-node')); drag = Object.assign(base, { kind: 'resize', id: n.id, n }); return; }
  const n = nodeAt(x, y);
  if (n) { const id = baseId(n.id);
    if (tool === 'connect' || e.altKey) { drag = Object.assign(base, { kind: 'connect', from: id }); return; }
    if (e.shiftKey || e.metaKey || e.ctrlKey) { const ns = isSel(id) ? sel.nodes.filter(z => z !== id) : sel.nodes.concat(id); select({ nodes: ns }); drag = null; return; }
    if (!isSel(id)) select({ nodes: [id] });
    drag = Object.assign(base, { kind: 'move', ids: sel.nodes.slice(), r0: curRects(), shift: scene.shift.slice() }); return; }
  const eg = e.target.closest('[data-edge]'); if (eg && eg.getAttribute('data-edge') !== '') { drag = Object.assign(base, { kind: 'edgeclick', i: +eg.getAttribute('data-edge'), px: panX, py: panY }); return; }
  const g = groupHeaderAt(x, y); if (g && movable()) { if (sel.group !== g.id) select({ group: g.id }); drag = Object.assign(base, { kind: 'move', ids: groupMembers(g.id), r0: curRects(), grp: g.id }); return; }
  if (e.pointerType === 'touch') drag = Object.assign(base, { kind: 'pan', px: panX, py: panY }); else drag = Object.assign(base, { kind: 'marquee', add: e.shiftKey ? sel.nodes.slice() : [] });
});
cv.addEventListener('pointermove', e => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const r = cv.getBoundingClientRect(); zoomAt(pinch.z * d / pinch.d / zoom, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); return; }
  const [x, y] = toScene(e.clientX, e.clientY);
  if (!drag) { if (e.target.closest('.tools,.ctxbar,.mini,.cvempty .card')) return; const n = nodeAt(x, y); const id = n ? baseId(n.id) : null; if (e.target.closest('.port')) return; if (id !== hoverId) { hoverId = id; sched(drawOverlay); } return; }
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; if (drag.kind === 'move') { pushHist(); hideCtxbar(); } }
  if (!drag.moved) return;
  if (drag.kind === 'pan' || drag.kind === 'edgeclick') { cv.classList.add('dragging'); panX = drag.px + dx; panY = drag.py + dy; applyXf(); return; }
  if (drag.kind === 'marquee') { marquee = [drag.x, drag.y, x, y]; sched(drawOverlay); return; }
  if (drag.kind === 'connect') { const n = nodeAt(x, y); const src = sceneNodes().find(i => i.id === drag.from); if (!src) return; ghostLine = [src.x + src.w / 2, src.y + src.h / 2, x, y, n && n.id !== drag.from ? n.id : null]; sched(drawOverlay); return; }
  if (drag.kind === 'resize') { const n = drag.n; ghostRect = { x: n.x, y: n.y, w: Math.max(60, n.w + dx / zoom), h: Math.max(36, n.h + dy / zoom) }; sched(drawOverlay); return; }
  if (drag.kind === 'move' && movable()) { let ddx = dx / zoom, ddy = dy / zoom; const ids = new Set(drag.ids); guides = [];
    const mv = drag.ids.map(id => drag.r0[id]).filter(Boolean); if (!mv.length) return;
    const bx0 = Math.min(...mv.map(r => r.x)) + ddx, by0 = Math.min(...mv.map(r => r.y)) + ddy, bx1 = Math.max(...mv.map(r => r.x + r.w)) + ddx, by1 = Math.max(...mv.map(r => r.y + r.h)) + ddy;
    const others = Object.entries(drag.r0).filter(([id]) => !ids.has(id)).map(([, r]) => r); const th = 6 / zoom; let bestX = null, bestY = null;
    const xs = [bx0, (bx0 + bx1) / 2, bx1], ys = [by0, (by0 + by1) / 2, by1];
    others.forEach(o => { [o.x, o.x + o.w / 2, o.x + o.w].forEach(ox => xs.forEach(px => { const d = ox - px; if (Math.abs(d) < th && (!bestX || Math.abs(d) < Math.abs(bestX.d))) bestX = { d, p: ox, o }; }));
      [o.y, o.y + o.h / 2, o.y + o.h].forEach(oy => ys.forEach(py => { const d = oy - py; if (Math.abs(d) < th && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, p: oy, o }; })); });
    if (bestX) { ddx += bestX.d; guides.push({ v: 1, p: bestX.p + drag.shift[0], a: Math.min(by0 + bestX.d * 0, bestX.o.y) + drag.shift[1], b: Math.max(by1, bestX.o.y + bestX.o.h) + drag.shift[1] }); }
    if (bestY) { ddy += bestY.d; guides.push({ v: 0, p: bestY.p + drag.shift[1], a: Math.min(bx0, bestY.o.x) + drag.shift[0], b: Math.max(bx1, bestY.o.x + bestY.o.w) + drag.shift[0] }); }
    if (grid && !bestX && !bestY) { const r = drag.r0[drag.ids[0]]; ddx = Math.round((r.x + ddx) / 10) * 10 - r.x; ddy = Math.round((r.y + ddy) / 10) * 10 - r.y; }
    const ov = Object.assign({}, S.ov); drag.ids.forEach(id => { const r = drag.r0[id]; if (r) ov[id] = { x: r.x + ddx, y: r.y + ddy }; }); S.ov = ov; sched(paint); }
});
function endPointer(e) {
  pts.delete(e.pointerId); if (pts.size < 2) pinch = null; cv.classList.remove('dragging'); if (!drag) return; const d = drag; drag = null; const [x, y] = toScene(e.clientX, e.clientY);
  if (d.kind === 'connect') { ghostLine = null; const n = nodeAt(x, y); const t = n ? baseId(n.id) : null;
    if (t && t !== d.from) connect(d.from, t); else if (d.moved && !t && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 40) addNode([x, y], { icon: 'box' }, d.from); else drawOverlay(); return; }
  if (d.kind === 'resize') { const g = ghostRect; ghostRect = null; if (d.moved && g) { const n = findNode(d.id); pushHist(); S = { dsl: patchNodes([d.id], { w: Math.round(g.w), h: Math.round(g.h) }), ov: movable() ? pinAll() : S.ov }; code.value = S.dsl; markDirty(); relayout(); renderInsp(); } else drawOverlay(); return; }
  if (d.kind === 'move') { guides = []; if (d.moved) { markDirty(); renderInsp(); } paint(); renderCtxbar(); return; }
  if (d.kind === 'edgeclick' && !d.moved) { select({ edge: d.i }); return; }
  if (d.kind === 'marquee') { const m = marquee; marquee = null; if (!d.moved) { if (sel.nodes.length || sel.edge != null || sel.group) select({}); else drawOverlay(); return; }
    const x0 = Math.min(m[0], m[2]), x1 = Math.max(m[0], m[2]), y0 = Math.min(m[1], m[3]), y1 = Math.max(m[1], m[3]);
    const ids = sceneNodes().filter(n => n.x < x1 && n.x + n.w > x0 && n.y < y1 && n.y + n.h > y0).map(n => baseId(n.id)); select({ nodes: [...new Set(d.add.concat(ids))] }); return; }
  if (d.kind === 'pan' && !d.moved && (sel.nodes.length || sel.edge != null || sel.group)) select({});
}
cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('pointerleave', () => { if (!drag && hoverId) { hoverId = null; drawOverlay(); } });
cv.addEventListener('wheel', e => { if (e.target.closest('.mini')) return; e.preventDefault(); const r = cv.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * .01), e.clientX - r.left, e.clientY - r.top); else { panX -= e.deltaX; panY -= e.deltaY; applyXf(); } }, { passive: false });
cv.addEventListener('dblclick', e => { if (e.target.closest('.tools,.ctxbar,.mini,.cvempty .card,.inl')) return; const [x, y] = toScene(e.clientX, e.clientY); const n = nodeAt(x, y);
  if (n) return startInline(baseId(n.id)); const eg = e.target.closest('[data-edge]'); if (eg && eg.getAttribute('data-edge') !== '') return startEdgeInline(+eg.getAttribute('data-edge'), x, y);
  const g = groupHeaderAt(x, y); if (g) return startGroupInline(g); if (movable() || (ast && !ast.order.length && ast.kind !== 'sequence')) addNode([x, y]); });
cv.addEventListener('contextmenu', e => { e.preventDefault(); const [x, y] = toScene(e.clientX, e.clientY); const n = nodeAt(x, y);
  if (n) { const id = baseId(n.id); if (!isSel(id)) select({ nodes: [id] }); return showMenu(e.clientX, e.clientY, nodeMenu()); }
  const eg = e.target.closest('[data-edge]'); if (eg && eg.getAttribute('data-edge') !== '') { select({ edge: +eg.getAttribute('data-edge') }); return showMenu(e.clientX, e.clientY, edgeMenu()); }
  const g = groupHeaderAt(x, y); if (g) { select({ group: g.id }); return showMenu(e.clientX, e.clientY, groupMenu()); }
  showMenu(e.clientX, e.clientY, canvasMenu([x, y])); });

/* ---------- inline editing ---------- */
function inlineInput(x, y, w, val, onDone) { $$('.inl').forEach(i => i.remove()); const inp = el('input', { className: 'inl', value: val }); inp.style.left = Math.max(4, x - w / 2) + 'px'; inp.style.top = (y - 17) + 'px'; inp.style.width = Math.max(140, w) + 'px';
  cv.append(inp); inp.focus(); inp.select(); let done = false; const fin = ok => { if (done) return; done = true; const v = inp.value; inp.remove(); if (ok) onDone(v); cv.focus({ preventScroll: true }); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); }; inp.onblur = () => fin(true); inp.onpointerdown = e => e.stopPropagation(); }
function startInline(id) { const n = sceneNodes().find(i => i.id === id); const N = findNode(id); if (!n || !N) return; inlineInput(SX(n.x + n.w / 2), SY(n.y + n.h / 2), n.w * zoom, N.attrs.label || N.name, v => renameNode(id, v)); }
function startEdgeInline(i, x, y) { const e = ast.edges[i]; if (!e) return; select({ edge: i }); inlineInput(SX(x), SY(y), 180, e.label || '', v => { if (v !== (e.label || '')) updateEdge(i, { label: v.trim() }); }); }
function startGroupInline(g) { select({ group: g.id }); inlineInput(SX(g.x) + 110, SY(g.y) + 16, 200, g.label, v => renameGroup(g.id, v)); }

/* ---------- floating contextual toolbar ---------- */
const ctxbar = $('#ctxbar');
const SWATCH = ['blue', 'indigo', 'purple', 'pink', 'red', 'orange', 'amber', 'green', 'teal', 'cyan', 'gray', 'black', 'salesforce', 'aws', 'azure', 'gcp', 'mulesoft', 'sap'];
const SHAPES = ['card', 'rect', 'rounded', 'cylinder', 'queue', 'person', 'cloud', 'hexagon', 'parallelogram', 'document', 'folder', 'note', 'stadium', 'component', 'browser', 'subprocess', 'diamond', 'start', 'end', 'timer', 'message', 'gateway-x', 'gateway-plus', 'gateway-o', 'process', 'inventory', 'factory', 'text'];
const EDGE_STYLES = [['>', 'Solid — sync call'], ['-->', 'Dashed — async / event'], ['..>', 'Dotted — batch / message'], ['==>', 'Thick — critical path'], ['<>', 'Two-way'], ['<', 'Reverse'], ['-', 'Plain line'], ['--', 'Dashed line']];
function tb(icon, title, fn, label) { const b = el('button', { className: 'btn' + (label ? '' : ' ib'), title, type: 'button' }); b.append(icoEl(icon)); if (label) b.append(document.createTextNode(label)); b.onclick = e => { e.stopPropagation(); fn(b); }; return b; }
function renderCtxbar() { ctxbar.textContent = ''; const any = sel.nodes.length || sel.edge != null || sel.group; if (!any) { ctxbar.classList.remove('on'); return; }
  const sep = () => el('span', { className: 'sep' });
  if (sel.nodes.length) { const n = findNode(sel.nodes[0]); const c = el('span', { className: 'dot' }); c.style.background = E.col(n && n.attrs.color) || '#3b5bdb';
    const cb = el('button', { className: 'btn ib', title: 'Colour', type: 'button' }, [c]); cb.onclick = e => { e.stopPropagation(); openPop(cb, swatchPop(n && n.attrs.color, v => setNodeAttrs(sel.nodes, { color: v }))); };
    ctxbar.append(cb, tb('shapes', 'Shape', b => openPop(b, shapePop(n && (n.attrs.shape || n.shape), v => setNodeAttrs(sel.nodes, { shape: v === 'card' ? '' : v })))), tb('image', 'Icon', b => openPop(b, iconPicker(n && n.attrs.icon, v => setNodeAttrs(sel.nodes, { icon: v }), true))));
    if (sel.nodes.length === 1) ctxbar.append(tb('text-cursor-input', 'Rename (Enter)', () => startInline(sel.nodes[0])), tb('spline', 'Connect — then click or drag to another box', () => { tool = 'connect'; syncTools(); toast('Drag from ' + sel.nodes[0] + ' to the box to connect'); }));
    if (sel.nodes.length > 1 && movable()) ctxbar.append(sep(), tb('align-start-vertical', 'Align left', () => align('left')), tb('align-center-horizontal', 'Align middle', () => align('vcenter')), tb('align-horizontal-distribute-center', 'Distribute horizontally', () => align('hdist')));
    ctxbar.append(sep(), tb('copy', 'Duplicate (Ctrl/⌘ D)', duplicateSel)); if (ast.kind !== 'sequence' && ast.kind !== 'erd' && ast.kind !== 'sipoc') ctxbar.append(tb('group', 'Group into boundary (Ctrl/⌘ G)', groupSel));
    ctxbar.append(tb('sparkles', 'Ask AI about the selection', () => { setAiMode('modify'); $('#prompt').focus(); }), tb('sliders-horizontal', 'Properties', () => openRight('rInsp', true)), tb('trash-2', 'Delete', deleteSel), tb('ellipsis', 'More', b => { const r = b.getBoundingClientRect(); showMenu(r.left, r.bottom + 6, nodeMenu()); })); }
  else if (sel.edge != null) { const e = ast.edges[sel.edge]; if (!e) return;
    ctxbar.append(tb('text-cursor-input', 'Edit label', () => { const it = scene.items.find(i => i.k === 'edge' && i.i === sel.edge); const p = it.pts[Math.floor(it.pts.length / 2)]; startEdgeInline(sel.edge, p[0], p[1]); }, 'Label'),
      tb('route', 'Line style', b => openPop(b, listPop(EDGE_STYLES, e.op, v => updateEdge(sel.edge, { op: v })))),
      tb('palette', 'Colour', b => openPop(b, swatchPop(e.attrs.color, v => updateEdge(sel.edge, { attrs: Object.assign({}, e.attrs, { color: v }) })))),
      tb('arrow-left-right', 'Reverse direction', () => updateEdge(sel.edge, { from: e.tf ? e.to + '.' + e.tf : e.to, to: e.ff ? e.from + '.' + e.ff : e.from })), sep(), tb('trash-2', 'Delete connector', deleteSel)); }
  else if (sel.group) { const g = ast.groups[sel.group]; if (!g) return;
    ctxbar.append(tb('text-cursor-input', 'Rename', () => { const it = scene.items.find(i => i.k === 'group' && i.id === sel.group); startGroupInline(it); }, 'Rename'),
      tb('palette', 'Colour', b => openPop(b, swatchPop(g.attrs.color, v => setGroupAttrs(sel.group, { color: v })))),
      tb('square-dashed', 'Border', b => openPop(b, listPop([['dashed', 'Dashed — boundary'], ['solid', 'Solid — container'], ['dotted', 'Dotted — logical']], g.attrs.style || 'dashed', v => setGroupAttrs(sel.group, { style: v === 'dashed' ? '' : v })))),
      tb('ungroup', 'Ungroup (Ctrl/⌘ Shift G)', () => ungroup(sel.group)), tb('sparkles', 'Ask AI', () => { setAiMode('explain'); $('#prompt').value = 'What does the ' + sel.group + ' boundary contain and which flows cross it?'; $('#prompt').focus(); })); }
  ctxbar.classList.add('on'); placeCtxbar(); }
function hideCtxbar() { ctxbar.classList.remove('on'); }
function placeCtxbar() { if (!ctxbar.classList.contains('on') || drag) return; let bb = null;
  const sn = sceneNodes(); const add = (x0, y0, x1, y1) => { bb = bb ? [Math.min(bb[0], x0), Math.min(bb[1], y0), Math.max(bb[2], x1), Math.max(bb[3], y1)] : [x0, y0, x1, y1]; };
  sel.nodes.forEach(id => { const n = sn.find(i => i.id === id); if (n) add(n.x, n.y, n.x + n.w, n.y + n.h); });
  if (sel.edge != null) { const e = scene.items.find(i => i.k === 'edge' && i.i === sel.edge); if (e) e.pts.forEach(p => add(p[0], p[1], p[0], p[1])); }
  if (sel.group) { const g = scene.items.find(i => i.k === 'group' && i.id === sel.group); if (g) add(g.x, g.y, g.x + g.w, g.y + 30); }
  if (!bb) { hideCtxbar(); return; } const w = ctxbar.offsetWidth, h = ctxbar.offsetHeight; let left = (SX(bb[0]) + SX(bb[2])) / 2 - w / 2, top = SY(bb[1]) - h - 14;
  if (top < 8) top = SY(bb[3]) + 14; left = Math.max(8, Math.min(cv.clientWidth - w - 8, left)); top = Math.max(8, Math.min(cv.clientHeight - h - 70, top)); ctxbar.style.left = left + 'px'; ctxbar.style.top = top + 'px'; }

/* ---------- popovers & menus ---------- */
const pop = $('#pop'), menu = $('#menu');
function openPop(anchor, content) { pop.textContent = ''; pop.append(content); pop.classList.add('on'); const r = anchor.getBoundingClientRect(); const w = pop.offsetWidth;
  pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; pop.style.top = Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 6) + 'px'; }
function closeMenus() { pop.classList.remove('on'); menu.classList.remove('on'); $('#sugg').classList.remove('on'); }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#pop,#menu,.ctxbar,#sugg,.ai .in,#bAiOpt')) { pop.classList.remove('on'); menu.classList.remove('on'); } if (!e.target.closest('.ai .in')) $('#sugg').classList.remove('on'); });
function swatchPop(cur, on) { const w = el('div', { className: 'sw' }); SWATCH.concat(['']).forEach(c => { const b = el('button', { title: c || 'Default', type: 'button' }); b.style.background = c ? E.col(c) : 'linear-gradient(135deg,#fff 45%,#d92d20 48%,#d92d20 52%,#fff 55%)'; b.setAttribute('aria-pressed', String((cur || '') === c)); b.onclick = () => { closeMenus(); on(c); }; w.append(b); });
  return el('div', {}, [el('div', { className: 'fld' }, [el('span', { textContent: 'Colour' }), w])]); }
function listPop(items, cur, on) { const d = el('div', { className: 'hl2', style: 'padding:0' }); items.forEach(([v, t]) => { const b = el('button', { type: 'button' }); b.append(icoEl(v === cur ? 'check' : 'dot'), document.createTextNode(t)); b.onclick = () => { closeMenus(); on(v); }; d.append(b); }); return d; }
function shapePop(cur, on) { const s = el('select', { style: 'width:100%' }); SHAPES.forEach(v => s.append(el('option', { value: v, textContent: v, selected: v === (cur || 'card') }))); s.onchange = () => { closeMenus(); on(s.value); }; setTimeout(() => s.focus(), 20); return el('label', { className: 'fld' }, [el('span', { textContent: 'Shape / notation' }), s]); }
const ICON_NAMES = Object.keys(IC).map(k => k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase());
const COMMON_ICONS = ['server', 'database', 'cloud', 'user', 'users', 'shield-check', 'lock', 'key', 'webhook', 'door-open', 'zap', 'waypoints', 'inbox', 'container', 'box', 'globe', 'app-window', 'smartphone', 'monitor', 'cable', 'bot', 'sparkles', 'brain', 'chart-line', 'file-text', 'mail', 'bell', 'credit-card', 'building-2', 'landmark', 'handshake', 'life-buoy', 'workflow', 'git-branch', 'activity', 'search', 'archive', 'warehouse', 'network', 'router', 'wifi', 'factory', 'truck', 'package', 'ticket', 'siren', 'calendar', 'clock'];
function iconPicker(cur, on, focus) { const wrap = el('div', { className: 'fld' }); const q = el('input', { placeholder: 'Search ' + Object.keys(IC).length.toLocaleString() + ' icons', value: '' }); const g = el('div', { className: 'ico' });
  const draw = () => { const s = q.value.trim().toLowerCase(); const list = (s ? ICON_NAMES.filter(n => n.includes(s)).concat(Object.keys(E.ICON_ALIAS).filter(a => a.includes(s))) : COMMON_ICONS).slice(0, 150);
    g.textContent = ''; const nb = el('button', { type: 'button', title: 'No icon', textContent: '∅' }); nb.onclick = () => { closeMenus(); on(''); }; g.append(nb);
    list.forEach(n => { const b = el('button', { type: 'button', title: n }); b.innerHTML = ico(n, 17); b.setAttribute('aria-pressed', String(cur === n)); b.onclick = () => { closeMenus(); on(n); }; g.append(b); }); };
  q.oninput = draw; draw(); wrap.append(el('span', { textContent: 'Icon' + (cur ? ' — ' + cur : '') }), q, g); if (focus) setTimeout(() => q.focus(), 20); return wrap; }
function showMenu(x, y, items) { menu.textContent = ''; items.forEach(it => { if (it === '-') return menu.append(el('hr'));
    if (it.hd) return menu.append(el('div', { className: 'hd', textContent: it.hd }));
    const b = el('button', { type: 'button', disabled: !!it.disabled, className: it.danger ? 'd' : '' }); b.append(icoEl(it.icon || 'dot'), el('span', { textContent: it.label })); if (it.sc) b.append(el('span', { className: 'sc', textContent: it.sc }));
    b.onclick = () => { menu.classList.remove('on'); it.run(); }; menu.append(b); });
  menu.classList.add('on'); const w = menu.offsetWidth, h = menu.offsetHeight; menu.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px'; menu.style.top = Math.max(6, Math.min(innerHeight - h - 6, y)) + 'px'; }
const K = k => (isMac ? '⌘' : 'Ctrl+') + k;
function nodeMenu() { const one = sel.nodes.length === 1, id = sel.nodes[0], n = findNode(id); return [
  { icon: 'text-cursor-input', label: 'Rename', sc: 'Enter', run: () => startInline(id), disabled: !one },
  { icon: 'sliders-horizontal', label: 'Properties', run: () => openRight('rInsp', true) },
  { icon: 'spline', label: 'Connect to…', run: () => { tool = 'connect'; syncTools(); }, disabled: !one }, '-',
  { icon: 'copy', label: 'Duplicate', sc: K('D'), run: duplicateSel }, { icon: 'clipboard-copy', label: 'Copy', sc: K('C'), run: () => copySel() }, { icon: 'clipboard-paste', label: 'Paste', sc: K('V'), run: () => paste(), disabled: !clip },
  { icon: 'group', label: 'Group into boundary', sc: K('G'), run: groupSel, disabled: ast.kind === 'sequence' || ast.kind === 'erd' },
  { icon: 'waypoints', label: 'Select connected', run: () => { const s = new Set(sel.nodes); ast.edges.forEach(e => { if (s.has(e.from)) s.add(e.to); if (s.has(e.to)) s.add(e.from); }); select({ nodes: [...s] }); } }, '-',
  { icon: 'sparkles', label: 'Ask AI to change this', run: () => { setAiMode('modify'); $('#prompt').focus(); } },
  { icon: 'message-circle-question', label: 'Explain this', run: () => runExplain('Explain the role of ' + sel.nodes.join(', ') + ' in this diagram and every flow in and out of it.') },
  { icon: 'code-xml', label: 'Show in code', run: () => gotoLine(n && (n.line >= 0 ? n.line : n.first)), disabled: !one }, '-',
  { icon: 'trash-2', label: 'Delete', sc: 'Del', danger: 1, run: deleteSel }]; }
function edgeMenu() { const e = ast.edges[sel.edge]; return [{ hd: 'Connector' }, { icon: 'text-cursor-input', label: 'Edit label', run: () => { const it = scene.items.find(i => i.k === 'edge' && i.i === sel.edge); const p = it.pts[Math.floor(it.pts.length / 2)]; startEdgeInline(sel.edge, p[0], p[1]); } },
  ...EDGE_STYLES.slice(0, 4).map(([v, t]) => ({ icon: e && e.op === v ? 'check' : 'dot', label: t, run: () => updateEdge(sel.edge, { op: v }) })),
  { icon: 'arrow-left-right', label: 'Reverse direction', run: () => updateEdge(sel.edge, { from: e.tf ? e.to + '.' + e.tf : e.to, to: e.ff ? e.from + '.' + e.ff : e.from }) },
  { icon: 'code-xml', label: 'Show in code', run: () => gotoLine(e.line) }, '-', { icon: 'trash-2', label: 'Delete connector', sc: 'Del', danger: 1, run: deleteSel }]; }
function groupMenu() { const g = ast.groups[sel.group]; return [{ hd: ast.kind === 'lanes' ? 'Lane' : 'Boundary' }, { icon: 'text-cursor-input', label: 'Rename', run: () => startGroupInline(scene.items.find(i => i.k === 'group' && i.id === sel.group)) },
  { icon: 'square-dashed-mouse-pointer', label: 'Select contents', run: () => select({ nodes: groupMembers(sel.group) }) }, { icon: 'ungroup', label: 'Ungroup (keep contents)', sc: K('⇧G'), run: () => ungroup(sel.group) },
  { icon: 'code-xml', label: 'Show in code', run: () => gotoLine(g.line) }]; }
function canvasMenu(at) { return [{ icon: 'square-plus', label: 'Add a box here', sc: 'B', run: () => addNode(at), disabled: !(movable() || !ast.order.length) }, { icon: 'clipboard-paste', label: 'Paste here', sc: K('V'), run: () => paste(at), disabled: !clip },
  { icon: 'square-dashed-mouse-pointer', label: 'Select all', sc: K('A'), run: selectAll }, '-', { icon: 'maximize', label: 'Zoom to fit', sc: 'F', run: fit },
  { icon: 'layout-template', label: 'Reset layout (auto-arrange)', run: resetLayout }, { icon: 'grid-3x3', label: grid ? 'Hide grid' : 'Show grid and snap', run: () => $('#bGrid').click() }, '-',
  { icon: 'sparkles', label: 'Review this diagram with AI', run: runReview }, { icon: 'circle-help', label: 'How do I…?', run: () => openHelp() }]; }
function selectAll() { if (ast.kind === 'sequence') select({ nodes: ast.parts.map(p => p.id) }); else select({ nodes: ast.order.slice() }); }
function resetLayout() { pushHist(); S.ov = {}; markDirty(); relayout(); fit(); toast('Auto-layout applied', 'Undo', undo); }

/* ---------- inspector ---------- */
const insp = $('#rInsp');
function field(label, input, hint) { return el('label', { className: 'fld' }, [el('span', { textContent: label }), input, hint ? el('small', { className: 'muted', textContent: hint, style: 'font-size:11.5px' }) : null]); }
function renderInsp() {
  insp.textContent = ''; if (!ast) return;
  const box = el('div', { className: 'insp' }); insp.append(box);
  if (sel.nodes.length > 1) {
    box.append(el('div', { className: 'kind', textContent: 'MULTIPLE SELECTION' }), el('h3', {}, [el('span', { textContent: sel.nodes.length + ' boxes selected' })]));
    box.append(field('Colour (all)', swatchPop(null, v => setNodeAttrs(sel.nodes, { color: v })).firstChild.lastChild));
    const sh = el('select'); sh.append(el('option', { value: '', textContent: 'Mixed — choose to apply' })); SHAPES.forEach(v => sh.append(el('option', { value: v, textContent: v }))); sh.onchange = () => sh.value && setNodeAttrs(sel.nodes, { shape: sh.value === 'card' ? '' : sh.value }); box.append(field('Shape (all)', sh));
    if (movable()) { const al = el('div', { className: 'aligns' }); [['align-start-vertical', 'left', 'Align left'], ['align-center-vertical', 'hcenter', 'Align centre'], ['align-end-vertical', 'right', 'Align right'], ['align-horizontal-distribute-center', 'hdist', 'Distribute horizontally'],
      ['align-start-horizontal', 'top', 'Align top'], ['align-center-horizontal', 'vcenter', 'Align middle'], ['align-end-horizontal', 'bottom', 'Align bottom'], ['align-vertical-distribute-center', 'vdist', 'Distribute vertically']].forEach(([i, m, t]) => al.append(tb(i, t, () => align(m)))); box.append(field('Align and distribute', al)); }
    const row = el('div', { className: 'row' }); row.append(tb('group', 'Group', groupSel, 'Group'), tb('copy', 'Duplicate', duplicateSel, 'Duplicate'), tb('trash-2', 'Delete', deleteSel, 'Delete')); box.append(row); return; }
  if (sel.nodes.length === 1) {
    const id = sel.nodes[0], n = findNode(id); if (!n) { sel.nodes = []; return renderInsp(); }
    const sh0 = n.attrs.shape || (ast.kind === 'erd' ? 'table' : E.shapeOf(n, ast.kind));
    box.append(el('div', { className: 'kind', textContent: (ast.kind === 'erd' ? 'TABLE' : ast.kind === 'sequence' ? 'PARTICIPANT' : 'BOX') + ' · ' + sh0.toUpperCase() }), el('h3', {}, [el('span', { textContent: n.attrs.label || n.name })]));
    const nm = el('input', { value: n.name }); nm.onchange = () => renameNode(id, nm.value); box.append(field('Name', nm, 'Renaming updates every connector that uses it.'));
    const dk = n.attrs.tech != null ? 'tech' : 'desc'; const desc = el('input', { value: n.attrs[dk] || '', placeholder: 'e.g. PostgreSQL 15, or a one-line purpose' }); desc.onchange = () => setNodeAttrs([id], { [dk]: desc.value }); box.append(field('Technology / description', desc));
    if (ast.kind !== 'erd') { const sh = el('select'); SHAPES.forEach(s => sh.append(el('option', { value: s, textContent: s, selected: (n.attrs.shape || 'card') === s }))); sh.onchange = () => setNodeAttrs([id], { shape: sh.value === 'card' ? '' : sh.value }); box.append(field('Shape / notation', sh)); }
    box.append(field('Colour', swatchPop(n.attrs.color, v => setNodeAttrs([id], { color: v })).firstChild.lastChild));
    box.append(iconPicker(n.attrs.icon, v => setNodeAttrs([id], { icon: v })));
    if (ast.kind !== 'sipoc') { const others = (ast.kind === 'sequence' ? ast.parts.map(p => p.id) : ast.order).filter(x => x !== id); const to = el('select'); others.forEach(o => to.append(el('option', { value: o, textContent: o })));
      const cb = el('button', { className: 'btn', type: 'button', textContent: 'Connect' }); cb.onclick = () => connect(id, to.value); box.append(field('Connect to', el('div', { className: 'row' }, [to, cb]))); }
    const ins = ast.edges.filter(e => e.to === id).length, outs = ast.edges.filter(e => e.from === id).length; box.append(el('div', { className: 'hint2', textContent: `${ins} incoming · ${outs} outgoing connector${outs === 1 ? '' : 's'}. Drag from a round port on the canvas to connect.` }));
    const row = el('div', { className: 'row' }); row.append(tb('code-xml', 'Show in code', () => gotoLine(n.line >= 0 ? n.line : n.first), 'Code'), tb('copy', 'Duplicate', duplicateSel, 'Duplicate'), tb('trash-2', 'Delete', deleteSel, 'Delete')); box.append(row); return; }
  if (sel.edge != null) { const e = ast.edges[sel.edge]; if (!e) { sel.edge = null; return renderInsp(); }
    box.append(el('div', { className: 'kind', textContent: 'CONNECTOR' }), el('h3', {}, [el('span', { textContent: e.from + ' → ' + e.to })]));
    const lab = el('input', { value: e.label || '', placeholder: 'What moves? e.g. Orders [REST]' }); lab.onchange = () => updateEdge(sel.edge, { label: lab.value.trim() }); box.append(field('Label', lab, 'Say what moves and how: verb + data or protocol.'));
    const op = el('select'); EDGE_STYLES.forEach(([v, t]) => op.append(el('option', { value: v, textContent: t, selected: e.op === v }))); op.onchange = () => updateEdge(sel.edge, { op: op.value }); box.append(field('Relationship type', op));
    box.append(field('Colour', swatchPop(e.attrs.color, v => updateEdge(sel.edge, { attrs: Object.assign({}, e.attrs, { color: v }) })).firstChild.lastChild));
    if (ast.kind === 'erd') { const rel = el('select'); [['', 'Default'], ['lookup', 'Lookup (dashed)'], ['master-detail', 'Master-detail (heavy)']].forEach(([v, t]) => rel.append(el('option', { value: v, textContent: t, selected: (e.attrs.rel || '') === v }))); rel.onchange = () => updateEdge(sel.edge, { attrs: Object.assign({}, e.attrs, { rel: rel.value }) }); box.append(field('Salesforce relationship', rel)); }
    const row = el('div', { className: 'row' }); row.append(tb('arrow-left-right', 'Reverse', () => updateEdge(sel.edge, { from: e.tf ? e.to + '.' + e.tf : e.to, to: e.ff ? e.from + '.' + e.ff : e.from }), 'Reverse'), tb('code-xml', 'Show in code', () => gotoLine(e.line), 'Code'), tb('trash-2', 'Delete', deleteSel, 'Delete')); box.append(row); return; }
  if (sel.group) { const g = ast.groups[sel.group]; if (!g) { sel.group = null; return renderInsp(); }
    box.append(el('div', { className: 'kind', textContent: ast.kind === 'lanes' ? 'LANE / POOL' : 'BOUNDARY' }), el('h3', {}, [el('span', { textContent: g.attrs.label || g.name })]));
    const lab = el('input', { value: g.name }); lab.onchange = () => renameGroup(sel.group, lab.value); box.append(field('Name', lab));
    const st = el('select'); [['dashed', 'Dashed — boundary / trust zone'], ['solid', 'Solid — container'], ['dotted', 'Dotted — logical grouping']].forEach(([v, t]) => st.append(el('option', { value: v, textContent: t, selected: (g.attrs.style || 'dashed') === v }))); st.onchange = () => setGroupAttrs(sel.group, { style: st.value === 'dashed' ? '' : st.value }); box.append(field('Border', st));
    box.append(field('Colour', swatchPop(g.attrs.color, v => setGroupAttrs(sel.group, { color: v })).firstChild.lastChild));
    box.append(iconPicker(g.attrs.icon, v => setGroupAttrs(sel.group, { icon: v })));
    box.append(el('div', { className: 'hint2', textContent: groupMembers(sel.group).length + ' boxes inside. Drag the title bar to move them together.' }));
    const row = el('div', { className: 'row' }); row.append(tb('ungroup', 'Ungroup', () => ungroup(sel.group), 'Ungroup'), tb('code-xml', 'Show in code', () => gotoLine(g.line), 'Code')); box.append(row); return; }
  // nothing selected: diagram properties
  const m = ast.meta; box.append(el('div', { className: 'kind', textContent: 'DIAGRAM' }), el('h3', {}, [el('span', { textContent: m.title || 'Untitled diagram' })]));
  const t = el('input', { value: m.title || '' }); t.onchange = () => setDsl(setMeta(S.dsl, 'title', t.value)); box.append(field('Title', t));
  const d = el('textarea', { value: m.description || '', rows: 2 }); d.onchange = () => setDsl(setMeta(S.dsl, 'description', d.value.replace(/\n/g, ' '))); box.append(field('Description — what, scope, audience', d));
  const ty = el('select'); Object.keys(E.TYPES).forEach(k => ty.append(el('option', { value: k, textContent: k, selected: k === m.type }))); ty.onchange = () => setDsl(setMeta(S.dsl, 'type', ty.value)); box.append(field('Diagram type', ty));
  const lv = el('select'); ['', 'L1', 'L2', 'L3', 'L4'].forEach(k => lv.append(el('option', { value: k, textContent: k ? k + ' — ' + { L1: 'Big picture', L2: 'Piece of the whole', L3: 'Process / interaction', L4: 'Double click' }[k] : 'Not set', selected: (m.level || '').toUpperCase() === k })));
  lv.onchange = () => setDsl(setMeta(S.dsl, 'level', lv.value)); box.append(field('Level (Salesforce / C4)', lv));
  const sty = el('select'); ['documentation', 'marketecture'].forEach(k => sty.append(el('option', { value: k, textContent: k, selected: (m.style || '') === k }))); sty.onchange = () => setDsl(setMeta(S.dsl, 'style', sty.value)); box.append(field('Style', sty));
  if (L) { const dir = el('select'); ['right', 'down', 'left', 'up'].forEach(k => dir.append(el('option', { value: k, textContent: k, selected: (m.direction || 'right') === k }))); dir.onchange = () => { pushHist(); S.ov = {}; setDsl(setMeta(S.dsl, 'direction', dir.value), {}, true); fit(); }; box.append(field('Flow direction', dir)); }
  box.append(el('div', { className: 'hint2', textContent: 'Tip: click a box, connector or boundary title to edit it. Shift-click or drag a rectangle to select several.' }));
}

/* ---------- left panels: shapes, diagrams, checks ---------- */
function showTab(id) { const p = document.getElementById(id); if (!p) return; const bar = p.parentElement.querySelector('.tabs'); bar.querySelectorAll('button[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
  p.parentElement.querySelectorAll(':scope > .tp').forEach(x => x.classList.toggle('on', x.id === id));
  if (id === 'tShapes') setCtx('shapes'); if (id === 'tDocs') { setCtx('diagrams'); renderDocs(); } if (id === 'tChecks') setCtx('checks'); if (id === 'tCode') setCtx('code'); if (id === 'rHelp') renderHelp(); }
$$('.tabs button[data-tab]').forEach(b => b.onclick = () => showTab(b.dataset.tab));
function renderShapes() { const q = $('#shapeQ').value.trim().toLowerCase(); const box = $('#shapeList'); box.textContent = ''; const cats = {};
  H.components.filter(c => !q || (c.label + ' ' + c.cat + ' ' + (c.attrs.icon || '') + ' ' + (c.attrs.shape || '')).toLowerCase().includes(q)).forEach(c => (cats[c.cat] = cats[c.cat] || []).push(c));
  Object.entries(cats).forEach(([cat, list]) => { const g = el('div', { className: 'lgrid' }); list.forEach(c => { const col = E.col(c.attrs.color) || '#3b5bdb'; const sw = el('span', { className: 'sw' }); sw.style.background = E.mix(col, themeName() === 'dark' ? '#0f1c16' : '#ffffff', .14); sw.style.color = col;
      sw.innerHTML = c.attrs.icon ? ico(c.attrs.icon, 17) : ico({ rect: 'square', rounded: 'square', stadium: 'pill', diamond: 'diamond', parallelogram: 'rectangle-horizontal', document: 'file', note: 'sticky-note', text: 'type', cloud: 'cloud', start: 'circle', end: 'circle-dot', 'gateway-x': 'diamond', 'gateway-plus': 'diamond-plus', 'gateway-o': 'diamond', subprocess: 'square-plus', timer: 'timer', message: 'mail', process: 'square', inventory: 'triangle', factory: 'factory' }[c.attrs.shape] || 'square', 17);
      const it = el('div', { className: 'litem', title: 'Drag onto the canvas, or click to add', role: 'button', tabIndex: 0 }, [sw, el('span', { textContent: c.label })]); it.onkeydown = e => { if (e.key === 'Enter') dropComp(c); }; libDrag(it, c); g.append(it); });
    box.append(el('div', {}, [el('h5', { textContent: cat }), g])); });
  if (!box.children.length) box.append(el('div', { className: 'empty' }, [el('b', { textContent: 'No shapes match' }), document.createTextNode('Try “database”, “api”, “gateway” or “salesforce”.')])); }
function dropComp(c, at) { const a = Object.assign({ _name: c.label }, c.attrs); if (!a.icon && !a.shape) a.icon = 'box'; if (ast.kind === 'sipoc') return toast('SIPOC diagrams are edited in code: Suppliers: A; B'); addNode(at, a); if (innerWidth < 760) cv.scrollIntoView({ behavior: 'smooth' }); }
function libDrag(item, c) { item.addEventListener('pointerdown', e => { e.preventDefault(); const sx = e.clientX, sy = e.clientY; let gh = null, moved = false;
  const mv = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 5) { moved = true; gh = item.cloneNode(true); gh.style.cssText = 'position:fixed;z-index:99;pointer-events:none;width:84px;opacity:.9;box-shadow:var(--shadow2);border-color:var(--acc)'; document.body.append(gh); }
    if (gh) { gh.style.left = (ev.clientX - 42) + 'px'; gh.style.top = (ev.clientY - 30) + 'px'; } };
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (gh) gh.remove(); const r = cv.getBoundingClientRect();
    if (!moved) dropComp(c); else if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) dropComp(c, toScene(ev.clientX, ev.clientY)); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); }); }
$('#shapeQ').oninput = renderShapes;

function renderChecks() { const box = $('#chkList'); box.textContent = ''; const items = E.lint(ast); const nE = items.filter(i => i[0] === 'error').length, nW = items.filter(i => i[0] === 'warn').length;
  const b = $('#chkBadge'); b.textContent = nE + nW || ''; b.className = 'badge' + (nE ? ' e' : nW ? ' w' : '');
  if (!items.length) { box.append(el('div', { className: 'empty' }, [el('b', { textContent: '✓ All checks pass' }), document.createTextNode('Header, labels, connections and notation rules look good. Run an AI review for architecture-level feedback.')])); return; }
  const fix = msg => /unlabelled/.test(msg) ? 'Select each connector and type what moves.' : /Not connected/.test(msg) ? 'Click to select them, then connect or delete.' : /primary key/.test(msg) ? 'Add “id uuid pk” to the table.' : /title|description|level/i.test(msg) ? 'Click to edit the diagram details.' : /start event|end event/.test(msg) ? 'Drag Start / End events from Shapes › Process.' : /never closed|no matching/.test(msg) ? 'Click to jump to the line.' : /elements/.test(msg) ? 'Split into an overview and detail diagrams.' : '';
  items.forEach(([lv, msg]) => { const r = el('div', { className: 'chk ' + lv, role: 'button', tabIndex: 0 }, [el('i'), el('span', { textContent: msg }, [el('small', { textContent: fix(msg) })])]);
    r.onclick = () => { const m = msg.match(/Line (\d+)/); if (m) return gotoLine(+m[1] - 1); const nc = msg.match(/Not connected: (.*)$/); if (nc) { select({ nodes: nc[1].replace(/…$/, '').split(', ').filter(findNode) }); return; }
      if (/unlabelled/.test(msg)) { const i = ast.edges.findIndex(e => !e.label); if (i >= 0) select({ edge: i }); return; } if (/title|description|level/i.test(msg)) { select({}); openRight('rInsp', true); return; } openHelpArticle('checks'); };
    box.append(r); }); }
$('#bChkAi').onclick = () => runReview();

/* ---------- persistence: account storage (db) with browser fallback ---------- */
const Store = { mode: 'local', db: null, col: null, uid: null, cloud: new Map(), ready: false, note: '',
  local() { return store.get('ds.docs2', {}); }, putLocal(rec) { const m = this.local(); m[rec.id] = rec; return store.set('ds.docs2', m); }, delLocal(id) { const m = this.local(); delete m[id]; store.set('ds.docs2', m); },
  all() { const out = new Map(); Object.values(this.local()).forEach(r => out.set(r.id, Object.assign({}, r, { where: 'local' }))); this.cloud.forEach((r, id) => { const l = out.get(id); if (!l || (r.updated || 0) >= (l.updated || 0)) out.set(id, r); }); return [...out.values()]; },
  get(id) { return this.all().find(r => r.id === id); } };
(function migrate() { const lib = store.get('ds.lib', null); if (lib && lib.length) { lib.forEach(it => { const id = 'd' + it.id; if (!Store.local()[id]) Store.putLocal({ id, name: it.name, dsl: it.dsl, ov: it.ov || {}, status: 'Draft', starred: false, folder: '', type: it.type || '', created: it.id, updated: it.id }); }); store.del('ds.lib'); } })();
function persistWork() { store.set('ds.work', { doc, S, dirty, at: Date.now() }); }
function markDirty() { ver++; dirty = true; setSave('unsaved'); persistWork(); clearTimeout(asTimer); if (autosave) asTimer = setTimeout(() => saveNow(), 1200); }
const timeStr = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function setSave(s, where, err) { const b = $('#saveState'); b.dataset.s = s; const sp = b.querySelector('span');
  sp.textContent = s === 'saving' ? 'Saving…' : s === 'unsaved' ? (autosave ? 'Unsaved changes' : 'Unsaved changes — press Save') : s === 'error' ? 'Couldn’t save — Retry' : s === 'none' ? 'Not saved yet' :
    (where === 'cloud' ? 'Saved to your account · ' : err ? 'Saved in this browser only · ' : 'Saved in this browser · ') + timeStr(doc.updated || Date.now());
  b.title = s === 'saved' ? (where === 'cloud' ? 'Stored with your Claude account for this artifact — private to you, available on your other devices.' : 'Stored only in this browser' + (err ? ' because your account storage refused the save (' + (err.code || err.message || 'error') + ').' : ' — account storage is not available in this view.') + ' Download the code as a backup.') : ''; }
async function saveNow(force) {
  clearTimeout(asTimer); if (!dirty && !force && doc.id) return true;
  if (!doc.id) { doc.id = newId(); doc.created = Date.now(); }
  if (saving) { pendingSave = true; return false; }
  saving = true; const v = ver; setSave('saving');
  const rec = { kind: 'diagram', name: doc.name, dsl: S.dsl, ov: S.ov, status: doc.status, starred: !!doc.starred, folder: doc.folder || '', type: (ast && ast.meta.type) || '', created: doc.created, updated: Date.now() };
  let where = null, err = null;
  if (Store.mode === 'cloud') { try { await Store.col.doc(doc.id).set(rec); where = 'cloud'; Store.cloud.set(doc.id, Object.assign({}, rec, { id: doc.id, where: 'cloud' })); Store.delLocal(doc.id); }
    catch (e) { err = e; if (e && e.code === 'unavailable') { try { await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); await Store.col.doc(doc.id).set(rec); where = 'cloud'; err = null; Store.cloud.set(doc.id, Object.assign({}, rec, { id: doc.id, where: 'cloud' })); Store.delLocal(doc.id); } catch (e2) { err = e2; } } } }
  if (!where) { if (Store.putLocal(Object.assign({}, rec, { id: doc.id }))) where = 'local'; }
  saving = false;
  if (where) { doc.updated = rec.updated; doc.where = where; if (ver === v) dirty = false; setSave(dirty ? 'unsaved' : 'saved', where, err); store.set('ds.last', doc.id); }
  else setSave('error');
  persistWork(); if ($('#tDocs').classList.contains('on')) renderDocs();
  if (pendingSave) { pendingSave = false; return saveNow(); } return !!where;
}
$('#saveState').onclick = () => { const s = $('#saveState').dataset.s; if (s === 'error' || s === 'unsaved' || s === 'none') saveNow(true); else openHelpArticle('saving'); };
async function flush() { if (dirty) await saveNow(); }
function syncDocFromAst() { const t = (ast.meta.title || '').trim() || 'Untitled diagram'; doc.name = t; $('#docName span').textContent = t; document.title = t + ' — Diagram Studio';
  const st = STATUSES.find(s => s.toLowerCase() === String(ast.meta.status || '').toLowerCase()) || 'Draft'; doc.status = st; const p = $('#statusPill'); p.textContent = st; p.dataset.s = st; }
function loadIntoEditor(rec, msg) { doc = { id: rec.id || null, name: rec.name || 'Untitled diagram', folder: rec.folder || '', status: rec.status || 'Draft', starred: !!rec.starred, created: rec.created || 0, updated: rec.updated || 0, where: rec.where || null };
  S = { dsl: rec.dsl || '', ov: rec.ov || {} }; hist = []; fut = []; dirty = false; ver = 0; good = null; prevShift = null; code.value = S.dsl; sel = { nodes: [], edge: null, group: null };
  relayout(); renderInsp(); renderCtxbar(); requestAnimationFrame(fit); setSave(rec.id ? 'saved' : 'none', rec.where); persistWork(); if (rec.id) store.set('ds.last', rec.id); if (msg) toast(msg); renderDocs(); }
async function openDoc(id) { if (id === doc.id) return; await flush(); const r = Store.get(id); if (!r) return toast('That diagram is no longer available'); loadIntoEditor(r); closeModals(); }
async function newDoc(dsl, opts) { opts = opts || {}; await flush(); const title = (E.parse(dsl).meta.title || opts.name || 'Untitled diagram');
  loadIntoEditor({ id: newId(), dsl, ov: opts.ov || {}, folder: opts.folder || '', status: 'Draft', created: Date.now(), updated: Date.now(), name: title }); dirty = true; ver = 1; await saveNow(true); closeModals(); }
const BLANK = 'title: Untitled diagram\ndescription: What this diagram shows and who it is for\ntype: architecture\nlevel: L2\ndirection: right\n';
async function renameDoc() { const v = await dialog({ title: 'Rename diagram', fields: [{ key: 'n', label: 'Name', value: doc.name }], ok: 'Rename' }); if (v && v.n) setDsl(setMeta(S.dsl, 'title', v.n)); }
async function saveAs() { const v = await dialog({ title: 'Save as a new diagram', body: 'Creates a separate copy. The current diagram stays as it is.', fields: [{ key: 'n', label: 'Name', value: doc.name + ' (copy)' }, { key: 'f', label: 'Folder (optional)', value: doc.folder, list: folders() }], ok: 'Save copy' });
  if (v) { await newDoc(setMeta(S.dsl, 'title', v.n || doc.name), { ov: clone(S.ov), folder: v.f }); toast('Saved as “' + (v.n || doc.name) + '”'); } }
async function duplicateDoc(id) { const r = id ? Store.get(id) : Object.assign({}, doc, S); if (!r) return; await newDoc(setMeta(r.dsl, 'title', 'Copy of ' + (r.name || 'diagram')), { ov: clone(r.ov || {}), folder: r.folder }); toast('Duplicated — you are now editing the copy'); }
async function setStatus(st) { setDsl(setMeta(S.dsl, 'status', st === 'Draft' ? '' : st)); doc.status = st; await saveNow(true); toast('Status: ' + st); }
async function moveFolder() { const v = await dialog({ title: 'Move to folder', fields: [{ key: 'f', label: 'Folder or project', value: doc.folder, list: folders(), placeholder: 'e.g. Customer 360 programme' }], ok: 'Move' }); if (v) { doc.folder = v.f; dirty = true; await saveNow(true); renderDocs(); toast(v.f ? 'Moved to ' + v.f : 'Removed from folder'); } }
async function toggleStar(id) { if (!id || id === doc.id) { doc.starred = !doc.starred; dirty = true; await saveNow(true); toast(doc.starred ? 'Starred' : 'Unstarred'); return; } const r = Store.get(id); if (!r) return; await writeRec(Object.assign({}, r, { starred: !r.starred })); }
async function writeRec(r) { const rec = Object.assign({}, r); const where = rec.where; delete rec.where; delete rec.id; rec.kind = 'diagram';
  if (where === 'cloud' && Store.col) { try { await Store.col.doc(r.id).set(rec); Store.cloud.set(r.id, Object.assign({}, rec, { id: r.id, where: 'cloud' })); } catch (e) { toast('Couldn’t update — ' + (e.code || 'error')); } } else Store.putLocal(Object.assign({}, rec, { id: r.id })); renderDocs(); }
async function deleteDoc(id) { const r = Store.get(id) || (id === doc.id ? doc : null); const name = r ? r.name : 'this diagram';
  if (!await confirmDlg('Delete “' + name + '”?', 'This removes it from ' + (r && r.where === 'cloud' ? 'your account' : 'this browser') + '. Download the code first if you may need it again.', 'Delete', true)) return;
  if (r && r.where === 'cloud' && Store.col) { try { await Store.col.doc(id).delete(); Store.cloud.delete(id); } catch (e) { return toast('Couldn’t delete — ' + (e.code || 'error')); } } Store.delLocal(id);
  if (id === doc.id) { const next = Store.all().filter(x => x.status !== 'Archived').sort((a, b) => b.updated - a.updated)[0]; if (next) loadIntoEditor(next); else loadIntoEditor({ dsl: BLANK }); }
  renderDocs(); toast('Deleted “' + name + '”'); }
async function moveLocalToCloud() { const loc = Object.values(Store.local()); if (!Store.col || !loc.length) return; let n = 0; for (const r of loc) { const rec = Object.assign({}, r); delete rec.id; rec.kind = 'diagram'; try { await Store.col.doc(r.id).set(rec); Store.delLocal(r.id); n++; } catch (e) { break; } }
  if (doc.where === 'local') doc.where = 'cloud'; toast(n + ' diagram' + (n === 1 ? '' : 's') + ' moved to your account'); renderDocs(); }
function folders() { return [...new Set(Store.all().map(r => r.folder).filter(Boolean))].sort(); }
function importFile() { const f = $('#fileIn'); f.value = ''; f.onchange = async () => { const file = f.files[0]; if (!file) return; const txt = await file.text(); const m = txt.match(/```(?:dsl|txt|text)?\s*\n([\s\S]*?)```/); const dsl = (m ? m[1] : txt).trim() + '\n';
  if (/^\s*(flowchart|graph|sequenceDiagram|erDiagram)\b/m.test(dsl) && !/^\s*type\s*:/m.test(dsl)) return toast('That looks like Mermaid — paste it into AI Create to convert it');
  await newDoc(dsl); toast('Imported “' + file.name + '”'); }; f.click(); }
async function initCloud() { if (!(window.claude && window.claude.use)) return; let db, user; try { [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); } catch (e) { return; }
  if (!db || !user) { Store.note = 'Account storage isn’t available in this view.'; renderDocs(); return; } let uid = null; try { uid = await user.id(); } catch (e) {}
  if (!uid) { Store.note = 'Sign in to save diagrams to your account.'; renderDocs(); return; }
  Store.db = db; Store.uid = uid; Store.col = db.collection('data/users/' + uid); const t = setTimeout(() => { if (!Store.ready) { Store.note = 'Your account storage hasn’t answered yet — saving in this browser meanwhile.'; renderDocs(); } }, 10000);
  Store.col.onSnapshot(snap => { if (!snap.metadata.fromCache) clearTimeout(t); Store.ready = true; Store.mode = 'cloud'; Store.note = '';
    Store.cloud = new Map(snap.docs.filter(d => d.exists && d.data() && d.data().kind === 'diagram').map(d => [d.id, Object.assign({}, d.data(), { id: d.id, where: 'cloud' })]));
    const mine = doc.id && Store.cloud.get(doc.id); if (mine && !dirty && !saving && (mine.updated || 0) > (doc.updated || 0) + 1000) { loadIntoEditor(mine, 'Updated with changes from another device'); }
    else if (doc.id && !dirty && $('#saveState').dataset.s !== 'saving') { if (mine) setSave('saved', 'cloud'); else if (doc.where === 'local') { dirty = true; saveNow(); } }
    renderDocs(); if ($('#startM').classList.contains('on')) renderStart(); },
  e => { clearTimeout(t); Store.mode = 'local'; Store.note = 'Account storage stopped responding (' + e.code + ') — saving in this browser.'; renderDocs(); }); }
addEventListener('beforeunload', e => { persistWork(); if (dirty) { e.preventDefault(); e.returnValue = ''; } });

/* diagrams panel */
let docFilter = 'recent'; const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString(); };
function renderDocs() {
  const f = $('#docFilt'); f.textContent = ''; [['recent', 'Recent'], ['starred', 'Starred'], ['all', 'All'], ['archived', 'Archived']].forEach(([k, t]) => { const b = el('button', { className: 'chip', textContent: t, type: 'button' }); b.setAttribute('aria-pressed', String(docFilter === k)); b.onclick = () => { docFilter = k; renderDocs(); }; f.append(b); });
  const fs = $('#docFolder'); const cur = fs.value; fs.textContent = ''; fs.append(el('option', { value: '', textContent: 'All folders' })); folders().forEach(x => fs.append(el('option', { value: x, textContent: '📁 ' + x, selected: x === cur }))); fs.style.display = folders().length ? '' : 'none';
  const q = $('#docQ').value.trim().toLowerCase(); let list = Store.all();
  if (doc.id && !list.find(r => r.id === doc.id) && (dirty || doc.where)) list.unshift(Object.assign({}, doc, { updated: Date.now(), where: 'unsaved' }));
  list = list.filter(r => docFilter === 'archived' ? r.status === 'Archived' : r.status !== 'Archived').filter(r => docFilter !== 'starred' || r.starred).filter(r => !fs.value || r.folder === fs.value).filter(r => !q || (r.name + ' ' + (r.folder || '') + ' ' + (r.type || '')).toLowerCase().includes(q));
  list.sort((a, b) => (b.updated || 0) - (a.updated || 0)); if (docFilter === 'recent') list = list.slice(0, 30);
  const box = $('#docList'); box.textContent = '';
  if (!list.length) box.append(el('div', { className: 'empty' }, [el('b', { textContent: docFilter === 'starred' ? 'No starred diagrams' : docFilter === 'archived' ? 'Nothing archived' : q ? 'No matches' : 'No saved diagrams yet' }), document.createTextNode(docFilter === 'starred' ? 'Star a diagram from its ⋯ menu to keep it here.' : 'Diagrams save automatically as you work. Create one with New, a template or AI.')]));
  list.forEach(r => { const typeIco = { sequence: 'arrow-left-right', erd: 'table', swimlane: 'rows-3', bpmn: 'workflow', vsm: 'chart-line', sipoc: 'columns-3', deployment: 'cloud', network: 'network' }[r.type] || 'shapes';
    const star = el('button', { className: 'star' + (r.starred ? ' on' : ''), title: r.starred ? 'Unstar' : 'Star', type: 'button' }); star.innerHTML = ico('star', 16); if (r.starred) star.querySelector('svg').setAttribute('fill', 'currentColor');
    star.onclick = e => { e.stopPropagation(); toggleStar(r.id === doc.id ? null : r.id); };
    const more = el('button', { className: 'btn ib ghost', title: 'More', type: 'button' }); more.innerHTML = ico('ellipsis'); more.onclick = e => { e.stopPropagation(); const b = more.getBoundingClientRect(); showMenu(b.left - 180, b.bottom + 4, docMenu(r)); };
    const where = r.where === 'cloud' ? '' : r.where === 'unsaved' ? ' · not saved yet' : ' · this browser';
    const row = el('div', { className: 'drow' + (r.id === doc.id ? ' cur' : ''), role: 'button', tabIndex: 0 }, [el('span', { className: 'ic' }, [icoEl(typeIco)]), el('span', { className: 't' }, [el('b', { textContent: r.name || 'Untitled diagram' }), el('small', { textContent: ago(r.updated || Date.now()) + ' · ' + (r.status || 'Draft') + (r.folder ? ' · ' + r.folder : '') + where })]), star, more]);
    row.onclick = () => openDoc(r.id); row.onkeydown = e => { if (e.key === 'Enter') openDoc(r.id); }; box.append(row); });
  const ft = $('#docFoot'); ft.textContent = ''; const nLocal = Object.keys(Store.local()).length;
  ft.append(el('div', { className: 'row' }, [tb('upload', 'Import a diagram code file', importFile, 'Import code'), tb('download', 'Download this diagram’s code', () => savefile(fname('.txt'), S.dsl), 'Download code')]));
  ft.append(el('p', { className: 'muted', style: 'font-size:12px;margin:10px 0 0', textContent: Store.mode === 'cloud' ? '✓ Saving to your Claude account for this artifact. Diagrams are private to you.' : (Store.note || 'Saving in this browser.') + ' Download the code as a portable backup.' }));
  if (Store.mode === 'cloud' && nLocal) { const b = tb('cloud', 'Move browser-only diagrams to your account', moveLocalToCloud, 'Move ' + nLocal + ' browser-only diagram' + (nLocal === 1 ? '' : 's') + ' to your account'); b.style.marginTop = '8px'; ft.append(b); } }
function docMenu(r) { const cur = r.id === doc.id; return [{ icon: 'folder-open', label: 'Open', run: () => openDoc(r.id), disabled: cur }, { icon: 'pencil', label: 'Rename', run: async () => { if (!cur) await openDoc(r.id); renameDoc(); } },
  { icon: 'copy', label: 'Duplicate', run: () => duplicateDoc(cur ? null : r.id) }, { icon: 'folder', label: 'Move to folder', run: async () => { if (!cur) await openDoc(r.id); moveFolder(); } },
  { icon: 'star', label: r.starred ? 'Unstar' : 'Star', run: () => toggleStar(cur ? null : r.id) }, { hd: 'Status' },
  ...STATUSES.map(s => ({ icon: r.status === s ? 'check' : 'dot', label: s, run: async () => { if (!cur) await openDoc(r.id); setStatus(s); } })), '-', { icon: 'trash-2', label: 'Delete…', danger: 1, run: () => deleteDoc(r.id) }]; }
$('#docQ').oninput = renderDocs; $('#docFolder').onchange = renderDocs; $('#bNewDoc').onclick = () => openStart();
function fileMenu() { return [{ hd: doc.name }, { icon: 'file-plus', label: 'New diagram…', sc: 'N', run: openStart }, { icon: 'folder-open', label: 'Open…', run: () => { if (view === 'canvas') setView('split'); showTab('tDocs'); } }, '-',
  { icon: 'save', label: 'Save now', sc: K('S'), run: () => saveNow(true) }, { icon: 'save-all', label: 'Save as…', sc: K('⇧S'), run: saveAs }, { icon: 'copy', label: 'Duplicate', run: () => duplicateDoc() }, { icon: 'pencil', label: 'Rename…', run: renameDoc },
  { icon: 'settings-2', label: 'Diagram details…', run: () => { select({}); openRight('rInsp', true); } }, { icon: 'folder', label: 'Move to folder…', run: moveFolder }, { icon: 'star', label: doc.starred ? 'Unstar' : 'Star', run: () => toggleStar() }, { hd: 'Status' },
  ...STATUSES.map(s => ({ icon: doc.status === s ? 'check' : 'dot', label: s, run: () => setStatus(s) })), '-',
  { icon: 'upload', label: 'Import code file…', run: importFile }, { icon: 'download', label: 'Download code (.txt)', run: () => savefile(fname('.txt'), S.dsl) },
  { icon: autosave ? 'check' : 'dot', label: 'Autosave', run: () => { autosave = !autosave; store.set('ds.autosave', autosave); toast('Autosave ' + (autosave ? 'on' : 'off — press Ctrl/⌘ S to save')); if (autosave && dirty) saveNow(); } }, '-',
  { icon: 'trash-2', label: 'Delete diagram…', danger: 1, run: () => doc.id ? deleteDoc(doc.id) : toast('This diagram hasn’t been saved yet') }]; }
$('#docName').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 6, fileMenu()); };
$('#statusPill').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 6, [{ hd: 'Lifecycle' }, ...STATUSES.map(s => ({ icon: doc.status === s ? 'check' : 'dot', label: s, run: () => setStatus(s) }))]); };
$('#statusPill').style.cursor = 'pointer';

/* ---------- start screen & gallery ---------- */
function closeModals() { $$('.modal').forEach(m => m.classList.remove('on')); }
function openStart() { renderStart(); $('#startM').classList.add('on'); setCtx('home'); }
function renderStart() { const o = $('#startOpts'); o.textContent = '';
  [['sparkles', 'Describe it', 'AI drafts the diagram from plain English', () => { closeModals(); setAiMode('create'); $('#prompt').focus(); }],
   ['layout-grid', 'Start from a template', '23 patterns: C4, Salesforce, cloud, BPMN, ERD, VSM…', () => { closeModals(); openGallery(); }],
   ['square-dashed-mouse-pointer', 'Blank canvas', 'Drag shapes in and connect them', async () => { await newDoc(BLANK); if (view === 'code') setView('split'); showTab('tShapes'); }],
   ['upload', 'Import diagram code', 'Open a .txt / .dsl file you exported', () => { closeModals(); importFile(); }]].forEach(([i, t, s, fn]) => { const b = el('button', { type: 'button' }, [el('span', { className: 'ic' }, [icoEl(i, 18)]), el('span', {}, [el('b', { textContent: t }), el('small', { textContent: s })])]); b.onclick = fn; o.append(b); });
  const rc = $('#startRecent'); rc.textContent = ''; const list = Store.all().filter(r => r.status !== 'Archived').sort((a, b) => b.updated - a.updated).slice(0, 7);
  if (!list.length) rc.append(el('div', { className: 'empty', style: 'padding:20px 0' }, [el('b', { textContent: 'Your diagrams will appear here' }), document.createTextNode('Everything saves automatically — ' + (Store.mode === 'cloud' ? 'to your account.' : 'in this browser.'))]));
  list.forEach(r => { const row = el('div', { className: 'drow', style: 'border-radius:9px;border:1px solid var(--line);margin-bottom:6px;background:var(--panel)' }, [el('span', { className: 'ic' }, [icoEl('shapes')]), el('span', { className: 't' }, [el('b', { textContent: r.name }), el('small', { textContent: ago(r.updated) + ' · ' + (r.status || 'Draft') })])]); row.onclick = () => { openDoc(r.id); closeModals(); }; rc.append(row); }); }
$('#startTour').onclick = e => { e.preventDefault(); closeModals(); startTour(); }; $('#startClose').onclick = e => { e.preventDefault(); closeModals(); };
$('#bHome').onclick = openStart;
const CATS = ['All', ...new Set(T.map(t => t.cat))], CXS = ['Any', 'Low', 'Medium', 'Complex']; let gCat = 'All', gCx = 'Any'; const thumbs = {};
const TTYPE = T.map(t => ({ t, type: E.parse(t.dsl).meta.type }));
const TYPE_NAMES = {}; TTYPE.forEach(({ t, type }) => { if (!TYPE_NAMES[type]) TYPE_NAMES[type] = t.name; });
function openGallery() { $('#gal').classList.add('on'); setCtx('templates'); const st = $('#stats'); st.textContent = '';
  [[T.length, 'templates'], [new Set(TTYPE.map(x => x.type)).size, 'diagram types'], [Object.keys(IC).length.toLocaleString(), 'icons'], [SHAPES.length, 'shapes'], ['6', 'export formats'], ['L1–L4', 'Salesforce levels']].forEach(([b, s]) => st.append(el('div', {}, [el('b', { textContent: b }), document.createTextNode(s)])));
  const cats = $('#galCats'); cats.textContent = ''; CATS.forEach(c => { const b = el('button', { className: 'chip', textContent: c, type: 'button' }); b.setAttribute('aria-pressed', String(c === gCat)); b.onclick = () => { gCat = c; openGallery(); }; cats.append(b); });
  const cx = $('#galCx'); cx.textContent = ''; CXS.forEach(c => { const b = el('button', { className: 'chip', textContent: c, type: 'button' }); b.setAttribute('aria-pressed', String(c === gCx)); b.onclick = () => { gCx = c; openGallery(); }; cx.append(b); }); drawGrid(); setTimeout(() => $('#galQ').focus(), 30); }
function drawGrid() { const q = $('#galQ').value.trim().toLowerCase(); const g = $('#galGrid'); g.textContent = ''; const th = themeName();
  T.filter(t => (gCat === 'All' || t.cat === gCat) && (gCx === 'Any' || t.cx === gCx) && (!q || (t.name + ' ' + t.when + ' ' + t.cat).toLowerCase().includes(q))).forEach(t => {
    const key = t.id + th; if (!thumbs[key]) { try { thumbs[key] = E.render(t.dsl, { theme: UI_THEMES[th], header: false }).svg.replace(/ width="\d+" height="\d+"/, ''); } catch (e) { thumbs[key] = ''; } }
    const th1 = el('div', { className: 'thumb' }); th1.innerHTML = thumbs[key];
    const m = el('div', { className: 'm' }, [el('b', { textContent: t.name }), el('small', { textContent: t.when }), el('span', { className: 'tag', textContent: t.cat }), el('span', { className: 'tag', textContent: t.cx }), el('span', { className: 'tag', textContent: t.level })]);
    const c = el('button', { className: 'card', type: 'button' }, [th1, m]); c.onclick = async () => { closeModals(); await newDoc(t.dsl); toast('“' + t.name + '” opened as a new diagram'); }; g.append(c); });
  if (!g.children.length) g.append(el('div', { className: 'empty' }, [el('b', { textContent: 'No templates match' }), document.createTextNode('Describe what you need in the AI bar instead.')])); }
$('#galQ').oninput = drawGrid; $('#bGallery').onclick = openGallery; $('#galClose').onclick = closeModals;
$$('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m && m.id !== 'dlgM') m.classList.remove('on'); }));

/* ---------- export ---------- */
let dl = null, sample = null;
const fname = ext => (doc.name || 'diagram').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60) + ext;
function exportScene() { return E.build(renderAst(), renderL(), S.ov, {}); }
function exportSVG(theme) { return E.toSVG(exportScene(), theme || 'light', {}); }
async function savefile(name, data) {
  if (dl) { try { await dl.save({ filename: name, data }); toast('Saved ' + name); return; } catch (e) { if (e && e.code === 'declined') return; if (e && e.code === 'host_unavailable') { toast('This app can’t save files — open the artifact in a browser'); return; } } }
  if (typeof data === 'string') await copy(data, 'Downloads aren’t available here — copied to the clipboard instead'); else toast('Downloads aren’t available in this view'); }
async function copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg || 'Copied'); } catch (e) { const ta = el('textarea', { value: text }); document.body.append(ta); ta.select(); try { document.execCommand('copy'); toast(msg || 'Copied'); } catch (x) { toast('Copy blocked by the browser'); } ta.remove(); } }
function pngBlob(scale) { return new Promise((res, rej) => { const sc = exportScene(); const svg = E.toSVG(sc, themeName() === 'dark' ? UI_THEMES.dark : 'light', {}); const img = new Image(); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  img.onload = () => { const c = document.createElement('canvas'); c.width = sc.w * scale; c.height = sc.h * scale; const x = c.getContext('2d'); x.scale(scale, scale); x.drawImage(img, 0, 0); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(), 'image/png'); }; img.onerror = rej; img.src = url; }); }
const EXP = [
  ['image', 'PNG image', 'High-resolution 2× — slides, documents, chat', async () => { toast('Preparing PNG…'); savefile(fname('.png'), await pngBlob(2)); }],
  ['file-image', 'SVG vector', 'Crisp at any size — web, Confluence, print', () => savefile(fname('.svg'), exportSVG('light'))],
  ['pencil-ruler', 'draw.io editable SVG', 'Opens editable in draw.io; import into Lucidchart; export to Visio (.vsdx) from draw.io', () => { const sc = exportScene(); const xml = E.toDrawio(sc, doc.name); savefile(fname('.drawio.svg'), E.toSVG(sc, 'light', {}).replace('<svg ', '<svg content="' + E.esc(xml) + '" ')); }],
  ['copy', 'Copy draw.io XML', 'Paste into draw.io: Extras → Edit Diagram', () => copy(E.toDrawio(exportScene(), doc.name), 'draw.io XML copied')],
  ['code', 'Mermaid (.md)', 'GitHub, GitLab, Notion, Confluence', () => savefile(fname('.md'), '# ' + doc.name + '\n\n```mermaid\n' + E.toMermaid(renderAst()) + '\n```\n')],
  ['file-code', 'Diagram code (.txt)', 'Portable source — re-import here, version in Git, hand to Claude', () => savefile(fname('.txt'), S.dsl)],
  ['clipboard-copy', 'Copy diagram code', 'For chat, tickets or pull requests', () => copy(S.dsl, 'Diagram code copied')]];
$('#bExport').onclick = e => { e.stopPropagation(); setCtx('export'); const r = e.currentTarget.getBoundingClientRect(); menu.textContent = '';
  EXP.forEach(([i, t, d, fn]) => { const b = el('button', { type: 'button' }); b.append(icoEl(i), el('span', {}, [document.createTextNode(t), el('small', { textContent: d })])); b.onclick = () => { menu.classList.remove('on'); fn(); }; menu.append(b); });
  menu.append(el('hr')); const h = el('button', { type: 'button' }); h.append(icoEl('circle-help'), el('span', { textContent: 'Which format should I use?' })); h.onclick = () => { menu.classList.remove('on'); openHelpArticle('export'); }; menu.append(h);
  menu.classList.add('on'); menu.style.left = Math.max(6, r.right - menu.offsetWidth) + 'px'; menu.style.top = (r.bottom + 6) + 'px'; };

/* ---------- AI: create / modify / review / explain with preview ---------- */
let aiMode = 'create', aiType = '', aiCx = '';
const PH = { create: 'Describe a diagram — e.g. Service Cloud + SAP via MuleSoft with Data Cloud, L2', modify: 'Describe a change — e.g. add an auth layer between the app and the API gateway', review: 'Optional focus — e.g. security, resilience, CIO readiness', explain: 'Ask about this diagram — e.g. how does customer data move?' };
const SUG = { create: ['Salesforce L1 landscape: Sales, Service, Data Cloud, Agentforce and SAP via MuleSoft', 'AWS deployment for a three-tier web app across 3 AZs with WAF and Aurora', 'BPMN for purchase-to-pay with CFO approval above 10k', 'Sequence diagram for OAuth 2.0 PKCE login with refresh', 'ERD for orders, customers, products and payments', 'Value stream map of customer onboarding with KYC wait times'],
  modify: ['Add an authentication layer between the application and the API gateway', 'Make this suitable for a CIO presentation (L1, fewer boxes, plain labels)', 'Identify and add missing trust boundaries', 'Create an L3 view of the most critical flow', 'Label every connector with data and protocol', 'Add observability: logging, metrics and tracing'],
  review: ['Security and trust boundaries', 'Resilience and single points of failure', 'Readiness for an executive audience', 'Salesforce Well-Architected'],
  explain: ['Explain how data moves through this architecture', 'Which flows cross a trust boundary?', 'What are the single points of failure?', 'Summarise this diagram for an executive in 5 bullets'] };
function setAiMode(m) { aiMode = m; $$('#aiSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m))); $('#prompt').placeholder = PH[m]; $('#runLbl').textContent = { create: 'Create', modify: 'Modify', review: 'Review', explain: 'Ask' }[m]; updateSelChip(); }
$$('#aiSeg button').forEach(b => b.onclick = () => { setAiMode(b.dataset.m); $('#prompt').focus(); });
function showSugg() { const s = $('#sugg'); s.textContent = ''; s.append(el('p', { textContent: { create: 'Try a starting point', modify: 'Common changes', review: 'Review focus', explain: 'Questions' }[aiMode] }));
  SUG[aiMode].forEach(t => { const b = el('button', { type: 'button' }, [icoEl('sparkles'), el('span', { textContent: t })]); b.onpointerdown = e => e.preventDefault(); b.onclick = () => { $('#prompt').value = t; s.classList.remove('on'); runAI(); }; s.append(b); });
  const h = el('button', { type: 'button' }, [icoEl('circle-help'), el('span', { textContent: 'How to write a great prompt' })]); h.onpointerdown = e => e.preventDefault(); h.onclick = () => { s.classList.remove('on'); openHelpArticle(aiMode === 'create' ? 'ai-generate' : aiMode === 'modify' ? 'ai-modify' : 'ai-review'); }; s.append(h); s.classList.add('on'); }
$('#prompt').addEventListener('focus', () => { setCtx('ai'); if (!$('#prompt').value) showSugg(); });
$('#prompt').addEventListener('input', () => { if ($('#prompt').value) $('#sugg').classList.remove('on'); else showSugg(); });
$('#prompt').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#sugg').classList.remove('on'); runAI(); } if (e.key === 'Escape') { $('#sugg').classList.remove('on'); $('#prompt').blur(); } });
$('#bRun').onclick = () => runAI();
$('#selChip').onclick = () => select({});
$('#bAiOpt').onclick = e => { const w = el('div', { style: 'display:flex;flex-direction:column;gap:10px' }); const ty = el('select'); ty.append(el('option', { value: '', textContent: 'Auto-detect' })); Object.entries(TYPE_NAMES).forEach(([k, n]) => ty.append(el('option', { value: k, textContent: n, selected: k === aiType })));
  ty.onchange = () => aiType = ty.value; const cx = el('select'); [['', 'Auto'], ['Low', 'Low — 5 to 9 elements'], ['Medium', 'Medium — 10 to 18'], ['Complex', 'Complex — 19 to 35, nested']].forEach(([v, t]) => cx.append(el('option', { value: v, textContent: t, selected: v === aiCx }))); cx.onchange = () => aiCx = cx.value;
  w.append(field('Diagram type (Create)', ty), field('Level of detail', cx), el('div', { className: 'hint2', textContent: 'Claude also sees the open diagram, its type, level and your selection when you Modify, Review or Explain.' })); openPop(e.currentTarget, w); };
const REF = H.articles.filter(a => ['code', 'syntax', 'connectors', 'boundary', 'levels', 'salesforce'].includes(a.id)).map(a => '## ' + a.title + '\n' + a.body.map(b => typeof b === 'string' ? b.replace(/\*\*/g, '') : b.code).join('\n')).join('\n\n');
const SYS = `You are a principal enterprise architect and diagram designer. You write diagrams in the Diagram Studio DSL. The renderer does layout, routing, header and legend automatically.
RULES
- Output ONLY the diagram code inside one \`\`\`dsl fenced block. No prose before or after.
- Always include title, description, type, level (L1–L4 per the Salesforce Diagrams framework), style and direction where relevant.
- Types: context, container, component, block, enterprise, architecture, integration, microservices, deployment, network, dfd, erd, sequence, swimlane, bpmn, flowchart, state, vsm, sipoc, capability.
- Group related elements in boundaries using { } (cloud > region > VPC > subnet; Salesforce platform vs external systems; API-led layers; trust zones with style: dashed, color: red). For swimlane/bpmn, top-level groups are lanes.
- Label every connector with verb + data/protocol. > sync, --> async/event, ..> batch/replication or BPMN message flow, ==> critical path.
- Use icons by lucide name or alias (database, kafka, lambda, k8s, idp, crm, erp, cdn, waf) and brand colours (salesforce, aws, azure, gcp, mulesoft, sap, snowflake, databricks, servicenow). Add tech: on containers; desc: for purpose.
- Add legend: lines whenever colour carries meaning.
- Node names unique; no ":" in names; never " > " or " - " inside names.
- Detail: Low 5–9 elements; Medium 10–18; Complex 19–35 with nested groups; never above ~40.
- Never invent real people, credentials or customer data.
DSL REFERENCE
${REF}
EXAMPLE
\`\`\`dsl
${(T.find(t => t.id === 'c4-container') || T[0]).dsl}
\`\`\``;
const extract = t => { const m = String(t).match(/```(?:dsl|text|txt)?\s*\n([\s\S]*?)```/); return (m ? m[1] : String(t)).trim() + '\n'; };
function busy(on, msg) { $('#bRun').disabled = on; $('#aiState').textContent = msg || ''; $('#bRun').innerHTML = ''; $('#bRun').append(icoEl(on ? 'loader-circle' : 'arrow-up'), el('span', { id: 'runLbl', textContent: on ? 'Working…' : { create: 'Create', modify: 'Modify', review: 'Review', explain: 'Ask' }[aiMode] })); if (on) $('#bRun').querySelector('svg').style.animation = 'spin 1s linear infinite'; }
document.head.append(el('style', { textContent: '@keyframes spin{to{transform:rotate(360deg)}}' }));
async function ask(input, label) { if (!sample) return null; busy(true, label + '…');
  try { const r = await sample(input, { modelTier: 'complex', cache: false, onText: ({ text }) => { $('#aiState').textContent = label + '… ' + text.split('\n').length + ' lines'; } }); busy(false); return r.text; }
  catch (e) { busy(false); if (e && e.code === 'not_granted') { sample = null; toast('AI isn’t available in this view — using built-in tools instead'); } else toast(e && e.code === 'rate_limited' ? 'AI is busy — try again in a moment' : 'AI request failed: ' + ((e && e.message) || 'unknown')); return undefined; } }
const selCtx = () => sel.nodes.length ? `\nSELECTED ELEMENTS (focus the change on these unless told otherwise): ${sel.nodes.join(', ')}` : sel.edge != null && ast.edges[sel.edge] ? `\nSELECTED CONNECTOR: ${edgeLine(ast.edges[sel.edge], {})}` : sel.group ? `\nSELECTED BOUNDARY: ${sel.group}` : '';
function aiLog(q, a, actions, mode) { $('#aiEmpty').style.display = 'none'; const card = el('div', { className: 'msg' }, [el('div', { className: 'q' }, [icoEl(mode === 'review' ? 'scan-search' : mode === 'explain' ? 'message-circle-question' : 'sparkles', 14), el('span', { textContent: q })]), fmtAnswer(a)]);
  if (actions && actions.length) { const r = el('div', { className: 'act' }); actions.forEach(([t, fn, pri]) => { const b = el('button', { className: 'btn' + (pri ? ' acc' : ''), textContent: t, type: 'button' }); b.onclick = fn; r.append(b); }); card.append(r); }
  $('#aiLog').prepend(card); openRight('rAI', true); }
function fmtAnswer(a) { const d = el('div', { className: 'a' }); String(a).trim().split('\n').forEach((ln, i) => { if (i) d.append(document.createTextNode('\n')); const parts = ln.replace(/^#+\s*/, '').split(/(\*\*[^*]+\*\*|`[^`]+`)/); parts.forEach(p => { if (/^\*\*.*\*\*$/.test(p)) d.append(el('b', { textContent: p.slice(2, -2) })); else if (/^`.*`$/.test(p)) d.append(el('code', { textContent: p.slice(1, -1) })); else d.append(document.createTextNode(p)); }); }); return d; }
async function runAI() { const q = $('#prompt').value.trim();
  if (aiMode === 'create') { if (!q) { $('#prompt').focus(); showSugg(); return toast('Describe the diagram first'); } return runCreate(q); }
  if (aiMode === 'modify') { if (!q) { $('#prompt').focus(); showSugg(); return toast('Say what to change'); } return runModify(q); }
  if (aiMode === 'review') return runReview(q); if (aiMode === 'explain') return runExplain(q || 'Explain how data moves through this architecture'); }
async function runCreate(q) { const want = `${SYS}\n\nREQUEST: ${q}\n${aiType ? 'Diagram type: ' + aiType + '\nReference pattern:\n' + (TTYPE.find(x => x.type === aiType) || { t: T[0] }).t.dsl + '\n' : ''}${aiCx ? 'Detail: ' + aiCx : ''}`;
  const txt = await ask(want, 'Designing'); if (txt === undefined) return;
  if (txt === null) { const t = offlinePick(q); return preview('create', t.dsl, 'Closest template: ' + t.name, 'AI isn’t available in this view, so this is the closest proven template. Open it and edit, or try again where Claude is available.'); }
  preview('create', extract(txt), q); }
async function runModify(q) { if (!sample) return toast('AI changes need Claude — edit on the canvas or in code in this view'); const txt = await ask(`${SYS}\n\nCURRENT DIAGRAM:\n\`\`\`dsl\n${S.dsl}\n\`\`\`${selCtx()}\n\nCHANGE REQUEST: ${q}\nReturn the complete updated diagram. Keep every existing element, name, attribute and connector unless the change requires otherwise.`, 'Updating');
  if (txt) preview('modify', extract(txt), q); }
async function runReview(focus) { const lint = E.lint(ast).map(x => '- ' + x[0] + ': ' + x[1]).join('\n'); const title = 'Review' + (focus ? ': ' + focus : '');
  if (!sample) return aiLog(title, 'Built-in checks (AI isn’t available in this view):\n' + (lint || '✓ No issues found by the built-in checks.'), [['Open Checks', () => showTab('tChecks')]], 'review');
  const txt = await ask(`You are a principal architect reviewing a diagram written in a text DSL. Review it against C4, the Salesforce Diagrams framework (levels L1–L4, header, legend), Salesforce Well-Architected (trusted, easy, adaptable) and the notation rules for its type.${focus ? '\nFOCUS: ' + focus : ''}${selCtx()}
Write plain text (no tables), under 260 words, with these sections: Verdict (one line with score /10); What works (2–3 bullets); Fix first (3–6 bullets, each problem → concrete fix); Missing (elements, flows, controls, NFRs such as security, resilience, observability); Next diagram to draw.
Automated checks found:\n${lint || '- none'}\n\nDIAGRAM:\n${S.dsl}`, 'Reviewing'); if (!txt) return;
  aiLog(title, txt, [['Apply these fixes', () => runModify('Apply the “Fix first” and “Missing” recommendations from this review, keeping everything else:\n' + txt), 1]], 'review'); }
async function runExplain(q) { if (!sample) return aiLog(q, offlineExplain(), null, 'explain');
  const txt = await ask(`You explain architecture and process diagrams clearly to mixed audiences. Answer the question about the diagram below in plain text, under 220 words, using short bullets where useful. Refer to elements by their names. Do not invent elements that are not in the diagram; say what is missing instead.${selCtx()}\n\nQUESTION: ${q}\n\nDIAGRAM:\n${S.dsl}`, 'Thinking'); if (txt) aiLog(q, txt, null, 'explain'); }
function offlineExplain() { const a = ast; if (a.kind === 'sequence') return 'Step by step:\n' + a.seq.filter(e => e.k === 'msg').map((e, i) => `${i + 1}. ${e.from} → ${e.to}: ${e.label || '(unlabelled)'}`).join('\n');
  if (!a.edges.length) return 'This diagram has no connectors yet.'; return 'Flows in this diagram:\n' + a.edges.map(e => `• ${e.from} ${e.dash === 'dashed' ? 'sends asynchronously to' : e.dash === 'dotted' ? 'sends batch data to' : 'calls'} ${e.to}${e.label ? ' — ' + e.label : ''}`).join('\n'); }
function offlinePick(q) { const words = q.toLowerCase().split(/\W+/).filter(w => w.length > 2); let best = null;
  T.forEach(t => { const hay = (t.name + ' ' + t.when + ' ' + t.cat + ' ' + t.id).toLowerCase(); const s = words.reduce((a, w) => a + (hay.includes(w) ? 1 : 0), 0) + (aiType && E.parse(t.dsl).meta.type === aiType ? 5 : 0); if (!best || s > best.s) best = { s, t }; }); return best.t; }
function names(a) { return a.kind === 'sequence' ? a.parts.map(p => p.id) : a.kind === 'sipoc' ? Object.values(a.sipoc).flat() : a.order.slice(); }
function attrsOf(a, id) { const n = a.nodes[id] || a.parts.find(p => p.id === id); return n ? JSON.stringify([n.attrs, n.group ? n.group.id : '', (n.fields || []).map(f => f.name + f.type)]) : ''; }
function preview(kind, dsl, q, note) {
  const nA = E.parse(dsl); const oA = ast; const ek = e => e.from + ' ' + e.op + ' ' + e.to + (e.label ? ': ' + e.label : ''); const sk = e => e.from + ' → ' + e.to + ': ' + (e.label || '');
  const on = new Set(names(oA)), nn = new Set(names(nA)); const added = [...nn].filter(x => !on.has(x)), removed = [...on].filter(x => !nn.has(x)), changed = [...nn].filter(x => on.has(x) && attrsOf(oA, x) !== attrsOf(nA, x));
  const oe = new Set((oA.kind === 'sequence' ? oA.seq.filter(e => e.k === 'msg').map(sk) : oA.edges.map(ek))), ne = new Set((nA.kind === 'sequence' ? nA.seq.filter(e => e.k === 'msg').map(sk) : nA.edges.map(ek)));
  const eAdd = [...ne].filter(x => !oe.has(x)), eRem = [...oe].filter(x => !ne.has(x));
  $('#prevH').textContent = kind === 'create' ? 'Preview — new diagram' : 'Preview changes'; const pv = $('#prevSvg'); try { pv.innerHTML = E.render(dsl, { theme: UI_THEMES[themeName()] }).svg.replace(/ width="\d+" height="\d+"/, ''); } catch (e) { pv.textContent = 'Couldn’t render: ' + e.message; }
  const ch = $('#prevCh'); ch.textContent = ''; ch.append(el('div', { className: 'q', style: 'font-size:12px;color:var(--mut);font-weight:600' }, [document.createTextNode('“' + q.slice(0, 160) + (q.length > 160 ? '…' : '') + '”')]));
  if (note) ch.append(el('div', { className: 'hint2', style: 'margin-top:10px', textContent: note }));
  const m = nA.meta; ch.append(el('h4', { textContent: 'DIAGRAM' }), el('div', { textContent: (m.title || 'Untitled') + ' · ' + (m.type || '') + (m.level ? ' · ' + m.level : '') }));
  const lst = (t, arr, cls, sym) => { if (!arr.length) return; ch.append(el('h4', { textContent: t + ' (' + arr.length + ')' })); const ul = el('ul'); arr.slice(0, 40).forEach(x => ul.append(el('li', { className: cls, textContent: sym + ' ' + x }))); if (arr.length > 40) ul.append(el('li', { textContent: '…and ' + (arr.length - 40) + ' more' })); ch.append(ul); };
  if (kind === 'modify') { lst('Added', added, 'add', '+'); lst('Removed', removed, 'rem', '−'); lst('Changed', changed, 'mod', '~'); lst('New connectors', eAdd, 'add', '+'); lst('Removed connectors', eRem, 'rem', '−');
    if (!added.length && !removed.length && !changed.length && !eAdd.length && !eRem.length) ch.append(el('p', { className: 'muted', textContent: 'Only header or layout settings changed.' }));
    if (removed.length) ch.append(el('div', { className: 'hint2', style: 'margin-top:10px;background:#fdecea;color:#8c1d13', textContent: removed.length + ' element' + (removed.length === 1 ? '' : 's') + ' would be removed. Undo can restore them after applying.' })); }
  else ch.append(el('h4', { textContent: 'CONTENTS' }), el('div', { textContent: nn.size + ' elements · ' + ne.size + ' connectors' + (Object.keys(nA.groups).length ? ' · ' + Object.keys(nA.groups).length + ' boundaries' : '') }));
  const li = E.lint(nA).filter(x => x[0] !== 'info'); if (li.length) { ch.append(el('h4', { textContent: 'CHECKS' })); const ul = el('ul'); li.forEach(x => ul.append(el('li', { textContent: x[1] }))); ch.append(ul); }
  const f = $('#prevFoot'); f.textContent = ''; const B = (t, cls, fn) => { const b = el('button', { className: 'btn ' + (cls || ''), textContent: t, type: 'button' }); b.onclick = fn; f.append(b); };
  B('Discard', '', closeModals); B('Copy code', '', () => copy(dsl, 'Diagram code copied'));
  if (kind === 'create') { if (ast.order.length || ast.parts.length) B('Replace current diagram', '', async () => { closeModals(); setDsl(dsl, {}); fit(); toast('Replaced — Undo restores the previous version', 'Undo', undo); });
    B('Open as new diagram', 'acc', async () => { closeModals(); await newDoc(dsl); $('#prompt').value = ''; aiLog(q, 'Created “' + (m.title || 'diagram') + '” with ' + nn.size + ' elements.', [['Review it', () => runReview()], ['Explain it', () => runExplain('Explain this diagram in 5 bullets')]], 'create'); }); }
  else { B('Open as new diagram', '', async () => { closeModals(); await newDoc(dsl, { ov: clone(S.ov), folder: doc.folder }); });
    B('Apply changes', 'acc', () => { closeModals(); setDsl(dsl, S.ov); $('#prompt').value = ''; aiLog(q, `Applied: ${added.length} added, ${removed.length} removed, ${changed.length} changed, ${eAdd.length} new connectors.`, [['Undo', undo]], 'modify'); toast('Changes applied', 'Undo', undo); }); }
  $('#prevM').classList.add('on'); }
$('#prevX').onclick = closeModals;

/* ---------- help centre, how-do-I, tour ---------- */
function setCtx(c) { if (ctxName === c) return; ctxName = c; if ($('#rHelp').classList.contains('on')) renderHelpNow(); }
const CTX_ART = { canvas: 'canvas', node: 'nodes', edge: 'connectors', group: 'boundary', code: 'code', ai: 'ai-generate', export: 'export', diagrams: 'saving', shapes: 'nodes', checks: 'checks', templates: 'templates', home: 'start' };
const artText = a => a.title + ' ' + a.keys + ' ' + a.body.map(b => typeof b === 'string' ? b : b.code).join(' ');
function openHelp() { openRight('rHelp', true); setTimeout(() => { const i = $('#helpQ'); if (i && innerWidth > 760) i.focus(); }, 60); }
function openHelpArticle(id) { openRight('rHelp', true); renderArticle(id); }
function renderHelp() { const box = $('#rHelp'); box.textContent = '';
  const q = el('input', { id: 'helpQ', placeholder: 'How do I…? e.g. connect two boxes', autocomplete: 'off' }); const res = el('div', { id: 'helpRes' });
  box.append(el('div', { className: 'hsearch' }, [el('label', { className: 'srch' }, [icoEl('search'), q]), res]), el('div', { id: 'helpNow' }));
  const lst = el('div', { className: 'hl2' }); lst.append(el('div', { className: 'kind', style: 'padding:6px 8px;font-size:11px;font-weight:600;color:var(--mut)', textContent: 'GUIDE' }));
  H.articles.forEach(a => { const b = el('button', { type: 'button' }, [icoEl(a.id === 'shortcuts' ? 'keyboard' : a.id === 'faq' ? 'message-circle-question' : 'book-open'), el('span', { textContent: a.title })]); b.onclick = () => renderArticle(a.id); lst.append(b); });
  const tr = el('button', { type: 'button' }, [icoEl('route'), el('span', { textContent: 'Take the guided tour' })]); tr.onclick = startTour; lst.append(tr); box.append(lst);
  q.oninput = () => helpSearch(q.value); q.onkeydown = e => { if (e.key === 'Enter') { const f = res.querySelector('button'); if (f) f.click(); } }; renderHelpNow(); }
function renderHelpNow() { const n = $('#helpNow'); if (!n) return; n.textContent = ''; const a = H.articles.find(x => x.id === CTX_ART[ctxName]) || H.articles[0];
  const first = a.body.find(b => typeof b === 'string' && !b.startsWith('##')) || ''; const c = el('div', { className: 'now', role: 'button', tabIndex: 0, style: 'cursor:pointer' }, [el('small', { textContent: 'FOR WHAT YOU’RE DOING' }), el('b', { textContent: a.title }), el('p', { textContent: first.replace(/\*\*/g, '').replace(/^- /, '').slice(0, 200) })]);
  c.onclick = () => renderArticle(a.id); n.append(c); }
function helpSearch(qs) { const res = $('#helpRes'); res.textContent = ''; qs = qs.trim().toLowerCase(); if (!qs) return; const words = qs.split(/\W+/).filter(w => w.length > 1 && !['how', 'do', 'the', 'can', 'what', 'to', 'my', 'is', 'and', 'in', 'of', 'an'].includes(w));
  const sc = t => { t = t.toLowerCase(); return words.reduce((s, w) => s + (t.includes(w) ? 1 : 0) + (t.includes(w + ' ') ? .3 : 0), 0); };
  const hits = H.faq.map(f => ({ t: 'faq', f, s: sc(f[0] + ' ' + f[1]) * 1.4 })).concat(H.articles.map(a => ({ t: 'art', a, s: sc(artText(a)) + sc(a.title + ' ' + a.keys) }))).filter(h => h.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
  hits.forEach(h => { if (h.t === 'faq') { const d = el('div', { className: 'msg', style: 'margin:0' }, [el('div', { className: 'q' }, [el('span', { textContent: h.f[0] })]), el('div', { className: 'a', textContent: h.f[1] })]); const b = el('button', { className: 'btn', textContent: 'More', type: 'button', style: 'margin-top:6px' }); b.onclick = () => renderArticle(h.f[2]); d.append(b); res.append(d); }
    else { const b = el('button', { className: 'btn', type: 'button', style: 'justify-content:flex-start' }, [icoEl('book-open'), el('span', { textContent: h.a.title })]); b.onclick = () => renderArticle(h.a.id); res.append(b); } });
  if (!hits.length) res.append(el('p', { className: 'muted', style: 'margin:0', textContent: 'No guide article matches.' }));
  if (sample) { const b = el('button', { className: 'btn acc', type: 'button' }, [icoEl('sparkles'), el('span', { textContent: 'Ask Claude: “' + qs.slice(0, 40) + '”' })]); b.onclick = () => askHelp(qs); res.append(b); } }
async function askHelp(qs) { const kb = H.articles.map(a => '# ' + a.title + '\n' + a.body.map(b => typeof b === 'string' ? b : b.code).join('\n')).join('\n\n') + '\n# FAQ\n' + H.faq.map(f => 'Q: ' + f[0] + '\nA: ' + f[1]).join('\n');
  const txt = await ask(`You are the in-app help for Diagram Studio. Answer the user's question using ONLY the product documentation below — never invent buttons or features. Give numbered click-by-click steps that refer to visible UI (AI bar, Templates, Shapes panel, canvas ports, floating toolbar, Inspector, File menu via the title, Export, Checks). Under 140 words. If the documentation doesn't cover it, say so and suggest the closest supported approach.
CURRENT SCREEN: ${ctxName}; diagram type ${ast.meta.type}; ${sel.nodes.length} boxes selected; checks: ${E.lint(ast).map(x => x[1]).join('; ') || 'none'}.
DOCUMENTATION:\n${kb}\n\nQUESTION: ${qs}`, 'Looking it up'); if (txt) { const res = $('#helpRes'); if (!res) return; res.prepend(el('div', { className: 'msg', style: 'margin:0' }, [el('div', { className: 'q' }, [icoEl('sparkles', 14), el('span', { textContent: qs })]), fmtAnswer(txt)])); } }
function renderArticle(id) { const a = H.articles.find(x => x.id === id); if (!a) return; const box = $('#rHelp'); box.textContent = ''; const back = el('button', { className: 'btn ghost', type: 'button', style: 'margin:10px 0 0 8px' }, [icoEl('arrow-left'), el('span', { textContent: 'All help' })]); back.onclick = renderHelp;
  const art = el('div', { className: 'art' }, [el('h2', { textContent: a.title })]); let ul = null;
  const rich = (t, tag) => { const n = el(tag); t.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/).forEach(p => { if (/^\*\*.*\*\*$/.test(p)) n.append(el('b', { textContent: p.slice(2, -2) })); else if (/^`.*`$/.test(p)) n.append(el('code', { textContent: p.slice(1, -1) })); else if (/^\*.*\*$/.test(p)) n.append(el('i', { textContent: p.slice(1, -1) })); else n.append(document.createTextNode(p)); }); return n; };
  a.body.forEach(b => { if (typeof b !== 'string') { ul = null; art.append(el('pre', { textContent: b.code })); return; } if (b.startsWith('## ')) { ul = null; art.append(el('h4', { textContent: b.slice(3) })); return; }
    if (b.startsWith('- ')) { if (!ul) { ul = el('ul'); art.append(ul); } ul.append(rich(b.slice(2), 'li')); return; } ul = null; art.append(rich(b, 'p')); });
  if (a.shortcuts) { const t = el('table', { className: 'kt' }); H.keys.forEach(([k, d]) => t.append(el('tr', {}, [el('td', {}, [el('span', { className: 'kbd', textContent: k })]), el('td', { textContent: d })]))); art.append(t); }
  if (a.faq) H.faq.forEach(([q, ans]) => art.append(el('h4', { textContent: q }), el('p', { textContent: ans })));
  if (id === 'start' || id === 'first') { const b = el('button', { className: 'btn acc', type: 'button', textContent: 'Take the guided tour' }); b.onclick = startTour; art.append(b); }
  box.append(back, art); box.scrollTop = 0; }
$('#bHelp').onclick = () => openHelp();
let tourI = 0; const tourSteps = () => H.tour.filter(s => { const t = $(s.sel); if (!t) return false; const r = t.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(t).visibility !== 'hidden'; });
function startTour() { closeModals(); if (innerWidth <= 1100) { /* inspector is a drawer here */ } tourI = 0; $('#tour').classList.add('on'); showTourStep(); }
function endTour() { $('#tour').classList.remove('on'); store.set('ds.toured', true); }
function showTourStep() { const steps = tourSteps(); if (tourI >= steps.length) return endTour(); const s = steps[tourI]; const t = $(s.sel).getBoundingClientRect(); const pad = 6; const hole = $('#tourHole');
  Object.assign(hole.style, { left: (t.left - pad) + 'px', top: (t.top - pad) + 'px', width: (t.width + pad * 2) + 'px', height: (Math.min(t.height, innerHeight - 20) + pad * 2) + 'px' });
  const tip = $('#tourTip'); tip.textContent = ''; const f = el('div', { className: 'f' }, [el('span', { textContent: (tourI + 1) + ' of ' + steps.length })]);
  const sk = el('button', { className: 'btn ghost', textContent: 'Skip', type: 'button' }); sk.onclick = endTour; f.append(sk);
  if (tourI) { const bk = el('button', { className: 'btn', textContent: 'Back', type: 'button' }); bk.onclick = () => { tourI--; showTourStep(); }; f.append(bk); }
  const nx = el('button', { className: 'btn acc', textContent: tourI === steps.length - 1 ? 'Done' : 'Next', type: 'button' }); nx.onclick = () => { tourI++; showTourStep(); }; f.append(nx);
  tip.append(el('b', { textContent: s.title }), el('p', { textContent: s.text }), f); const W = 300, th = tip.offsetHeight || 150;
  let x = t.left, y = t.bottom + 14; if (t.height > innerHeight * .5) { x = t.left + 24; y = t.top + 24; } if (y + th > innerHeight - 10) y = Math.max(10, t.top - th - 14); x = Math.max(10, Math.min(innerWidth - W - 10, x));
  tip.style.left = x + 'px'; tip.style.top = y + 'px'; nx.focus(); }

/* ---------- command palette ---------- */
function commands() { const c = [
  ['New diagram', 'N', openStart, 'file-plus'], ['Templates', 'T', openGallery, 'layout-grid'], ['Save now', K('S'), () => saveNow(true), 'save'], ['Save as…', K('⇧S'), saveAs, 'save-all'], ['Duplicate diagram', '', () => duplicateDoc(), 'copy'],
  ['Rename diagram', '', renameDoc, 'pencil'], ['Move to folder', '', moveFolder, 'folder'], ['Import code file', '', importFile, 'upload'], ['Download code', '', () => savefile(fname('.txt'), S.dsl), 'download'],
  ['Export PNG', '', () => EXP[0][3](), 'image'], ['Export SVG', '', () => EXP[1][3](), 'file-image'], ['Export draw.io (Lucid / Visio)', '', () => EXP[2][3](), 'pencil-ruler'], ['Export Mermaid', '', () => EXP[4][3](), 'code'],
  ['AI: create a diagram', '', () => { setAiMode('create'); $('#prompt').focus(); }, 'sparkles'], ['AI: modify this diagram', '', () => { setAiMode('modify'); $('#prompt').focus(); }, 'wand-sparkles'],
  ['AI: review this diagram', '', () => runReview(), 'scan-search'], ['AI: explain data flow', '', () => runExplain('Explain how data moves through this architecture'), 'message-circle-question'],
  ['Add a box', 'B', () => addNode(), 'square-plus'], ['Select all', K('A'), selectAll, 'square-dashed-mouse-pointer'], ['Zoom to fit', 'F', fit, 'maximize'], ['Reset layout (auto-arrange)', '', resetLayout, 'layout-template'],
  ['Toggle grid and snapping', '', () => $('#bGrid').click(), 'grid-3x3'], ['Toggle curved connectors', '', () => $('#bCurve').click(), 'git-commit-horizontal'], ['Change flow direction', '', () => $('#bDir').click(), 'arrow-right'],
  ['Canvas view', '1', () => setView('canvas'), 'square-dashed-mouse-pointer'], ['Split view', '2', () => setView('split'), 'columns-2'], ['Code view', '3', () => setView('code'), 'code-xml'],
  ['Open shapes library', '', () => { if (view === 'canvas') setView('split'); showTab('tShapes'); }, 'shapes'], ['My diagrams', '', () => { if (view === 'canvas') setView('split'); showTab('tDocs'); }, 'folder-open'], ['Validation checks', '', () => { if (view === 'canvas') setView('split'); showTab('tChecks'); }, 'list-checks'],
  ['Help', '?', () => openHelp(), 'circle-help'], ['Keyboard shortcuts', '', () => openHelpArticle('shortcuts'), 'keyboard'], ['Guided tour', '', startTour, 'route'],
  ...STATUSES.map(s => ['Set status: ' + s, '', () => setStatus(s), 'circle-check'])].map(([t, sc, run, i]) => ({ t, sc, run, i, g: 'Commands' }));
  Store.all().slice(0, 50).forEach(r => c.push({ t: r.name, sc: r.status, run: () => openDoc(r.id), i: 'shapes', g: 'Diagrams' }));
  T.forEach(t => c.push({ t: t.name, sc: t.cat, run: async () => { await newDoc(t.dsl); }, i: 'layout-grid', g: 'Templates' }));
  H.articles.forEach(a => c.push({ t: a.title, sc: 'Help', run: () => openHelpArticle(a.id), i: 'book-open', g: 'Help' })); return c; }
let cmdK = 0, cmdList = [];
function openCmd() { $('#cmdM').classList.add('on'); const q = $('#cmdQ'); q.value = ''; drawCmd(); setTimeout(() => q.focus(), 20); }
function drawCmd() { const q = $('#cmdQ').value.trim().toLowerCase(); const all = commands(); cmdList = (q ? all.filter(c => (c.t + ' ' + c.g + ' ' + c.sc).toLowerCase().includes(q)) : all.filter(c => c.g !== 'Templates' && c.g !== 'Help')).slice(0, 60); cmdK = 0; const L2 = $('#cmdL'); L2.textContent = ''; let g = '';
  cmdList.forEach((c, i) => { if (c.g !== g) { g = c.g; L2.append(el('div', { className: 'hd', style: 'font-size:11px;font-weight:600;color:var(--mut);padding:8px 10px 4px', textContent: g.toUpperCase() })); }
    const b = el('button', { type: 'button', className: i === cmdK ? 'k' : '' }); b.append(icoEl(c.i), el('span', { textContent: c.t })); if (c.sc) b.append(el('span', { className: 'sc', textContent: c.sc })); b.onclick = () => { $('#cmdM').classList.remove('on'); c.run(); }; L2.append(b); });
  $('#cmdL').classList.add('menu'); $('#cmdL').style.cssText = 'display:block;position:static;box-shadow:none;border:0;max-height:52vh'; if (!cmdList.length) L2.append(el('div', { className: 'empty', textContent: 'No matches' })); }
$('#cmdQ').oninput = drawCmd; $('#cmdQ').onkeydown = e => { const bs = $$('#cmdL button'); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cmdK = (cmdK + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('k', i === cmdK)); bs[cmdK] && bs[cmdK].scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'Enter') { e.preventDefault(); bs[cmdK] && bs[cmdK].click(); } if (e.key === 'Escape') $('#cmdM').classList.remove('on'); };
$('#bCmd').onclick = openCmd;

/* ---------- right panel ---------- */
function openRight(tab, force) { if (innerWidth <= 1100) document.body.classList.add('ropen'); else document.body.classList.remove('rclosed'); showTab(tab); }
$('#bRClose').onclick = () => { if (innerWidth <= 1100) document.body.classList.remove('ropen'); else { document.body.classList.add('rclosed'); setTimeout(fit, 220); } };

/* ---------- toolbar ---------- */
function syncTools() { [['tSelect', 'select'], ['tHand', 'hand'], ['tConnect', 'connect']].forEach(([id, t]) => $('#' + id).setAttribute('aria-pressed', String(tool === t))); cv.classList.toggle('t-hand', tool === 'hand'); cv.classList.toggle('t-connect', tool === 'connect'); }
$('#tSelect').onclick = () => { tool = 'select'; syncTools(); }; $('#tHand').onclick = () => { tool = 'hand'; syncTools(); }; $('#tConnect').onclick = () => { tool = tool === 'connect' ? 'select' : 'connect'; syncTools(); if (tool === 'connect') toast('Connect: drag from one box to another'); };
$('#zIn').onclick = () => zoomAt(1.2, cv.clientWidth / 2, cv.clientHeight / 2); $('#zOut').onclick = () => zoomAt(1 / 1.2, cv.clientWidth / 2, cv.clientHeight / 2); $('#zFit').onclick = fit;
$('#zoomLbl').onclick = () => zoomAt(1 / zoom, cv.clientWidth / 2, cv.clientHeight / 2);
$('#bUndo').onclick = undo; $('#bRedo').onclick = redo; $('#bAdd').onclick = () => addNode();
const DIRS = ['right', 'down', 'left', 'up'];
function syncBar() { if (!ast) return; const d = (ast.meta.direction || 'right').toLowerCase(); $('#bDir').innerHTML = ico('arrow-' + (DIRS.includes(d) ? d : 'right')); $('#bGrid').setAttribute('aria-pressed', String(grid)); $('#bCurve').setAttribute('aria-pressed', String(/curv/i.test(ast.meta.edges || ''))); $('#bMini').setAttribute('aria-pressed', String(!document.body.classList.contains('nomini'))); }
$('#bDir').onclick = () => { const d = (ast.meta.direction || 'right').toLowerCase(); pushHist(); S.ov = {}; setDsl(setMeta(S.dsl, 'direction', DIRS[(DIRS.indexOf(d) + 1) % 4]), {}, true); setTimeout(fit, 30); };
$('#bCurve').onclick = () => setDsl(setMeta(S.dsl, 'edges', /curv/i.test(ast.meta.edges || '') ? null : 'curved'));
$('#bGrid').onclick = () => { grid = !grid; store.set('ds.grid', grid); syncBar(); paint(); toast(grid ? 'Grid on — boxes snap to 10 px' : 'Grid off'); };
$('#bRelayout').onclick = resetLayout;
if (store.get('ds.nomini', false)) document.body.classList.add('nomini');
$('#bMini').onclick = () => { document.body.classList.toggle('nomini'); store.set('ds.nomini', document.body.classList.contains('nomini')); syncBar(); };
$$('#cvEmpty [data-e]').forEach(b => b.onclick = () => { const k = b.dataset.e; if (k === 'ai') { setAiMode('create'); $('#prompt').focus(); } if (k === 'tpl') openGallery(); if (k === 'shape') { if (view === 'canvas') setView('split'); showTab('tShapes'); $('#shapeQ').focus(); } if (k === 'code') { if (view === 'canvas') setView('split'); showTab('tCode'); code.focus(); } });

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  const t = document.activeElement; const inField = t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable); const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
  if (mod && k === 's') { e.preventDefault(); e.shiftKey ? saveAs() : saveNow(true).then(ok => ok && toast(Store.mode === 'cloud' ? 'Saved to your account' : 'Saved in this browser')); return; }
  if (mod && k === 'k') { e.preventDefault(); openCmd(); return; }
  if (e.key === 'Escape') { if ($('#tour').classList.contains('on')) return endTour(); if ($$('.modal.on').length) return closeModals(); closeMenus(); if (tool !== 'select') { tool = 'select'; syncTools(); } if (!inField && (sel.nodes.length || sel.edge != null || sel.group)) select({}); return; }
  if (inField) return;
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'a') { e.preventDefault(); selectAll(); return; } if (mod && k === 'c') { if (copySel()) e.preventDefault(); return; } if (mod && k === 'v') { if (clip) { e.preventDefault(); paste(); } return; }
  if (mod && k === 'd') { e.preventDefault(); duplicateSel(); return; } if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? (sel.group && ungroup(sel.group)) : groupSel(); return; }
  if (mod) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && (sel.nodes.length || sel.edge != null || sel.group)) { e.preventDefault(); deleteSel(); return; }
  if ((e.key === 'Enter' || e.key === 'F2') && sel.nodes.length === 1) { e.preventDefault(); startInline(sel.nodes[0]); return; }
  if (e.key.startsWith('Arrow') && sel.nodes.length) { e.preventDefault(); const s = e.shiftKey ? 10 : 1; moveSel(e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0, e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0); clearTimeout(window._nud); window._nud = setTimeout(() => { renderCtxbar(); }, 300); return; }
  if (e.key === ' ' && !spaceDown) { spaceDown = true; cv.classList.add('panning'); e.preventDefault(); return; }
  const map = { f: fit, '0': () => zoomAt(1 / zoom, cv.clientWidth / 2, cv.clientHeight / 2), '=': () => zoomAt(1.2, cv.clientWidth / 2, cv.clientHeight / 2), '+': () => zoomAt(1.2, cv.clientWidth / 2, cv.clientHeight / 2), '-': () => zoomAt(1 / 1.2, cv.clientWidth / 2, cv.clientHeight / 2),
    v: () => { tool = 'select'; syncTools(); }, h: () => { tool = 'hand'; syncTools(); }, b: () => addNode(), n: openStart, t: openGallery, '?': () => openHelpArticle('shortcuts'), '1': () => setView('canvas'), '2': () => setView('split'), '3': () => setView('code') };
  if (map[e.key]) { e.preventDefault(); map[e.key](); } });
document.addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; cv.classList.remove('panning'); } });

/* ---------- boot ---------- */
setView(view); setAiMode('create'); syncTools(); renderShapes();
const work = store.get('ds.work', null), legacy = store.get('ds.doc', null);
/* a diagram handed over by Claude (the diagram-architect skill writes it into #ds-seed before publishing) */
const seedEl = document.getElementById('ds-seed'); const seed = seedEl ? seedEl.textContent.replace(/^[\s\S]*?=== SEED START ===/, '').replace(/=== SEED END ===[\s\S]*$/, '').replace(/\\u003c/gi, '<').trim() : '';
const seedHash = seed ? String(seed.length) + ':' + [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) : '';
if (seed && store.get('ds.seed', '') !== seedHash) { store.set('ds.seed', seedHash); store.set('ds.toured', true);
  if (work && work.S && work.dirty) { loadIntoEditor(Object.assign({}, work.doc, { dsl: work.S.dsl, ov: work.S.ov })); dirty = true; ver = 1; saveNow(); }
  newDoc(seed.endsWith('\n') ? seed : seed + '\n').then(() => { toast('Opened the diagram Claude designed — edit, ask AI for changes, or export'); setTimeout(fit, 60); }); }
else if (work && work.S) { loadIntoEditor(Object.assign({}, work.doc, { dsl: work.S.dsl, ov: work.S.ov })); if (work.dirty) { dirty = true; ver = 1; setSave('unsaved'); toast('Recovered your latest changes', 'Save now', () => saveNow(true)); if (autosave) saveNow(); } }
else if (legacy && legacy.dsl) { loadIntoEditor({ dsl: legacy.dsl, ov: legacy.ov || {} }); dirty = true; ver = 1; saveNow(); store.del('ds.doc'); }
else { loadIntoEditor({ dsl: (T.find(t => t.id === 'salesforce-l1') || T[0]).dsl }); setSave('none'); setTimeout(() => { openStart(); }, 300); }
if (document.fonts) document.fonts.ready.then(() => { mc.clear(); relayout(); fit(); });
new MutationObserver(() => { paint(); renderShapes(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => paint());
addEventListener('resize', () => { clearTimeout(window._rz); window._rz = setTimeout(() => { fit(); placeCtxbar(); }, 120); });
if (window.claude && window.claude.use) {
  window.claude.use('sample').then(s => { sample = s; if (!s) $('#aiState').textContent = 'Templates only'; }).catch(() => {});
  window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
  initCloud();
} else { $('#aiState').textContent = 'Templates only'; Store.note = 'Account storage isn’t available in this view.'; }
renderDocs();
}
