// Node access to engine/puzzles.js — the very models the puzzle films draw with (engine/puzzle3d.js).
//
//   import { Puzzles, make } from '../engine/lib/puzzle-sim.mjs';
//   const P = make('444');
//   const st = P.simulate(P.parse("Rw U2 3Fw'"));
//   P.solved(st); P.facelets(st);
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../puzzles.js', import.meta.url), 'utf8');
const ctx = { console, Math };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx, { filename: 'engine/puzzles.js' });
export const Puzzles = ctx.Puzzles;
export const make = (id) => Puzzles.make(id);
/** plain Node copy of a vm value (the vm context has its own Array, which deepStrictEqual rejects) */
export const plain = (v) => JSON.parse(JSON.stringify(v));
