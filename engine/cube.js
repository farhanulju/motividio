/*
 * Motividio Cube3D — a real 3×3 Rubik's cube in CSS 3D (27 cubies), driven by move notation.
 * Stateless: every frame recomputes the cube from solved by replaying moves up to a progress k,
 * so it is safe for parallel, out-of-order frame rendering. Load after runtime.js.
 *
 *   const c = Cube3D.create({ parent: '#slot', size: 360, style: 'stickered' | 'stickerless' });
 *   const moves = Cube3D.parse("R U R' U' F2");
 *   M.on(t => {
 *     c.pose({ rx: -28, ry: -38 });                 // whole-cube orientation (deg), x/y offset, s scale
 *     c.play(moves, k);                             // k = moves done (float; 2.5 = halfway through the 3rd)
 *   });
 *   // a real solve of a scramble: Cube3D.invert(scramble) — play scramble fully then the inverse.
 *   c.play([...scramble, ...Cube3D.invert(scramble)], scramble.length + k)
 *
 * Whole-cube rotations x, y, z (with ' and 2) turn every cubie, exactly as a cuber regrips: x follows R, y follows U,
 * z follows F. Moves are always read from the viewer's side: after "y", "R" turns whatever face is now on the right.
 * So to reach another slot, play "y" (the cube turns in the hands) and keep the camera in front; never orbit to it.
 *
 * Notation guard: pass play(..., { notation: true }) on every frame that shows move notation (chips, captions).
 * If the camera is not in the front view then (F toward the viewer, R on the right, U on top, each within 60°),
 * the frame throws, so stills/verify/render refuse: from the back or side the viewer would read R as L.
 *
 * Node: engine/lib/cube-sim.mjs loads this file for its pure helpers: Cube3D.simulate (the exact state play()
 * draws), Cube3D.orientation + Cube3D.solvedPiece (solved relative to the centres, so rotations don't count),
 * Cube3D.isFront(pose).
 *
 * c.project([x,y,z]) → screen { x, y, z, f } of a point on/around the cube (cubie pitches, math coords) — pin arrows and
 * face labels to it (the R face centre is [1.5, 0, 0]).
 *
 * Extras: c.jam(layerMove, amount) wobbles a stuck layer; c.cubie(i) returns a cubie element (to pop it out).
 * style 'academy' = CubeNation Academy's flat cube (black body, full-strength stickers, no light); its
 * play opt mask(cubie, stickerFace) → 0..1 greys a sticker out, e.g. only yellow stickers for an OLL step.
 * play opts: dim(cubie, i) → 0..1 out of focus (negative highlights); offset(cubie, pos, i) → [dx,dy,dz]
 * pitches (split layers apart by current pos); c.state = positions after the last play; c.light(v) re-aims the light.
 */
(function () {
  'use strict';
  const M = window.M;
  const COLORS = { U: '#f6f4ee', D: '#ffd23f', F: '#18b85a', B: '#1f5fe0', R: '#e5322d', L: '#ff8a1f' };
  /** CubeNation Academy's grey for stickers a step leaves out (Tailwind stone-400) */
  const MASK_GREY = '#a8a29e';
  // math coords: x right, y up, z toward viewer (right-handed)
  // [axis, layer (null = the whole cube), direction]
  const MOVES = {
    R: ['x', 1, -1], L: ['x', -1, 1], U: ['y', 1, -1], D: ['y', -1, 1], F: ['z', 1, -1], B: ['z', -1, 1],
    M: ['x', 0, 1], E: ['y', 0, 1], S: ['z', 0, -1],
    x: ['x', null, -1], y: ['y', null, -1], z: ['z', null, -1],
  };
  const rot = (axis, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    if (axis === 'x') return [1, 0, 0, 0, c, -s, 0, s, c];
    if (axis === 'y') return [c, 0, s, 0, 1, 0, -s, 0, c];
    return [c, -s, 0, s, c, 0, 0, 0, 1];
  };
  const mul = (A, B) => {
    const o = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
    return o;
  };
  const mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
  const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const snap = (A) => A.map((v) => Math.round(v));

  /** "R U2 F' x" → [{face:'R', turns:1}, ...] (outer face moves + slices) */
  function parse(str) {
    return str.trim().split(/\s+/).filter(Boolean).map((tok) => {
      const face = tok[0];
      if (!MOVES[face] || !/^.(2|'|’|2'|2’)?$/.test(tok)) throw new Error(`Cube3D.parse: unknown move "${tok}" (use R L U D F B, M E S, x y z with ' or 2)`);
      const turns = tok.includes('2') ? 2 : /['’]/.test(tok) ? -1 : 1;
      return { face, turns, tok };
    });
  }
  const invert = (moves) => moves.slice().reverse().map((m) => ({ ...m, turns: m.turns === 2 ? 2 : -m.turns, tok: m.face + (m.turns === 2 ? '2' : m.turns === 1 ? "'" : '') }));
  /** deterministic random scramble of n moves (no same-axis repeats) */
  function scramble(n = 20, seed = 1) {
    const r = M.rand(seed), faces = 'RLUDFB', axis = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 };
    const out = []; let last = -1, lastFace = '';
    while (out.length < n) {
      const f = faces[Math.floor(r() * 6)];
      if (f === lastFace || (axis[f] === last && r() < 0.7)) continue;
      const k = r(); out.push({ face: f, turns: k < 0.4 ? 1 : k < 0.8 ? -1 : 2 });
      last = axis[f]; lastFace = f;
    }
    out.forEach((m) => (m.tok = m.face + (m.turns === 2 ? '2' : m.turns === -1 ? "'" : '')));
    return out;
  }

  /**
   * Pure cubie state after playing moves up to progress k (float; the partial move eased by `ease`).
   * → [{ home, p: current position, R: rotation }] in cubie order x,y,z = -1..1 (the order create() builds).
   * Face moves pick their layer from each cubie's CURRENT position, so they act on whatever face is in that place.
   */
  function simulate(moves, k = moves.length, { ease = (p) => p, jam } = {}) {
    const state = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) state.push({ home: [x, y, z], p: [x, y, z], R: ID });
    const nFull = Math.max(0, Math.min(moves.length, Math.floor(k)));
    const apply = (m, frac) => {
      const def = MOVES[m.face];
      if (!def) throw new Error(`Cube3D: unknown move "${m.tok || m.face}"`);
      const [axis, layer, dir] = def;
      const ai = { x: 0, y: 1, z: 2 }[axis];
      const Rm = rot(axis, dir * m.turns * (Math.PI / 2) * frac);
      for (const s of state) {
        if (layer !== null && Math.round(s.p[ai]) !== layer) continue;
        s.p = mv(Rm, s.p); s.R = mul(Rm, s.R);
        if (frac === 1) { s.p = s.p.map(Math.round); s.R = snap(s.R); }
      }
    };
    for (let i = 0; i < nFull; i++) apply(moves[i], 1);
    if (nFull < moves.length && k > nFull) apply(moves[nFull], ease(k - nFull));
    if (jam) apply(jam.move, jam.amount); // partial wobble of a stuck layer
    return state;
  }
  const eqv = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  /** how the whole cube is held now: columns = where the R, U and F centres sit (a pure rotation) */
  function orientation(state) {
    const at = (h) => state.find((s) => eqv(s.home, h)).p.map(Math.round);
    const r = at([1, 0, 0]), u = at([0, 1, 0]), f = at([0, 0, 1]);
    return [r[0], u[0], f[0], r[1], u[1], f[1], r[2], u[2], f[2]].map((v) => v || 0);
  }
  /** is this cubie solved relative to the centres? (whole-cube rotations don't count; a centre's spin is invisible) */
  function solvedPiece(s, G = ID) {
    if (!eqv(s.p, mv(G, s.home))) return false;
    return s.home.filter((v) => v).length < 2 || eqv(s.R, G);
  }
  /** the camera sees the cube from the front: F toward the viewer, R on the right, U on top, each within `deg` */
  function isFront({ rx = -28, ry = -40, rz = 0 } = {}, deg = 60) {
    const r = Math.PI / 180, w = mul(mul(rot('x', -rx * r), rot('y', ry * r)), rot('z', -rz * r));
    const c = Math.cos(deg * r) - 1e-9;
    return mv(w, [0, 0, 1])[2] >= c && mv(w, [1, 0, 0])[0] >= c && mv(w, [0, 1, 0])[1] >= c;
  }
  const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
  function assertFront(pose, t) {
    if (isFront(pose)) return;
    throw new Error(`Cube3D: move notation is on screen${t != null ? ` at ${(+t).toFixed(2)}s` : ''} but the camera is not in front `
      + `(rx ${pose.rx}, ry ${pose.ry} = ${+wrap(pose.ry).toFixed(1)} deg, rz ${pose.rz || 0}), so the viewer would read R as L. `
      + 'Keep the camera in front and turn the cube with y / x / z instead of orbiting.');
  }

  const FACES = [ // name, css transform, home normal (math)
    ['F', 'translateZ(H)', [0, 0, 1]], ['B', 'rotateY(180deg) translateZ(H)', [0, 0, -1]],
    ['R', 'rotateY(90deg) translateZ(H)', [1, 0, 0]], ['L', 'rotateY(-90deg) translateZ(H)', [-1, 0, 0]],
    ['U', 'rotateX(90deg) translateZ(H)', [0, 1, 0]], ['D', 'rotateX(-90deg) translateZ(H)', [0, -1, 0]],
  ];

  function create({ parent, size = 360, gap = 0.035, style = 'stickered', colors = {}, perspective = 2400, plastic, light = [-0.35, 0.75, 0.6] } = {}) {
    const C = Object.assign({}, COLORS, colors);
    const pitch = size / 3, cs = pitch * (1 - gap), H = cs / 2;
    const base = plastic || (style === 'stickerless' ? '#1b1d22' : '#0f1013');
    const outer = document.createElement('div');
    outer.className = 'cube3d';
    outer.style.cssText = `position:absolute;left:0;top:0;width:0;height:0;perspective:${perspective}px;perspective-origin:0 0;`;
    const root = document.createElement('div');
    root.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d;';
    outer.appendChild(root);
    const cubies = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;left:${-cs / 2}px;top:${-cs / 2}px;width:${cs}px;height:${cs}px;transform-style:preserve-3d;`;
      const faces = [];
      for (const [name, tf, n] of FACES) {
        const f = document.createElement('div');
        const isOuter = (n[0] && n[0] === x) || (n[1] && n[1] === y) || (n[2] && n[2] === z);
        const rad = style === 'academy' ? 0 : cs * 0.14;
        f.style.cssText = `position:absolute;inset:0;transform:${tf.replace('H', H + 'px')};backface-visibility:hidden;border-radius:${rad}px;`;
        let sticker = null;
        if (isOuter) {
          if (style === 'academy') {
            // CubeNation Academy's cube (store utils/learnCube3d.js): black body, flat full-strength
            // stickers, no lighting — a sticker inset 6% with a 20% corner radius
            f.style.background = base;
            sticker = document.createElement('div');
            sticker.style.cssText = `position:absolute;inset:${cs * 0.06}px;border-radius:${cs * 0.2}px;background:${C[name]}`;
            f.appendChild(sticker);
          } else if (style === 'stickerless') {
            f.style.background = C[name];
            f.style.boxShadow = `inset 0 0 0 ${cs * 0.03}px rgba(0,0,0,.18), inset ${cs * 0.05}px ${cs * 0.06}px ${cs * 0.12}px rgba(255,255,255,.18)`;
          } else {
            f.style.background = base;
            const s = document.createElement('div');
            s.style.cssText = `position:absolute;inset:${cs * 0.07}px;border-radius:${cs * 0.12}px;background:${C[name]};box-shadow:inset ${cs * 0.04}px ${cs * 0.05}px ${cs * 0.1}px rgba(255,255,255,.22)`;
            f.appendChild(s);
          }
        } else f.style.background = base;
        d.appendChild(f);
        faces.push({ el: f, n, outer: isOuter, name, sticker, colour: C[name] });
      }
      root.appendChild(d);
      cubies.push({ el: d, home: [x, y, z], faces });
    }
    (parent ? M.$(parent) : M.stage()).appendChild(outer);

    let world = ID, poseV = { x: 0, y: 0, rx: -28, ry: -40, rz: 0, s: 1 }, notationFrame = -1;
    const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
    let L = norm(light);
    const api = {
      el: outer, root, cubies, size,
      /** per-piece state after the last play(): [{ p: [x,y,z] current position, R: 3×3 rotation }] by cubie index */
      state: null,
      /** change the light direction (math coords, toward the light) — set it every frame you rely on it */
      light(v) { L = norm(v); return api; },
      /** whole-cube placement: x,y = center in parent px; rx, ry, rz in deg; s scale; o opacity */
      pose({ x = 0, y = 0, rx = -28, ry = -40, rz = 0, s = 1, o = 1 } = {}) {
        poseV = { x, y, rx, ry, rz, s };
        outer.style.transform = `translate(${x}px,${y}px)`; // perspective vanishes at the cube's own center
        root.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale3d(${s},${s},${s})`;
        outer.style.opacity = o;
        if (notationFrame === M.frame) assertFront(poseV, M.t); // pose set after a notation play() in this frame
        // world rotation in math coords for lighting (css y is down → negate x/z angles)
        const r = Math.PI / 180;
        world = mul(mul(rot('x', -rx * r), rot('y', ry * r)), rot('z', -rz * r));
        return api;
      },
      /**
       * play moves up to progress k. opts: { ease, jam: {move, amount}, explode: 0..1, popped: {index, x,y,z,rx,ry},
       * notation: true while move notation is on screen (throws unless the camera is in front; see the header) }
       */
      play(moves, k = 0, opts = {}) {
        if (opts.notation) { notationFrame = M.frame; assertFront(poseV, M.t); } else if (notationFrame === M.frame) notationFrame = -1;
        const state = simulate(moves, k, { ease: M.easeFn(opts.ease || 'inOutQuad'), jam: opts.jam });
        api.state = state;
        state.forEach((s, i) => {
          const c = cubies[i];
          let p = s.p, R = s.R, extra = '';
          if (opts.explode) p = p.map((v) => v * (1 + opts.explode));
          // offset(cubie, currentPos) → [dx,dy,dz] in cubie pitches (e.g. split the layers apart by current y)
          if (opts.offset) { const o = opts.offset(c, s.p, i); if (o) p = p.map((v, j) => v + (o[j] || 0)); }
          if (opts.popped && opts.popped.index === i) {
            const q = opts.popped;
            extra = ` translate3d(${q.x || 0}px,${-(q.y || 0)}px,${q.z || 0}px) rotateX(${q.rx || 0}deg) rotateY(${q.ry || 0}deg)`;
          }
          // css matrix: flip y (F R F), translation (x, -y, z)
          const a = R;
          const m = [a[0], -a[3], a[6], 0, -a[1], a[4], -a[7], 0, a[2], -a[5], a[8], 0, p[0] * pitch, -p[1] * pitch, p[2] * pitch, 1];
          c.el.style.transform = (extra ? extra + ' ' : '') + `matrix3d(${m.map((v) => +v.toFixed(5)).join(',')})`;
          // lighting per outer face
          const WR = mul(world, R);
          // dim(cubie, i) → focus amount: 0 normal, 1 = greyed out of focus, negative = brighter (highlight)
          const dm = opts.dim ? opts.dim(c, i) || 0 : 0;
          const bMul = 1 - 0.42 * Math.max(0, dm) - 0.6 * Math.min(0, dm), sat = 1 - 0.8 * Math.max(0, dm);
          if (style === 'academy') {
            // flat look: no light. mask(cubie, faceName) → 0..1 fades that sticker to Academy's mask grey
            for (const f of c.faces) {
              if (!f.sticker) continue;
              const mk = opts.mask ? opts.mask(c, f.name, i) || 0 : 0;
              f.sticker.style.background = mk <= 0 ? f.colour : mk >= 1 ? MASK_GREY : M.mixColor(f.colour, MASK_GREY, mk);
            }
            return;
          }
          for (const f of c.faces) {
            const n = mv(WR, f.n);
            const d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
            f.el.style.filter = `brightness(${((0.62 + 0.5 * Math.max(0, d)) * bMul).toFixed(3)}) saturate(${sat.toFixed(3)})`;
          }
        });
        return api;
      },
      /**
       * where a point on/around the cube lands on screen, for arrows and labels pinned to it: q in math coords and
       * cubie pitches (x right, y up, z toward the viewer; the R face centre is [1.5, 0, 0]) → { x, y } in the parent's
       * px plus z (toward the viewer) and f (perspective scale). Uses the last pose().
       */
      project(q) {
        const r = Math.PI / 180, { rx, ry, rz = 0, s = 1 } = poseV;
        let v = [q[0] * pitch * s, -q[1] * pitch * s, q[2] * pitch * s];             // css coords (y down)
        const cz = Math.cos(rz * r), sz = Math.sin(rz * r);
        v = [cz * v[0] - sz * v[1], sz * v[0] + cz * v[1], v[2]];
        const cy = Math.cos(ry * r), sy = Math.sin(ry * r);
        v = [cy * v[0] + sy * v[2], v[1], -sy * v[0] + cy * v[2]];
        const cx = Math.cos(rx * r), sx = Math.sin(rx * r);
        v = [v[0], cx * v[1] - sx * v[2], sx * v[1] + cx * v[2]];
        const f = perspective / (perspective - v[2]);
        return { x: poseV.x + v[0] * f, y: poseV.y + v[1] * f, z: v[2], f };
      },
      /** which cubie index sits at home position [x,y,z] */
      index(x, y, z) { return cubies.findIndex((c) => c.home[0] === x && c.home[1] === y && c.home[2] === z); },
    };
    api.pose({});
    api.play([], 0);
    return api;
  }

  window.Cube3D = { create, parse, invert, scramble, simulate, orientation, solvedPiece, isFront, MOVES, COLORS };
})();
