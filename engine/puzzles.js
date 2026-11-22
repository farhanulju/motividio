/*
 * Motividio Puzzles — pure models of every WCA puzzle (plus FTO), no rendering.
 * Classic script: in a page it sets window.Puzzles (load before engine/puzzle3d.js); in Node,
 * engine/lib/puzzle-sim.mjs loads it.
 *
 *   const P = Puzzles.make('444');            // '222'…'777', 'pyram', 'skewb', 'minx', 'sq1', 'fto' ('clock': see below)
 *   const moves = P.parse("Rw U2 3Fw' x");     // the puzzle's own notation; throws on an unknown move
 *   const st = P.simulate(moves, 2.5);         // k = moves done (float: 2.5 = halfway through the 3rd move)
 *   st.R[i]                                    // piece i's rotation (3×3 row-major) — every turn is a rotation about the centre
 *   P.invert(moves)                            // the moves that undo them
 *   P.solved(st)                               // every sticker where it started (whole-puzzle turns do not count on N×N)
 *   P.facelets(st)                             // the colour now showing at every home sticker place (the flat net)
 *
 * How it works: each puzzle is its solid (cube, tetrahedron, dodecahedron, octahedron) cut by its real cut
 * planes, so every piece is a convex cell, a sticker is a cell face on the solid's surface, and a move turns
 * the cells on one side of a plane about that plane's normal. A layer is chosen from each piece's CURRENT
 * position, so a move acts on whatever sits in that place, exactly as on the real puzzle. Square-1 refuses a
 * `/` that a piece straddles (its shape cannot make it).
 *
 * Coordinates: x right, y up, z toward the viewer (same as engine/cube.js). Clockwise means clockwise
 * looking at the face (or corner) from outside. Conventions match csTimer / WCA scrambles; tests/puzzles.test.mjs
 * cross-checks real scrambles against csTimer's own nets.
 *
 * Clock: Puzzles.make('clock') is a different model (dials and pins, no cells): see the clock section below.
 */
(function (root) {
  'use strict';

  // ---------- vectors and 3×3 matrices (row-major) ----------
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const unit = (a) => scl(a, 1 / len(a));
  const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const mul = (A, B) => {
    const o = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
    return o;
  };
  const mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
  /** rotation by angle a (radians, right-handed: counter-clockwise looking down the axis toward the origin) about unit axis n */
  function rotAxis(n, a) {
    const [x, y, z] = n, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
    return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
  }
  /** re-orthonormalise (rows) so long float sequences of 72° turns never drift */
  function ortho(A) {
    const r0 = unit([A[0], A[1], A[2]]);
    let r1 = [A[3], A[4], A[5]]; r1 = unit(sub(r1, scl(r0, dot(r0, r1))));
    const r2 = cross(r0, r1);
    const o = [...r0, ...r1, ...r2];
    return o.map((v) => (Math.abs(v - Math.round(v)) < 1e-12 ? Math.round(v) : v));
  }
  const EPS = 1e-9;

  // ---------- convex polyhedra ----------
  // poly = { faces: [{ v: [[x,y,z]…] counter-clockwise seen from outside, n: unit outward normal, tag }] }
  function box(h) {
    const P = (x, y, z) => [x * h, y * h, z * h];
    const F = (n, vs, tag = 'bound') => ({ n, v: vs, tag });
    return {
      faces: [
        F([1, 0, 0], [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)]),
        F([-1, 0, 0], [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)]),
        F([0, 1, 0], [P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1)]),
        F([0, -1, 0], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)]),
        F([0, 0, 1], [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)]),
        F([0, 0, -1], [P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1)]),
      ],
    };
  }
  /** keep the part with dot(p, n) <= d; the new cap face (normal n) gets `tag`. → poly or null if nothing (or a sliver) is left */
  function clip(poly, n, d, tag) {
    const faces = [], cap = [];
    const pushCap = (p) => { if (!cap.some((q) => len(sub(p, q)) < 1e-7)) cap.push(p); };
    for (const f of poly.faces) {
      const s = f.v.map((p) => dot(p, n) - d);
      if (s.every((x) => x <= 1e-9)) {
        if (s.every((x) => x >= -1e-9)) { if (dot(f.n, n) > 0) { faces.push(f); } continue; } // coplanar: keep only an outward one
        faces.push(f); f.v.forEach((p, i) => { if (Math.abs(s[i]) <= 1e-9) pushCap(p); });
        continue;
      }
      if (s.every((x) => x >= -1e-9)) { f.v.forEach((p, i) => { if (Math.abs(s[i]) <= 1e-9) pushCap(p); }); continue; }
      const out = [];
      for (let i = 0; i < f.v.length; i++) {
        const a = f.v[i], b = f.v[(i + 1) % f.v.length], sa = s[i], sb = s[(i + 1) % f.v.length];
        if (sa <= 1e-9) out.push(a);
        if (Math.abs(sa) <= 1e-9) pushCap(a);
        if ((sa < -1e-9 && sb > 1e-9) || (sa > 1e-9 && sb < -1e-9)) {
          const p = add(a, scl(sub(b, a), sa / (sa - sb)));
          out.push(p); pushCap(p);
        }
      }
      const clean = out.filter((p, i) => len(sub(p, out[(i + 1) % out.length])) > 1e-9);
      if (clean.length >= 3) faces.push({ n: f.n, v: clean, tag: f.tag });
    }
    if (faces.length < 3) return null;
    if (cap.length >= 3) {
      const c = scl(cap.reduce(add, [0, 0, 0]), 1 / cap.length);
      const u = unit(Math.abs(n[0]) < 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), w = cross(n, u);
      cap.sort((p, q) => Math.atan2(dot(sub(p, c), w), dot(sub(p, c), u)) - Math.atan2(dot(sub(q, c), w), dot(sub(q, c), u)));
      faces.push({ n: unit(n), v: cap, tag });
    }
    const out = { faces };
    return volume(out) > 1e-7 ? out : null;
  }
  const area = (vs, n) => { let s = [0, 0, 0]; for (let i = 0; i < vs.length; i++) s = add(s, cross(vs[i], vs[(i + 1) % vs.length])); return dot(s, n) / 2; };
  function volume(poly) { return poly.faces.reduce((s, f) => s + area(f.v, f.n) * dot(f.v[0], f.n), 0) / 3; }
  function centroid(poly) {
    const vs = []; for (const f of poly.faces) for (const p of f.v) if (!vs.some((q) => len(sub(p, q)) < 1e-7)) vs.push(p);
    return scl(vs.reduce(add, [0, 0, 0]), 1 / vs.length);
  }
  const faceCentre = (vs) => scl(vs.reduce(add, [0, 0, 0]), 1 / vs.length);
  /** a solid from its face planes [{ n, d, tag }] */
  function solid(planes) {
    let p = box(10);
    for (const f of planes) p = clip(p, unit(f.n), f.d, f.tag);
    return p;
  }
  /** cut every cell of `cells` by each plane (n, d) */
  function cutAll(cells, planes) {
    for (const { n, d } of planes) {
      const nu = unit(n), next = [];
      for (const c of cells) {
        const a = clip(c, nu, d, 'cut'), b = clip(c, scl(nu, -1), -d, 'cut');
        if (a) next.push(a); if (b) next.push(b);
      }
      cells = next;
    }
    return cells;
  }

  // ---------- generic plane-cut puzzle ----------
  /**
   * def: { id, name, colors: {tag: css}, cells: [poly], tokens(str) → [tok], move(tok) → { parts: [{ axis, lo, hi, angle }] },
   *        invertTok(tok), check?(state, move) }
   * A move part turns the pieces whose CURRENT centroid c has lo < dot(c, axis) < hi by `angle` (radians) about axis;
   * all parts of one move use the positions before it (Square-1 turns its top and bottom together).
   */
  function build(def) {
    const pieces = def.cells.map((poly, i) => {
      const c = centroid(poly);
      const stickers = poly.faces.filter((f) => def.colors[f.tag]).map((f) => ({ face: f.tag, n: f.n, v: f.v, c: faceCentre(f.v) }));
      return { id: i, poly, c, stickers };
    });
    const slots = []; // every home sticker place
    pieces.forEach((p) => p.stickers.forEach((s, j) => { s.slot = slots.length; slots.push({ piece: p.id, sticker: j, face: s.face, c: s.c, n: s.n }); }));

    function parse(str) {
      return def.tokens(String(str)).map((tok) => {
        const m = def.move(tok);
        if (!m) throw new Error(`Puzzles(${def.id}).parse: unknown move "${tok}"${def.help ? ` (${def.help})` : ''}`);
        return { tok, ...m };
      });
    }
    const invert = (moves) => moves.slice().reverse().map((m) => { const tok = def.invertTok(m.tok); return { tok, ...def.move(tok) }; });
    function applyPart(R, part, frac, before) {
      const Rm = rotAxis(part.axis, part.angle * frac);
      for (let i = 0; i < pieces.length; i++) {
        const d = dot(mv(before[i], pieces[i].c), part.axis);
        if (d > part.lo && d < part.hi) R[i] = mul(Rm, R[i]);
      }
    }
    /** → { R: [3×3 per piece] } after moves up to progress k (the partial move eased by `ease`) */
    function simulate(moves, k = moves.length, { ease = (p) => p } = {}) {
      let R = pieces.map(() => ID);
      const nFull = Math.max(0, Math.min(moves.length, Math.floor(k + 1e-9)));
      const doMove = (m, frac) => {
        if (def.check && frac === 1) def.check(R, m, pieces);
        const before = R.slice();
        for (const part of m.parts) applyPart(R, part, frac, before);
        if (frac === 1) R = R.map(ortho);
      };
      for (let i = 0; i < nFull; i++) doMove(moves[i], 1);
      if (nFull < moves.length && k > nFull + 1e-9) {
        if (def.check) def.check(R, moves[nFull], pieces); // an illegal move is refused even part-way
        doMove(moves[nFull], ease(k - nFull));
      }
      return { R };
    }
    /** the face tag showing at every home sticker place (nearest current sticker centre with the same normal) */
    function facelets(state) {
      const now = [];
      pieces.forEach((p, i) => p.stickers.forEach((s) => now.push({ c: mv(state.R[i], s.c), n: mv(state.R[i], s.n), face: s.face })));
      return slots.map((sl) => {
        let best = null, bd = Infinity;
        for (const s of now) { if (dot(s.n, sl.n) < 0.99) continue; const dd = len(sub(s.c, sl.c)); if (dd < bd) { bd = dd; best = s; } }
        return best && bd < 1e-4 ? best.face : null;
      });
    }
    /** every sticker shows its home face (whole-puzzle rotations allowed when def.rotations: centres decide) */
    function solved(state) {
      const f = facelets(state);
      if (f.some((x) => x == null)) return false;
      const byFace = {};
      return slots.every((sl, i) => { const want = byFace[sl.face] || (byFace[sl.face] = f[i]); return f[i] === want; })
        && new Set(Object.values(byFace)).size === Object.keys(byFace).length;
    }
    const P = { id: def.id, name: def.name, kind: 'cells', colors: def.colors, look: def.look || {}, pieces, slots, parse, invert, simulate, facelets, solved, def };
    P.scramble = def.scramble ? (n, seed) => parse(def.scramble(n, seed)) : null;
    P.radius = Math.max(...pieces.flatMap((p) => p.poly.faces.flatMap((f) => f.v.map(len))));
    return P;
  }

  const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const tokens = (str) => str.replace(/[’`]/g, "'").trim().split(/\s+/).filter(Boolean);
  const flip = (tok) => (/'$/.test(tok) ? tok.slice(0, -1) : tok + "'");
  const amount = (suffix) => { const m = /^(\d*)('?)$/.exec(suffix || ''); if (!m) return null; const n = m[1] === '' ? 1 : +m[1]; return m[2] ? -n : n; };

  // ---------- colour schemes (CubeNation Academy palette: store utils/stageFaces.js FACE_COLOURS) ----------
  const ACADEMY = { white: '#fffdfb', yellow: '#facc15', red: '#dc2626', orange: '#f97316', blue: '#1d4ed8', green: '#15803d' };
  const CUBE_COLORS = { U: ACADEMY.white, D: ACADEMY.yellow, F: ACADEMY.green, B: ACADEMY.blue, R: ACADEMY.red, L: ACADEMY.orange };

  // ---------- N×N cubes ----------
  const CUBE_FACES = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
  function nnn(N) {
    const h = N / 2;
    const cells = cutAll([solid(Object.entries(CUBE_FACES).map(([tag, n]) => ({ n, d: h, tag })))],
      [0, 1, 2].flatMap((ax) => Array.from({ length: N - 1 }, (_, k) => ({ n: [0, 1, 2].map((j) => (j === ax ? 1 : 0)), d: -h + k + 1 }))));
    // layers a..b (1 = the face itself) along n: centroids sit at h - i + 0.5
    const layers = (n, a, b, turns) => ({ axis: n, lo: h - b, hi: h - a + 1, angle: -turns * Math.PI / 2 });
    const all = (n, turns) => ({ axis: n, lo: -Infinity, hi: Infinity, angle: -turns * Math.PI / 2 });
    const SLICE = { M: 'L', E: 'D', S: 'F' }, ROT = { x: 'R', y: 'U', z: 'F' };
    function move(tok) {
      let m = /^(\d*)([URFDLB])(w?)(\d*'?)$/.exec(tok);
      if (m) {
        const [, pre, f, w, suf] = m, t = amount(suf); if (t == null || Math.abs(t) > 3) return null;
        const n = pre === '' ? null : +pre;
        let a = 1, b = 1;
        if (w) b = n == null ? 2 : n; else if (n != null) a = b = n;
        if (a < 1 || b > N || (w && b < 2)) return null;
        return { parts: [layers(CUBE_FACES[f], a, b, t)] };
      }
      m = /^([urfdlb])(\d*'?)$/.exec(tok); // SiGN lowercase = the two outer layers
      if (m && N >= 3) { const t = amount(m[2]); if (t == null) return null; return { parts: [layers(CUBE_FACES[m[1].toUpperCase()], 1, 2, t)] }; }
      m = /^([MES])(\d*'?)$/.exec(tok);
      if (m && N % 2 === 1) { const t = amount(m[2]); if (t == null) return null; const n = CUBE_FACES[SLICE[m[1]]]; return { parts: [{ axis: n, lo: -0.5, hi: 0.5, angle: -t * Math.PI / 2 }] }; }
      m = /^([xyz])(\d*'?)$/.exec(tok);
      if (m) { const t = amount(m[2]); if (t == null) return null; return { parts: [all(CUBE_FACES[ROT[m[1]]], t)] }; }
      return null;
    }
    function scramble(n = N * 10 + (N < 3 ? 1 : 0), seed = 1) {
      const r = rand(seed), faces = 'RLUDFB', axis = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 }, out = [];
      let last = '';
      const depth = Math.floor(N / 2);
      while (out.length < n) {
        const f = faces[Math.floor(r() * 6)], d = 1 + Math.floor(r() * depth);
        const key = f + d; if (key === last) continue; last = key;
        const s = ['', "'", '2'][Math.floor(r() * 3)];
        out.push((d > 2 ? d : '') + f + (d > 1 ? 'w' : '') + s);
      }
      return out.join(' ');
    }
    return build({
      id: `${N}${N}${N}`, name: `${N}×${N}`, colors: CUBE_COLORS, cells, tokens, move, scramble,
      invertTok: (tok) => (/2'$/.test(tok) ? tok.slice(0, -1) : /2$/.test(tok) ? tok : flip(tok)),
      help: 'R U F D L B with \' or 2, wide Rw / 3Rw, slices 2R, M E S on odd sizes, x y z',
    });
  }

  // ---------- Pyraminx ----------
  // faces as csTimer: F front (green), L (red), R (blue), D bottom (yellow); a corner is opposite a face
  const S6 = Math.sqrt(6) / 3, S2 = Math.sqrt(2) / 3, S8 = Math.sqrt(8) / 3;
  const PYR_FACES = { F: [0, 1 / 3, S8], L: [-S6, 1 / 3, -S2], R: [S6, 1 / 3, -S2], D: [0, -1, 0] };
  const PYR_CORNERS = { U: scl(PYR_FACES.D, -1), L: scl(PYR_FACES.R, -1), R: scl(PYR_FACES.L, -1), B: scl(PYR_FACES.F, -1) };
  function pyraminx() {
    const cells = cutAll([solid(Object.entries(PYR_FACES).map(([tag, n]) => ({ n, d: 1, tag })))],
      Object.values(PYR_CORNERS).flatMap((n) => [{ n, d: 5 / 3 }, { n, d: 1 / 3 }]));
    function move(tok) {
      const m = /^([URLBurlb])('?)$/.exec(tok); if (!m) return null;
      const tip = m[1] === m[1].toLowerCase(), n = PYR_CORNERS[m[1].toUpperCase()];
      return { parts: [{ axis: n, lo: tip ? 5 / 3 : 1 / 3, hi: Infinity, angle: (m[2] ? 1 : -1) * 2 * Math.PI / 3 }] };
    }
    function scramble(n = 11, seed = 1) {
      const r = rand(seed), out = []; let last = '';
      while (out.length < n - 4) { const f = 'URLB'[Math.floor(r() * 4)]; if (f === last) continue; last = f; out.push(f + (r() < 0.5 ? "'" : '')); }
      for (const t of 'rlub') { const k = Math.floor(r() * 3); if (k) out.push(t + (k === 2 ? "'" : '')); }
      return out.join(' ');
    }
    return build({
      id: 'pyram', name: 'Pyraminx', colors: { F: ACADEMY.green, L: ACADEMY.red, R: ACADEMY.blue, D: ACADEMY.yellow },
      cells, tokens, move, scramble, invertTok: flip, help: 'U L R B (two layers) and tips u l r b, with \'',
    });
  }

  // ---------- Skewb ----------
  // WCA notation: each move turns the half of the puzzle around one corner, clockwise seen from that corner
  const SKEWB_CORNERS = { R: [1, -1, -1], U: [-1, 1, -1], L: [-1, -1, 1], B: [-1, -1, -1] };
  function skewb() {
    const cells = cutAll([solid(Object.entries(CUBE_FACES).map(([tag, n]) => ({ n, d: 1, tag })))],
      [[1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]].map((n) => ({ n, d: 0 })));
    const ROT = { x: 'R', y: 'U', z: 'F' };
    function move(tok) {
      let m = /^([RULB])('?)$/.exec(tok);
      if (m) return { parts: [{ axis: unit(SKEWB_CORNERS[m[1]]), lo: 0, hi: Infinity, angle: (m[2] ? 1 : -1) * 2 * Math.PI / 3 }] };
      m = /^([xyz])(\d*'?)$/.exec(tok);
      if (m) { const t = amount(m[2]); if (t == null) return null; return { parts: [{ axis: CUBE_FACES[ROT[m[1]]], lo: -Infinity, hi: Infinity, angle: -t * Math.PI / 2 }] }; }
      return null;
    }
    function scramble(n = 9, seed = 1) {
      const r = rand(seed), out = []; let last = '';
      while (out.length < n) { const f = 'RULB'[Math.floor(r() * 4)]; if (f === last) continue; last = f; out.push(f + (r() < 0.5 ? "'" : '')); }
      return out.join(' ');
    }
    return build({
      id: 'skewb', name: 'Skewb', colors: CUBE_COLORS, cells, tokens, move, scramble,
      invertTok: (tok) => (/2'$/.test(tok) ? tok.slice(0, -1) : /2$/.test(tok) ? tok : flip(tok)), help: 'R U L B with \' (WCA), x y z',
    });
  }

  // ---------- Megaminx ----------
  // faces as csTimer: U on top, F front-up, then R, BR, BL, L around U; each opposite face is the negation
  const MINX_UP = (() => {
    const f = { U: [0, 1, 0] };
    ['F', 'R', 'BR', 'BL', 'L'].forEach((name, p) => { f[name] = unit([2 * Math.sin(0.4 * p * Math.PI), 1, 2 * Math.cos(0.4 * p * Math.PI)]); });
    return f;
  })();
  const MINX_FACES = Object.assign({}, MINX_UP, {
    D: scl(MINX_UP.U, -1), B: scl(MINX_UP.F, -1), DBL: scl(MINX_UP.R, -1), DL: scl(MINX_UP.BR, -1), DR: scl(MINX_UP.BL, -1), DBR: scl(MINX_UP.L, -1),
  });
  const MINX_CUT = 0.72; // csTimer's megaminx: each face layer is cut at 0.72 of the inradius
  function megaminx() {
    const cells = cutAll([solid(Object.entries(MINX_FACES).map(([tag, n]) => ({ n, d: 1, tag })))],
      Object.values(MINX_FACES).map((n) => ({ n, d: MINX_CUT })));
    const fifth = 2 * Math.PI / 5;
    function move(tok) {
      // WCA (Pochmann) scramble moves: R++ turns everything but the L layer 2/5 (about the DBR axis), D++ everything but U
      let m = /^([RD])(\+\+|--)$/.exec(tok);
      if (m) {
        const axis = m[1] === 'R' ? MINX_FACES.DBR : MINX_FACES.D;
        return { parts: [{ axis, lo: -MINX_CUT, hi: Infinity, angle: (m[2] === '++' ? -2 : 2) * fifth }] };
      }
      m = /^(DBR|DBL|BR|BL|DR|DL|U|F|R|L|D|B)(\d*'?)$/i.exec(tok);
      if (m) {
        const t = amount(m[2]); if (t == null || Math.abs(t) > 2) return null;
        return { parts: [{ axis: MINX_FACES[m[1].toUpperCase()], lo: MINX_CUT, hi: Infinity, angle: -t * fifth }] };
      }
      m = /^y(\d*'?)$/.exec(tok); // whole puzzle about U
      if (m) { const t = amount(m[1]); if (t == null) return null; return { parts: [{ axis: MINX_FACES.U, lo: -Infinity, hi: Infinity, angle: -t * fifth }] }; }
      return null;
    }
    function scramble(n = 7, seed = 1) {
      const r = rand(seed), lines = [];
      for (let i = 0; i < n; i++) {
        const l = [];
        for (let j = 0; j < 10; j++) l.push((j % 2 ? 'D' : 'R') + (r() < 0.5 ? '++' : '--'));
        l.push(r() < 0.5 ? 'U' : "U'");
        lines.push(l.join(' '));
      }
      return lines.join('\n');
    }
    return build({
      id: 'minx', name: 'Megaminx',
      colors: { U: ACADEMY.white, F: ACADEMY.green, R: ACADEMY.red, BR: ACADEMY.blue, BL: ACADEMY.yellow, L: '#7e22ce',
        D: '#57534e', B: '#84cc16', DBL: ACADEMY.orange, DL: '#38bdf8', DR: '#fde68a', DBR: '#f472b6' },
      cells, tokens, move, scramble,
      invertTok: (tok) => (/\+\+$/.test(tok) ? tok.slice(0, -2) + '--' : /--$/.test(tok) ? tok.slice(0, -2) + '++' : flip(tok)),
      help: 'WCA R++ R-- D++ D-- U U\', and face turns U F R L BR BL D B DR DL DBR DBL with \' or 2',
    });
  }

  // ---------- FTO (face-turning octahedron, unofficial) ----------
  // faces as csTimer: U on top, R and L upper front, F lower front; D, BL, BR, B their opposites
  const FTO_FACES = (() => {
    const f = { U: [0, 1, 0], R: [S6, 1 / 3, S2], L: [-S6, 1 / 3, S2], F: [0, -1 / 3, S8] };
    return Object.assign(f, { D: scl(f.U, -1), BL: scl(f.R, -1), BR: scl(f.L, -1), B: scl(f.F, -1) });
  })();
  function fto() {
    const cells = cutAll([solid(Object.entries(FTO_FACES).map(([tag, n]) => ({ n, d: 1, tag })))],
      Object.values(FTO_FACES).map((n) => ({ n, d: 1 / 3 })));
    function move(tok) {
      const m = /^(BR|BL|U|F|R|L|D|B)(w?)('?)$/.exec(tok); if (!m) return null;
      return { parts: [{ axis: FTO_FACES[m[1]], lo: m[2] ? -1 / 3 : 1 / 3, hi: Infinity, angle: (m[3] ? 1 : -1) * 2 * Math.PI / 3 }] };
    }
    function scramble(n = 30, seed = 1) {
      const r = rand(seed), names = Object.keys(FTO_FACES), out = []; let last = '';
      while (out.length < n) { const f = names[Math.floor(r() * 8)]; if (f === last) continue; last = f; out.push(f + (r() < 0.5 ? "'" : '')); }
      return out.join(' ');
    }
    return build({
      id: 'fto', name: 'FTO',
      colors: { U: ACADEMY.white, R: ACADEMY.red, L: '#7e22ce', F: ACADEMY.green, D: ACADEMY.yellow, BL: ACADEMY.orange, BR: '#57534e', B: ACADEMY.blue },
      cells, tokens, move, scramble, invertTok: flip, help: 'U F R L D B BR BL (and Uw…) with \'',
    });
  }

  // ---------- Square-1 ----------
  // Held in cube shape: top and bottom layers of 4 corners (60°) and 4 edges (30°) around the y axis, edges centred on
  // the faces. Azimuth a is measured from +x toward the back (−z), so it grows counter-clockwise seen from above.
  // (x, y): top x·30° and bottom y·30° clockwise, each seen from its own face (csTimer / WCA). `/` turns the right half
  // 180° about the slice plane's normal; the slice runs along the crack through azimuth 75° and 255° (the right edge of
  // the front edge piece, as on csTimer's net).
  const SQ1_T = 1 / 3, SQ1_SLICE = 75 * Math.PI / 180;
  function square1() {
    const rad = Math.PI / 180;
    const cube = solid(Object.entries(CUBE_FACES).map(([tag, n]) => ({ n, d: 1, tag })));
    const wedge = (poly, a, b) => {
      const ta = [-Math.sin(a * rad), 0, -Math.cos(a * rad)], tb = [-Math.sin(b * rad), 0, -Math.cos(b * rad)];
      return clip(clip(poly, scl(ta, -1), 0, 'cut'), tb, 0, 'cut');
    };
    const cells = [];
    for (const top of [1, -1]) {
      const slab = top > 0 ? clip(cube, [0, -1, 0], -SQ1_T, 'cut') : clip(cube, [0, 1, 0], -SQ1_T, 'cut');
      for (let k = 0; k < 4; k++) { cells.push(wedge(slab, k * 90 - 15, k * 90 + 15)); cells.push(wedge(slab, k * 90 + 15, k * 90 + 75)); }
    }
    const sliceN = [Math.sin(SQ1_SLICE), 0, Math.cos(SQ1_SLICE)]; // normal of the slice plane, pointing right (x > 0)
    const mid = clip(clip(cube, [0, 1, 0], SQ1_T, 'cut'), [0, -1, 0], SQ1_T, 'cut');
    cells.push(clip(mid, sliceN, 0, 'cut'), clip(mid, scl(sliceN, -1), 0, 'cut'));
    const turn = (n, top) => ({ axis: [0, 1, 0], lo: top ? SQ1_T : -Infinity, hi: top ? Infinity : -SQ1_T, angle: (top ? -1 : 1) * n * 30 * rad });
    function move(tok) {
      if (tok === '/') return { parts: [{ axis: sliceN, lo: 0, hi: Infinity, angle: Math.PI }], slash: true };
      const m = /^\((-?\d+),(-?\d+)\)$/.exec(tok);
      if (!m) return null;
      const a = +m[1], b = +m[2]; if (Math.abs(a) > 6 || Math.abs(b) > 6) return null;
      return { parts: [turn(a, true), turn(b, false)], top: a, bottom: b };
    }
    function check(R, m, pieces) {
      if (!m.slash) return;
      for (let i = 0; i < pieces.length; i++) {
        const s = pieces[i].poly.faces.flatMap((f) => f.v).map((v) => dot(mv(R[i], v), sliceN));
        if (Math.min(...s) < -1e-6 && Math.max(...s) > 1e-6) throw new Error(`Square-1: "/" is blocked — a piece straddles the slice (the shape cannot make this slash)`);
      }
    }
    const tokensSq1 = (str) => {
      const out = [];
      str.replace(/\s+/g, '').replace(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)|\/|([^()/]+)/g, (all, a, b, bad) => {
        if (bad) throw new Error(`Puzzles(sq1).parse: unknown move "${bad}" (use (x,y) and /)`);
        out.push(all === '/' ? '/' : `(${+a},${+b})`); return '';
      });
      return out;
    };
    return build({
      id: 'sq1', name: 'Square-1', colors: CUBE_COLORS, cells, move, check, tokens: tokensSq1,
      look: { inset: 0.035, radius: 0.09 }, // thin 30° edge wedges: less rounding than a cube sticker
      invertTok: (tok) => (tok === '/' ? '/' : tok.replace(/\((-?\d+),(-?\d+)\)/, (s, a, b) => `(${-a},${-b})`)),
      help: '(x,y) and /',
      scramble: (n = 12, seed = 1) => {
        // random legal scramble: try turns until the slash is possible
        const r = rand(seed), P = make('sq1'); const out = [];
        let moves = [];
        while (out.filter((t) => t === '/').length < n) {
          for (let tries = 0; tries < 200; tries++) {
            const a = Math.floor(r() * 12) - 5, b = Math.floor(r() * 12) - 5;
            if (!a && !b && out.length) continue;
            const cand = moves.concat(P.parse(`(${a},${b}) /`));
            try { P.simulate(cand); moves = cand; out.push(`(${a},${b})`, '/'); break; } catch (e) { /* blocked: try another */ }
          }
        }
        return out.join(' ').replace(/\) \//g, ')/');
      },
    });
  }

  // ---------- Clock ----------
  // Two faces of 9 dials, 4 pins. Dials are numbered row by row as seen from that face (0 = top left).
  // A pin up seen from the front is down seen from the back. WCA notation: UR1+ (pins named are up, turn 1 hour
  // clockwise), U R D L UR DR DL UL ALL, y2 to turn the clock over, and a bare pin name (UR) to leave that pin up.
  // With pins S up, turning moves every front dial in the 2×2 block around each up pin, and the back corners
  // behind those pins the other way (corners are one gear through both faces).
  const PIN_SETS = { UL: [0], UR: [1], DL: [2], DR: [3], U: [0, 1], D: [2, 3], L: [0, 2], R: [1, 3], ALL: [0, 1, 2, 3] };
  const PIN_CORNER = [0, 2, 6, 8];                 // pin i sits by this dial (seen from the same face)
  const QUAD = [[0, 1, 3, 4], [1, 2, 4, 5], [3, 4, 6, 7], [4, 5, 7, 8]];
  const MIRROR = [2, 1, 0, 5, 4, 3, 8, 7, 6];        // dial index seen from the other face
  const PIN_MIRROR = [1, 0, 3, 2];
  function clock() {
    function parseClock(str) {
      return tokens(String(str)).map((tok) => {
        if (tok === 'y2') return { tok, flip: true };
        if (tok === 'x2' || tok === 'z2') return { tok, flip: true, xflip: tok === 'x2' };
        let m = /^(UR|DR|DL|UL|ALL|U|R|D|L)(\d+)([+-])$/.exec(tok);
        if (m) { const n = +m[2]; if (n > 6) throw new Error(`Puzzles(clock).parse: "${tok}" turns more than 6 hours`); return { tok, pins: PIN_SETS[m[1]], hours: m[3] === '+' ? n : -n }; }
        m = /^(UR|DR|DL|UL)$/.exec(tok);
        if (m) return { tok, pinUp: PIN_SETS[m[1]][0] };
        throw new Error(`Puzzles(clock).parse: unknown move "${tok}" (use UR3+ U2- ALL6+ y2 …)`);
      });
    }
    const invertTok = (tok) => tok.replace(/([+-])$/, (s) => (s === '+' ? '-' : '+'));
    /**
     * → { front: [9 hours as floats], back: [9], pins: [4] (1 = up seen from the front), flipped: 0..1 (how far the clock
     *     has turned over: 1 = the back faces the viewer) } after moves up to progress k
     */
    function simulate(moves, k = moves.length, { ease = (p) => p } = {}) {
      const front = Array(9).fill(0), back = Array(9).fill(0), pins = [0, 0, 0, 0];
      let flipped = 0;
      const nFull = Math.max(0, Math.min(moves.length, Math.floor(k + 1e-9)));
      const apply = (m, frac) => {
        if (m.flip) { flipped = frac === 1 ? 1 - Math.round(flipped) : Math.round(flipped) + (1 - 2 * Math.round(flipped)) * frac; return; }
        const viewBack = Math.round(flipped) === 1;
        const [near, far] = viewBack ? [back, front] : [front, back];
        if (m.pinUp != null) { const p = viewBack ? PIN_MIRROR[m.pinUp] : m.pinUp; pins[p] = viewBack ? 0 : 1; return; }
        // pins seen from the near face: S up, the rest down
        for (let p = 0; p < 4; p++) { const up = m.pins.includes(p) ? 1 : 0; pins[viewBack ? PIN_MIRROR[p] : p] = viewBack ? 1 - up : up; }
        const h = m.hours * frac, moved = new Set(m.pins.flatMap((p) => QUAD[p]));
        for (const d of moved) near[d] += h;
        for (const p of m.pins) far[MIRROR[PIN_CORNER[p]]] -= h;
      };
      for (let i = 0; i < nFull; i++) apply(moves[i], 1);
      if (nFull < moves.length && k > nFull + 1e-9) apply(moves[nFull], ease(k - nFull));
      const wrap = (x) => ((x % 12) + 12) % 12;
      return { front: front.map(wrap), back: back.map(wrap), pins, flipped };
    }
    const solved = (st) => [...st.front, ...st.back].every((h) => Math.abs(h - Math.round(h)) < 1e-9 && Math.round(h) % 12 === 0);
    function scramble(n = 1, seed = 1) {
      const r = rand(seed), h = () => { const x = Math.floor(r() * 12) - 5; return `${Math.abs(x)}${x < 0 ? '-' : '+'}`; };
      const a = ['UR', 'DR', 'DL', 'UL', 'U', 'R', 'D', 'L', 'ALL'].map((p) => p + h());
      const b = ['U', 'R', 'D', 'L', 'ALL'].map((p) => p + h());
      return [...a, 'y2', ...b].join(' ');
    }
    return {
      id: 'clock', name: 'Clock', kind: 'clock', parse: parseClock, simulate, solved,
      invert: (moves) => parseClock(moves.slice().reverse().map((m) => invertTok(m.tok)).join(' ')),
      scramble: (n, seed) => parseClock(scramble(n, seed)), PIN_CORNER, QUAD, MIRROR,
      colors: { front: '#38bdf8', back: ACADEMY.blue, hand: ACADEMY.yellow, mark: ACADEMY.red, pinUp: ACADEMY.yellow, pinDown: '#57534e' },
    };
  }

  // ---------- registry ----------
  const cache = {};
  const MAKERS = {
    '222': () => nnn(2), '333': () => nnn(3), '444': () => nnn(4), '555': () => nnn(5), '666': () => nnn(6), '777': () => nnn(7),
    pyram: pyraminx, skewb, minx: megaminx, sq1: square1, fto, clock,
  };
  const ALIAS = { '2x2': '222', '3x3': '333', '4x4': '444', '5x5': '555', '6x6': '666', '7x7': '777', pyraminx: 'pyram', megaminx: 'minx', mgm: 'minx', 'square-1': 'sq1', clk: 'clock' };
  function make(id) {
    const key = ALIAS[String(id).toLowerCase()] || String(id).toLowerCase();
    if (!MAKERS[key]) throw new Error(`Puzzles.make: unknown puzzle "${id}" (${Object.keys(MAKERS).join(', ')})`);
    return cache[key] || (cache[key] = MAKERS[key]());
  }

  root.Puzzles = {
    make, ids: Object.keys(MAKERS), ACADEMY, MASK_GREY: '#a8a29e', BODY: '#1c1917',
    math: { dot, add, sub, scl, cross, len, unit, mul, mv, rotAxis, ortho, ID },
    geom: { clip, solid, cutAll, centroid, volume, area },
    faces: { cube: CUBE_FACES, pyram: PYR_FACES, pyramCorners: PYR_CORNERS, skewbCorners: SKEWB_CORNERS, minx: MINX_FACES, fto: FTO_FACES },
  };
})(typeof window !== 'undefined' ? window : globalThis);
