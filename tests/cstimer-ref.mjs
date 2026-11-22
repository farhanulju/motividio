// The independent reference for tests/puzzles.test.mjs: csTimer draws the flat net of a scrambled puzzle, and our
// simulator must show the same colours. csTimer is GPL-3.0, so it is not a dependency of this repo: it is found in the
// CubeNation Arena scramble service checkout (cubenation-arena-scramble-svc, `npm ci` there) or via CSTIMER_MODULE.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CANDIDATES = [
  process.env.CSTIMER_MODULE,
  'C:/Code/CubeNation Workspace/cubenation-arena-scramble-svc/node_modules/cstimer_module',
  path.resolve(import.meta.dirname, '../../CubeNation Workspace/cubenation-arena-scramble-svc/node_modules/cstimer_module'),
  path.resolve(import.meta.dirname, '../node_modules/cstimer_module'),
].filter(Boolean);

export function loadCstimer() {
  for (const c of CANDIDATES) if (fs.existsSync(path.join(c, 'cstimer_module.js'))) return require(path.join(c, 'cstimer_module.js'));
  return null;
}

/** csTimer colour (hex in its SVG) → our face tag, per puzzle (csTimer's default schemes, face order from its source) */
export const CSTIMER_FACES = {
  nnn: { '#fff': 'U', '#f00': 'R', '#0d0': 'F', '#ff0': 'D', '#fa0': 'L', '#00f': 'B' },
  pyram: { '#00ff00': 'F', '#ff0000': 'L', '#0000ff': 'R', '#ffff00': 'D' },
  skewb: { '#ffffff': 'U', '#0000ff': 'B', '#ff0000': 'R', '#ffff00': 'D', '#00ff00': 'F', '#ff8800': 'L' },
  minx: { '#ffffff': 'U', '#006600': 'F', '#dd0000': 'R', '#0000bb': 'BR', '#ffcc00': 'BL', '#8811ff': 'L', '#999999': 'D', '#77ee00': 'B', '#ff8833': 'DBL', '#88ddff': 'DL', '#ffffbb': 'DR', '#ff99ff': 'DBR' },
  fto: { '#ffffff': 'U', '#ff0000': 'R', '#880088': 'L', '#00dd00': 'F', '#ffff00': 'D', '#ffaa00': 'BL', '#bbbbbb': 'BR', '#0000ff': 'B' },
};

/** polygons of a csTimer SVG in drawing order: [{ fill, pts: [[x,y]…] }] */
export function polygons(svg) {
  const out = [];
  svg.replace(/<polygon points="([^"]+)" style="fill:(#[0-9a-fA-F]+)/g, (s, pts, fill) => {
    out.push({ fill: fill.toLowerCase(), pts: pts.trim().split(/\s+/).map((p) => p.split(',').map(Number)) });
    return s;
  });
  return out;
}

/**
 * Compare our simulator with csTimer's nets without knowing csTimer's layout: across the solved state and every
 * scramble, the colour history of each csTimer sticker must equal the colour history of one of our sticker places
 * (as multisets). A wrong move direction, layer or axis breaks the histories. → { mismatched, total }
 */
export function crossCheck(P, cstimer, type, scrambles, faceMap, toOurs = (s) => s) {
  const theirs = [polygons(cstimer.getImage('', type)).map((p) => faceMap[p.fill])];
  const ours = [P.facelets(P.simulate([]))];
  for (const s of scrambles) {
    theirs.push(polygons(cstimer.getImage(s, type)).map((p) => faceMap[p.fill]));
    ours.push(P.facelets(P.simulate(P.parse(toOurs(s)))));
  }
  const sig = (rows, i) => rows.map((r) => r[i]).join(',');
  const bag = new Map();
  for (let j = 0; j < ours[0].length; j++) { const k = sig(ours, j); bag.set(k, (bag.get(k) || 0) + 1); }
  let mismatched = 0;
  for (let i = 0; i < theirs[0].length; i++) {
    const k = sig(theirs, i);
    if (bag.get(k)) bag.set(k, bag.get(k) - 1); else mismatched++;
  }
  return { mismatched, total: theirs[0].length };
}

// ---------- Square-1: compare the order of pieces around each layer ----------
const SQ1_FACES = { '#ff0': 'U', '#f80': 'R', '#0f0': 'F', '#fff': 'D', '#f00': 'L', '#00f': 'B' };
/** csTimer's Square-1 net → { top: [12 slot keys or null], bottom: [12], midFlipped } (a key = the piece's colours) */
export function sq1Theirs(cstimer, scramble) {
  const polys = polygons(cstimer.getImage(scramble, 'sqrs')).map((p) => SQ1_FACES[p.fill]);
  const midFlipped = polys[1] !== 'L';
  let i = 4; const slots = Array(24).fill(null);
  // after the 4 middle strips: per slot, an edge draws [side, top], a corner [side, side, top] and fills two slots
  // csTimer tells them apart by its piece id; we tell by the colours: a corner's two sides differ from its top/bottom
  let p = 0;
  while (p < 24) {
    const a = polys[i], b = polys[i + 1], c = polys[i + 2];
    const corner = c !== undefined && !['U', 'D'].includes(b);
    if (corner) { slots[p] = [a, b, c].sort().join(''); i += 3; p += 2; } else { slots[p] = [a, b].sort().join(''); i += 2; p += 1; }
    if (p === 13) slots[12] = '?'; // csTimer's loop steps over the bottom's first slot after a corner at top slot 11
  }
  // csTimer's net has one glitch: a corner across its slot 11 | 0 seam is drawn twice (at 11 and again as if it started
  // at 0), which hides the piece at slot 1. There we know slot 0 starts nothing and slot 1 is not shown: '?' (any).
  const layer = (s) => {
    s = s.slice();
    if (s[11] && s[11] !== '?' && s[0] === s[11]) { s[0] = null; s[1] = '?'; }
    return s;
  };
  return { top: layer(slots.slice(0, 12)), bottom: layer(slots.slice(12)), midFlipped };
}
/** do two slot lists agree, '?' (a slot csTimer's net does not show) matching anything */
export const sq1Same = (a, b) => a.length === b.length && a.every((x, i) => x === '?' || b[i] === '?' || x === b[i]);
// csTimer colours its Square-1 a quarter turn round from ours (its green F is our R side): the same puzzle, other stickers.
// Our face letter → the csTimer letter at the same place.
const SQ1_RELABEL = { R: 'F', F: 'L', L: 'B', B: 'R', U: 'U', D: 'D' };
/** our Square-1 state → the same shape of answer, in our own angle frame: { top/bottom: [{ key, az, width }] } */
export function sq1Ours(P, M, st) {
  const out = { top: [], bottom: [], midFlipped: false };
  P.pieces.forEach((pc, i) => {
    const c = M.mv(st.R[i], pc.c);
    const key = pc.stickers.map((s) => SQ1_RELABEL[s.face]).sort().join('');
    if (Math.abs(c[1]) < 0.34) { // middle: is the right half turned over?
      if (pc.stickers.some((s) => s.face === 'R')) out.midFlipped = M.mv(st.R[i], [0, 1, 0])[1] < 0;
      return;
    }
    const az = (Math.atan2(-c[2], c[0]) * 180) / Math.PI;
    const width = pc.stickers.length === 3 ? 2 : 1;
    (c[1] > 0 ? out.top : out.bottom).push({ key, az, width });
  });
  return out;
}
/** lay our pieces into 12 slots counted from azimuth a0 in direction s (±1, 30° each) */
export function sq1Slots(list, a0, s) {
  const slots = Array(12).fill(null);
  for (const p of list) {
    const centre = (s * (p.az - a0)) / 30, start = Math.round(centre - p.width / 2);
    slots[((start % 12) + 12) % 12] = p.key;
  }
  return slots;
}

// ---------- Clock: dial hours as csTimer draws them ----------
/** → [{ cx, cy, fill, hour }] for the 18 dials in drawing order */
export function clockTheirs(cstimer, scramble) {
  const svg = cstimer.getImage(scramble, 'clkwca');
  const out = [];
  svg.replace(/<circle cx="([\d.]+)" cy="([\d.]+)" r="27" style="fill:(#[0-9a-f]+)" \/><path d="M[\d.e-]+ [\d.e-]+ Q[\d.e-]+ [\d.e-]+,([\d.e-]+) ([\d.e-]+)/g, (s, cx, cy, fill, tx, ty) => {
    const ang = (Math.atan2(+tx - +cx, -(+ty - +cy)) * 180) / Math.PI;
    out.push({ cx: +cx, cy: +cy, fill, hour: ((Math.round(ang / 30) % 12) + 12) % 12 });
    return s;
  });
  return out;
}
