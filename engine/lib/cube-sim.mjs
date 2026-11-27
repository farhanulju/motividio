// Node access to engine/cube.js's pure cube maths — the very code the films draw with — so a film's
// solve script can prove every stage before anything is animated (projects/<p>/solve.mjs).
//
//   import { parse, invert, simulate, solvedPiece, orientation, isFront, report } from '../../engine/lib/cube-sim.mjs';
//   const st = simulate(parse("R U R' U' y"));
//   const G = orientation(st);                // how the cube is held now
//   st.filter((s) => solvedPiece(s, G))       // solved relative to the centres
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
function load() {
  const el = () => ({
    style: { setProperty() {} }, dataset: {}, children: [], appendChild() {}, prepend() {}, append() {},
    setAttribute() {}, addEventListener() {}, querySelector: () => null, classList: { add() {}, remove() {} },
  });
  const ctx = {
    console, URLSearchParams, setTimeout, Math, Promise,
    location: { search: '?render=1' },
    document: {
      readyState: 'loading', addEventListener() {}, getAnimations: () => [], createElement: el, getElementById: () => null,
      head: el(), body: el(), documentElement: el(), querySelector: () => null, querySelectorAll: () => [],
    },
    addEventListener() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('runtime.js'), ctx);
  vm.runInContext(read('cube.js'), ctx);
  return ctx;
}
const ctx = load();
export const Cube3D = ctx.Cube3D;
export const M = ctx.M;
// results come back as plain Node arrays (the vm context has its own Array, which deepStrictEqual rejects)
const plain = (f) => (...a) => JSON.parse(JSON.stringify(f(...a)));
export const parse = plain(Cube3D.parse), invert = plain(Cube3D.invert), simulate = plain(Cube3D.simulate), orientation = plain(Cube3D.orientation);
export const { solvedPiece, isFront, MOVES } = Cube3D;

// ---- piece groups by home position (math coords: x right, y up, z toward the viewer) ----
const nz = (h) => h.filter((v) => v !== 0).length;
export const isEdge = (s) => nz(s.home) === 2;
export const isCorner = (s) => nz(s.home) === 3;
/** pieces whose home is in layer y = l (1 = top, 0 = middle, -1 = bottom) */
export const inLayer = (l) => (s) => s.home[1] === l && nz(s.home) >= 2;
const mv = (A, v) => [0, 1, 2].map((i) => A[i * 3] * v[0] + A[i * 3 + 1] * v[1] + A[i * 3 + 2] * v[2]);
/** the sticker that started on home face `n` (a unit normal) now points along… (world vector, rounded) */
export const stickerDir = (s, n) => mv(s.R, n).map(Math.round);
/** world → as held: where is a world vector in the cuber's current frame (G = orientation) */
export const heldDir = (G, v) => [0, 1, 2].map((j) => Math.round(G[j] * v[0] + G[3 + j] * v[1] + G[6 + j] * v[2]));
/** position of a piece in the cuber's frame (U = +y, F = +z, R = +x as held now) */
export const heldPos = (s, G) => heldDir(G, s.p);
/** count solved pieces in a group (relative to the centres) */
export const count = (state, group) => {
  const G = orientation(state), g = state.filter(group);
  return { solved: g.filter((s) => solvedPiece(s, G)).length, of: g.length };
};
