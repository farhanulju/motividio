/*
 * Motividio Puzzle3D — draws any puzzle from engine/puzzles.js in CubeNation Academy's look: black body, flat
 * full-strength stickers with rounded corners, no lighting, and a mask that greys what is out of focus to #a8a29e.
 * ES module (three.js). Load after runtime.js and engine/puzzles.js:
 *
 *   <script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>
 *   <script src="/engine/runtime.js"></script><script src="/engine/puzzles.js"></script>
 *   <script type="module">
 *     import { Puzzle3D } from '/engine/puzzle3d.js';
 *     const p = Puzzle3D.create({ puzzle: '444', parent: '#slot', size: 700 });
 *     const moves = p.parse("Rw U2 3Fw'");
 *     M.on((t) => {
 *       p.pose({ x: 540, y: 960, rx: -28, ry: -40 });        // the camera orbit (deg), like Cube3D
 *       p.play(moves, M.clamp(t - 1, 0, moves.length), {    // k = moves done; 2.5 = halfway through the 3rd
 *         mask: (piece, sticker) => (sticker.face === 'U' ? 0 : 1),   // 0 colour … 1 Academy grey
 *       });
 *     });
 *   </script>
 *
 * Stateless: every frame rebuilds the puzzle from solved through the moves up to k, so frames render in any order
 * (`npm run verify`). play() draws (skipped during the cue sweep).
 *   pose({ x, y, rx, ry, rz, s, o }): x, y = centre in the parent (px); rx, ry, rz camera orbit in degrees (Cube3D's
 *     convention: rx −28 shows the top, ry −40 shows the right); s scale; o opacity.
 *   play(moves, k, { ease = 'inOutQuad', mask(piece, sticker, i) → 0..1, dim(piece, i) → 0..1 }): piece =
 *     { id, home (centroid), stickers }, sticker = { face, home (centre) }. For the clock, mask(dial) with
 *     dial = { side: 'front'|'back', index }.
 *   scramble / invert / parse: the model's (Puzzles.make(id)).
 *   project([x,y,z]) → { x, y } in the parent's px of a point in puzzle coordinates (labels, arrows).
 * Options: size (px), view 'ortho' (Academy: no perspective) | 'persp', fov, ss (supersampling, default 2), body,
 *   colors (face tag → css), stickerInset/stickerRadius (fractions of the sticker size).
 */
import * as THREE from 'three';

const M = () => window.M;
const P = () => window.Puzzles;
const DEG = Math.PI / 180;

// ---------- 2-D helpers for rounded, inset stickers ----------
/** inset a convex polygon (pts in a plane, CCW) by d, then round its corners with radius r → outline points */
function roundedInset(pts2, d, r, seg = 6) {
  const n = pts2.length;
  // offset every edge inward and intersect neighbours
  const lines = pts2.map((a, i) => {
    const b = pts2[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
    const nx = -ey / l, ny = ex / l; // inward normal for CCW
    return { p: [a[0] + nx * d, a[1] + ny * d], v: [ex / l, ey / l] };
  });
  const ins = lines.map((L1, i) => {
    const L0 = lines[(i - 1 + n) % n];
    const den = L0.v[0] * L1.v[1] - L0.v[1] * L1.v[0];
    const t = ((L1.p[0] - L0.p[0]) * L1.v[1] - (L1.p[1] - L0.p[1]) * L1.v[0]) / den;
    return [L0.p[0] + L0.v[0] * t, L0.p[1] + L0.v[1] * t];
  });
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = ins[i], a = ins[(i - 1 + n) % n], b = ins[(i + 1) % n];
    const ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]];
    const la = Math.hypot(...ua), lb = Math.hypot(...ub);
    ua[0] /= la; ua[1] /= la; ub[0] /= lb; ub[1] /= lb;
    const ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1])));
    let t = r / Math.tan(ang / 2);
    const tMax = 0.48 * Math.min(la, lb);
    let rr = r; if (t > tMax) { t = tMax; rr = t * Math.tan(ang / 2); }
    const s = [p[0] + ua[0] * t, p[1] + ua[1] * t], e = [p[0] + ub[0] * t, p[1] + ub[1] * t];
    const bis = [ua[0] + ub[0], ua[1] + ub[1]], bl = Math.hypot(...bis);
    const cd = rr / Math.sin(ang / 2), c = [p[0] + (bis[0] / bl) * cd, p[1] + (bis[1] / bl) * cd];
    let a0 = Math.atan2(s[1] - c[1], s[0] - c[0]), a1 = Math.atan2(e[1] - c[1], e[0] - c[0]);
    // go the short way round (the arc bulges toward p)
    let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= seg; k++) { const aa = a0 + (da * k) / seg; out.push([c[0] + rr * Math.cos(aa), c[1] + rr * Math.sin(aa)]); }
  }
  return out;
}

const fanGeometry = (pts3) => {
  const pos = [];
  for (let i = 1; i < pts3.length - 1; i++) pos.push(...pts3[0], ...pts3[i], ...pts3[i + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

function makeRenderer(parent, size, ss) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(size * ss); canvas.height = Math.round(size * ss);
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;pointer-events:none`;
  const host = typeof parent === 'string' ? M().$(parent) : parent || M().stage();
  host.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // flat: a sticker is exactly its hex colour
  renderer.setClearColor(0x000000, 0);
  const lost = () => console.error('Puzzle3D: WebGL context lost — frames after this would be blank');
  canvas.addEventListener('webglcontextlost', lost);
  /** free the GPU context on purpose (a page that swaps puzzles; Chrome keeps only ~16 contexts alive) */
  const destroy = () => { canvas.removeEventListener('webglcontextlost', lost); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); };
  return { canvas, renderer, destroy };
}

/** world rotation for a Cube3D-style pose (math coords): Rx(−rx)·Ry(ry)·Rz(−rz) */
function poseMatrix(rx, ry, rz) {
  const m = new THREE.Matrix4().makeRotationX(-rx * DEG);
  m.multiply(new THREE.Matrix4().makeRotationY(ry * DEG));
  m.multiply(new THREE.Matrix4().makeRotationZ(-rz * DEG));
  return m;
}
const m3to4 = (R) => new THREE.Matrix4().set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1);

function base({ parent, size = 600, view = 'ortho', fov = 18, ss = 2, radius }) {
  const { canvas, renderer, destroy } = makeRenderer(parent, size, ss);
  const scene = new THREE.Scene();
  const ext = radius * 1.12;
  const camera = view === 'persp' ? new THREE.PerspectiveCamera(fov, 1, 0.1, 1000) : new THREE.OrthographicCamera(-ext, ext, ext, -ext, 0.1, 1000);
  if (view === 'persp') { const dist = ext / Math.tan((fov * DEG) / 2); camera.position.set(0, 0, dist); camera.far = dist * 3; } else camera.position.set(0, 0, 100);
  camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  const world = new THREE.Group(); world.matrixAutoUpdate = false; scene.add(world);
  let poseV = { x: 0, y: 0, rx: -28, ry: -40, rz: 0, s: 1 };
  return {
    canvas, renderer, scene, camera, world, destroy,
    get poseV() { return poseV; },
    pose({ x = 0, y = 0, rx = -28, ry = -40, rz = 0, s = 1, o = 1 } = {}) {
      poseV = { x, y, rx, ry, rz, s };
      canvas.style.transform = `translate(${x - size / 2}px,${y - size / 2}px)`;
      canvas.style.opacity = o;
      world.matrix.copy(poseMatrix(rx, ry, rz)).multiply(new THREE.Matrix4().makeScale(s, s, s));
      world.matrixWorldNeedsUpdate = true;
    },
    draw() { if (!M().sweeping) renderer.render(scene, camera); },
    project(q) {
      const v = new THREE.Vector3(...q).applyMatrix4(world.matrix).project(camera);
      return { x: poseV.x + (v.x * size) / 2, y: poseV.y - (v.y * size) / 2 };
    },
  };
}

function createCells(model, opts) {
  const { body = window.Puzzles.BODY, colors = {}, stickerInset = model.look.inset ?? 0.05, stickerRadius = model.look.radius ?? 0.2, lift = 0.004 } = opts;
  const C = Object.assign({}, model.colors, colors);
  const B = base({ ...opts, radius: model.radius });
  const bodyMat = new THREE.MeshBasicMaterial({ color: body, side: THREE.FrontSide });
  // one sticker size for the whole puzzle (median), so corners and centres share the same padding and rounding
  const areas = model.pieces.flatMap((p) => p.stickers.map((s) => Math.abs(P().geom.area(s.v, s.n)))).sort((a, b) => a - b);
  const L = Math.sqrt(areas[Math.floor(areas.length / 2)] || 1);
  const groups = [], stickerMats = [];
  for (const piece of model.pieces) {
    const g = new THREE.Group(); g.matrixAutoUpdate = false;
    for (const f of piece.poly.faces) g.add(new THREE.Mesh(fanGeometry(f.v), bodyMat));
    const mats = [];
    for (const s of piece.stickers) {
      const n = s.n, u = P().math.unit(P().math.sub(s.v[1], s.v[0])), w = P().math.cross(n, u);
      const o = s.v[0];
      const pts2 = s.v.map((p) => { const d = P().math.sub(p, o); return [P().math.dot(d, u), P().math.dot(d, w)]; });
      const out = roundedInset(pts2, stickerInset * L, stickerRadius * L);
      const pts3 = out.map(([a, b]) => P().math.add(P().math.add(o, P().math.scl(u, a)), P().math.add(P().math.scl(w, b), P().math.scl(n, lift * L))));
      const mat = new THREE.MeshBasicMaterial({ color: C[s.face] });
      g.add(new THREE.Mesh(fanGeometry(pts3), mat));
      mats.push({ mat, colour: new THREE.Color(C[s.face]) });
    }
    B.world.add(g); groups.push(g); stickerMats.push(mats);
  }
  const grey = new THREE.Color(window.Puzzles.MASK_GREY), tmp = new THREE.Color();
  const api = {
    el: B.canvas, model, renderer: B.renderer, scene: B.scene, camera: B.camera, state: null,
    parse: (s) => model.parse(s), invert: (m) => model.invert(m), scramble: (n, seed) => model.scramble(n, seed),
    pose(p) { B.pose(p); return api; },
    destroy: () => B.destroy(),
    project: (q) => B.project(q),
    play(moves, k = 0, o = {}) {
      const st = model.simulate(moves, k, { ease: M().easeFn(o.ease || 'inOutQuad') });
      api.state = st;
      model.pieces.forEach((piece, i) => {
        groups[i].matrix.copy(m3to4(st.R[i])); groups[i].matrixWorldNeedsUpdate = true;
        const dm = o.dim ? o.dim(piece, i) || 0 : 0;
        piece.stickers.forEach((s, j) => {
          const mk = Math.max(dm, o.mask ? o.mask(piece, { face: s.face, home: s.c, n: s.n }, i) || 0 : 0);
          const { mat, colour } = stickerMats[i][j];
          mat.color.copy(mk <= 0 ? colour : mk >= 1 ? grey : tmp.copy(colour).lerp(grey, mk));
        });
      });
      B.draw();
      return api;
    },
  };
  api.pose({}); api.play([], 0);
  return api;
}

// ---------- Clock ----------
function createClock(model, opts) {
  const C = Object.assign({}, model.colors, opts.colors || {});
  const g = 1.05, dialR = 0.42, half = 0.26; // dial pitch, dial radius, body half-thickness
  const B = base({ ...opts, radius: 2.35 });
  const body = new THREE.Group(); body.matrixAutoUpdate = false; B.world.add(body);
  const bodyMat = new THREE.MeshBasicMaterial({ color: opts.body || window.Puzzles.BODY });
  // body: the dial square grown by a round margin (a rounded square that holds the corner dials), extruded
  const shape = new THREE.Shape(), rc = 0.62;
  [[g, g, 0], [-g, g, 90], [-g, -g, 180], [g, -g, 270]].forEach(([cx, cy, a0], k) => {
    for (let j = 0; j <= 12; j++) {
      const a = (a0 + (90 * j) / 12) * DEG, x = cx + rc * Math.cos(a), y = cy + rc * Math.sin(a);
      if (!k && !j) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
  });
  const ext = new THREE.ExtrudeGeometry(shape, { depth: 2 * half, bevelEnabled: false, curveSegments: 24 });
  ext.translate(0, 0, -half);
  body.add(new THREE.Mesh(ext, bodyMat));
  const dials = { front: [], back: [] };
  const handShape = new THREE.Shape();
  handShape.moveTo(-0.07, 0); handShape.lineTo(0, 0.34); handShape.lineTo(0.07, 0); handShape.absarc(0, 0, 0.07, 0, Math.PI, true);
  const handGeo = new THREE.ShapeGeometry(handShape, 8);
  const dialGeo = new THREE.CircleGeometry(dialR, 48), markGeo = new THREE.CircleGeometry(0.045, 16);
  for (const side of ['front', 'back']) {
    const sign = side === 'front' ? 1 : -1;
    for (let i = 0; i < 9; i++) {
      const c = i % 3, r = Math.floor(i / 3);
      const x = sign * (c - 1) * g, y = (1 - r) * g;
      const holder = new THREE.Group(); holder.position.set(x, y, sign * (half + 0.002));
      if (side === 'back') holder.rotation.y = Math.PI;
      const faceMat = new THREE.MeshBasicMaterial({ color: C[side] });
      holder.add(new THREE.Mesh(dialGeo, faceMat));
      const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: C.mark })); mark.position.set(0, dialR - 0.08, 0.002); holder.add(mark);
      const handMat = new THREE.MeshBasicMaterial({ color: C.hand });
      const hand = new THREE.Mesh(handGeo, handMat); hand.position.z = 0.004; holder.add(hand);
      body.add(holder);
      dials[side].push({ holder, hand, faceMat, handMat, base: new THREE.Color(C[side]), handBase: new THREE.Color(C.hand) });
    }
  }
  // pins between the dials: a raised peg on the side it is up, a flush grey disc on the other
  const pegGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.16, 24); pegGeo.rotateX(Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(0.1, 24);
  const pegMat = new THREE.MeshBasicMaterial({ color: C.pinUp }), discMat = new THREE.MeshBasicMaterial({ color: C.pinDown });
  const pins = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => {
    const peg = new THREE.Mesh(pegGeo, pegMat), disc = new THREE.Mesh(discGeo, discMat);
    peg.position.set(sx * g * 0.5, sy * g * 0.5, 0); disc.position.set(sx * g * 0.5, sy * g * 0.5, 0);
    body.add(peg, disc); return { peg, disc };
  });
  // the four corner wheels on the rim
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 28); wheelGeo.rotateX(Math.PI / 2);
  const notchMat = new THREE.MeshBasicMaterial({ color: '#57534e' });
  const wheels = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => {
    const w = new THREE.Group(); w.position.set(sx * (g + 0.5), sy * (g + 0.5), 0);
    w.add(new THREE.Mesh(wheelGeo, bodyMat));
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.13), notchMat); notch.position.y = 0.15; w.add(notch);
    body.add(w); return w;
  });
  const grey = new THREE.Color(window.Puzzles.MASK_GREY), tmp = new THREE.Color();
  const api = {
    el: B.canvas, model, renderer: B.renderer, scene: B.scene, camera: B.camera, state: null,
    parse: (s) => model.parse(s), invert: (m) => model.invert(m), scramble: (n, seed) => model.scramble(n, seed),
    pose(p) { B.pose(p); return api; },
    destroy: () => B.destroy(),
    project: (q) => B.project(q),
    play(moves, k = 0, o = {}) {
      const st = model.simulate(moves, k, { ease: M().easeFn(o.ease || 'inOutQuad') });
      api.state = st;
      body.matrix.makeRotationY(Math.PI * st.flipped); body.matrixWorldNeedsUpdate = true;
      for (const side of ['front', 'back']) {
        dials[side].forEach((d, i) => {
          d.hand.rotation.z = -st[side][i] * 30 * DEG; // clockwise seen from that face
          const mk = o.mask ? o.mask({ side, index: i }) || 0 : 0;
          d.faceMat.color.copy(mk <= 0 ? d.base : tmp.copy(d.base).lerp(grey, mk));
          d.handMat.color.copy(mk <= 0 ? d.handBase : tmp.copy(d.handBase).lerp(grey, mk));
        });
      }
      st.pins.forEach((up, i) => {
        const z = up ? 1 : -1; // + = out of the front
        pins[i].peg.position.z = z * (half + 0.08);
        pins[i].disc.position.z = -z * (half + 0.003); pins[i].disc.rotation.y = up ? Math.PI : 0;
      });
      [0, 2, 6, 8].forEach((d, i) => { wheels[i].rotation.z = -st.front[d] * 30 * DEG; });
      B.draw();
      return api;
    },
  };
  api.pose({ rx: 0, ry: 0 }); api.play([], 0);
  return api;
}

export const Puzzle3D = {
  /** create({ puzzle: '444' | 'pyram' | 'skewb' | 'minx' | 'sq1' | 'fto' | 'clock' | '222'…'777', parent, size, … }) */
  create(opts = {}) {
    const model = window.Puzzles.make(opts.puzzle || '333');
    return model.kind === 'clock' ? createClock(model, opts) : createCells(model, opts);
  },
};
export { THREE };
