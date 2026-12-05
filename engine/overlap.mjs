#!/usr/bin/env node
/**
 * Overlap check: text that is meant to be read must never sit on other text, or under another element.
 *
 *   node engine/overlap.mjs projects/<name> [--format 9x16] [--step 0.1] [--min 0.3] [--from 0] [--to <sec>]
 *
 * Steps through the film (render mode, every --step s) and, on each frame, for every visible text run on the stage:
 *   - text on text: two text runs from different text blocks whose boxes overlap by more than a quarter of the
 *     smaller one, both visible (not clipped, not faded below 35%);
 *   - covered text: a text run whose points are painted over by another element (a card, a photo, a phone, a band).
 * Problems that last at least --min seconds are printed as time ranges; brief overlaps during a transition are
 * left out. Exit code 2 when anything is found. Text inside iframes is not scanned.
 * Things meant to sit on top (a dropdown, the cursor, a wipe, a word's motion trail) carry `data-overlay`.
 * Why: a corner clock sat on a caption and a label overlapped the line below it, and no one looked (studio/storytelling.md
 * › Continuity: nothing collides).
 */
import { serve, args, projectDir, urlPath, launch, openComp } from './lib/common.mjs';

const a = args();
const dir = projectDir(a._[0]);
const step = +a.step || 0.1, minDur = +(a.min ?? 0.3);
const server = await serve();
const browser = await launch();
const { page, comp } = await openComp(browser, `http://127.0.0.1:${server.address().port}${urlPath(dir)}`, { format: a.format });
const from = +a.from || 0, to = Math.min(+a.to || comp.duration, comp.duration);

const SCAN = () => {
  const stage = document.querySelector('#stage'), sr = stage.getBoundingClientRect();
  const cs = (e) => getComputedStyle(e);
  const shown = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const s = cs(e); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= +s.opacity; } return o; };
  const blockOf = (el) => { for (let e = el; e && e !== stage; e = e.parentElement) { const d = cs(e).display; if (['block', 'flex', 'grid', 'list-item', 'table'].includes(d)) return e; } return stage; };
  const name = (e) => { if (!e) return '?'; const id = e.id ? '#' + e.id : ''; const c = typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''; return (id || c) ? `${e.tagName.toLowerCase()}${id}${c}` : e.tagName.toLowerCase(); };
  const paints = (e) => { const s = cs(e); if (['IMG', 'SVG', 'CANVAS', 'IFRAME', 'VIDEO'].includes(e.tagName.toUpperCase())) return true;
    const m = s.backgroundColor.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(',').map(Number); if ((p.length > 3 ? p[3] : 1) > 0.25) return true; }
    return s.backgroundImage !== 'none'; };
  window.__oid = window.__oid || new WeakMap(); let nid = window.__oidN || 0;
  const oid = (e) => { if (!window.__oid.has(e)) window.__oid.set(e, ++nid); window.__oidN = nid; return window.__oid.get(e); };
  // intended overlays (a dropdown, the cursor) may sit on top of things: mark them data-overlay
  const overlay = (e) => !!(e && e.closest && e.closest('[data-overlay], [data-menu], .cur'));
  const runs = [];
  const w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, el = n.parentElement;
    if (!n.textContent.trim() || shown(el) < 0.35) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const r = rg.getBoundingClientRect();
    const ih = r.height * 0.18;
    const x0 = Math.max(r.left, sr.left), y0 = Math.max(r.top + ih, sr.top), x1 = Math.min(r.right, sr.right), y1 = Math.min(r.bottom - ih, sr.bottom);
    if (x1 - x0 < 4 || y1 - y0 < 4) continue;
    // visible at all? (clipped text, or text hidden by a mask/clip-path, isn't hit-testable at its centre)
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, at = document.elementsFromPoint(cx, cy);
    if (!at.some((e) => e === el || el.contains(e))) continue;
    runs.push({ el, id: oid(el), block: blockOf(el), x0, y0, x1, y1, text: n.textContent.trim().slice(0, 32) });
  }
  const out = [];
  // text on text
  for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
    const A = runs[i], B = runs[j];
    if (A.block === B.block || A.block.contains(B.block) || B.block.contains(A.block) || overlay(A.el) || overlay(B.el)) continue;
    const ix = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), iy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
    if (ix <= 0 || iy <= 0) continue;
    const minA = Math.min((A.x1 - A.x0) * (A.y1 - A.y0), (B.x1 - B.x0) * (B.y1 - B.y0));
    if (ix * iy > 0.25 * minA) out.push({ kind: 'text on text', a: `"${A.text}" (${name(A.block)})`, b: `"${B.text}" (${name(B.block)})`, key: `t|${Math.min(A.id, B.id)}|${Math.max(A.id, B.id)}` });
  }
  // covered text: sample three points along the run; covered when 2 of 3 are painted over by something else
  for (const R of runs) {
    let hit = 0, by = null;
    for (const fx of [0.2, 0.5, 0.8]) {
      const x = R.x0 + (R.x1 - R.x0) * fx, y = (R.y0 + R.y1) / 2;
      for (const e of document.elementsFromPoint(x, y)) {
        if (e === R.el || R.el.contains(e) || e.contains(R.el)) break;            // reached the text itself (or what's behind it)
        if (shown(e) < 0.1 || overlay(e) || (R.el.parentElement && R.el.parentElement.contains(e))) continue;   // invisible, an intended overlay, or the text's own decoration (a flap's seam)
        if (paints(e)) { hit++; by = e; break; }
      }
    }
    if (hit >= 2 && !overlay(R.el)) out.push({ kind: 'covered', a: `"${R.text}" (${name(R.block)})`, b: name(by), key: `c|${R.id}|${name(by)}` });
  }
  return out;
};

const seen = new Map();
for (let t = from; t < to - 1e-6; t += step) {
  await page.evaluate((x) => window.__seek(x), +t.toFixed(3));
  for (const o of await page.evaluate(SCAN)) {
    const s = seen.get(o.key) || { ...o, times: [] };
    s.times.push(+t.toFixed(2)); seen.set(o.key, s);
  }
}
const found = [];
for (const s of seen.values()) {
  // contiguous ranges
  const ranges = []; let r0 = null, prev = null;
  for (const t of s.times) { if (r0 === null) r0 = t; else if (t - prev > step * 1.5) { ranges.push([r0, prev]); r0 = t; } prev = t; }
  if (r0 !== null) ranges.push([r0, prev]);
  for (const [x, y] of ranges) if (y - x + step >= minDur) found.push({ ...s, x, y });
}
found.sort((p, q) => p.x - q.x);
for (const f of found) console.log(`  ✖ ${f.x.toFixed(1)}–${(f.y + step).toFixed(1)}s  ${f.kind}: ${f.a}  ${f.kind === 'covered' ? 'under' : '×'}  ${f.b}`);
console.log(found.length ? `${found.length} overlap(s) lasting ≥ ${minDur}s` : `✔ no readable text overlaps or is covered for ≥ ${minDur}s`);
await browser.close(); server.close();
process.exit(found.length ? 2 : 0);
