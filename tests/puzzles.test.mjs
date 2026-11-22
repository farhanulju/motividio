// engine/puzzles.js: every WCA puzzle (plus FTO) — inverses, move orders, Square-1 shape legality, and real WCA
// scrambles cross-checked against csTimer's own nets (tests/cstimer-ref.mjs; skipped if csTimer is not checked out).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Puzzles, make, plain } from '../engine/lib/puzzle-sim.mjs';
import { loadCstimer, crossCheck, CSTIMER_FACES as F, sq1Theirs, sq1Ours, sq1Slots, sq1Same, clockTheirs } from './cstimer-ref.mjs';

const CELL = ['222', '333', '444', '555', '666', '777', 'pyram', 'skewb', 'minx', 'fto', 'sq1'];
const solvedAfter = (P, s) => P.solved(P.simulate(P.parse(s)));

/** every move the puzzle's notation has (the ones the films and scrambles use) */
const MOVES = {
  '222': "R U F D L B R' U2 F2' Rw x y' z2",
  '333': "R U F D L B R' U2 M E' S2 r u' f x y z'",
  '444': "R U F D L B Rw Uw' Fw2 Dw Lw Bw 2R 2U' 3Rw x y z",
  '555': "R Rw 3Rw 2R 3R Uw2 Dw' Lw Bw F' x' y2",
  '666': "R Rw 3Rw 2R 3R Uw2 3Uw' 3Fw 4Rw x",
  '777': "R Rw 3Rw 4R 2L' 3Dw2 Bw' 3Fw y",
  pyram: "U L R B U' L' R' B' u l r b u' l' r' b'",
  skewb: "R U L B R' U' L' B' x y z",
  minx: "R++ R-- D++ D-- U U' U2 F R' L BR BL2 D DR' DL DBR DBL B y",
  fto: "U F R L D B BR BL U' F' R' L' D' B' BR' BL' Uw Rw'",
  sq1: '(1,0) (0,1) (3,3) (6,0) (0,-6) (-1,-1) / (3,0) / (1,0) /',
};

test('parse rejects moves a puzzle does not have', () => {
  assert.throws(() => make('444').parse('Q'), /unknown move "Q"/);
  assert.throws(() => make('222').parse('3Rw'), /unknown move "3Rw"/, 'a 2×2 has no third layer');
  assert.throws(() => make('444').parse('M'), /unknown move "M"/, 'no middle slice on an even cube');
  assert.throws(() => make('pyram').parse('F'), /unknown move "F"/);
  assert.throws(() => make('minx').parse('R+'), /unknown move "R\+"/);
  assert.throws(() => make('sq1').parse('(1,0) R'), /unknown move "R"/);
  assert.throws(() => make('clock').parse('UR13+'), /more than 6 hours/);
});

test('sticker counts match the real puzzles', () => {
  const want = { '222': 24, '333': 54, '444': 96, '555': 150, '666': 216, '777': 294, pyram: 36, skewb: 30, minx: 132, fto: 72, sq1: 46 };
  for (const id of CELL) assert.equal(make(id).slots.length, want[id], id);
});

test('every move followed by its inverse returns to solved', () => {
  for (const id of CELL) {
    const P = make(id);
    for (const m of P.parse(MOVES[id])) {
      const seq = [m, ...P.invert([m])];
      assert.ok(P.solved(P.simulate(seq)), `${id}: ${m.tok} then ${seq[1].tok}`);
      const rotation = /^[xyz]/.test(m.tok) || (id === '222' && /w/.test(m.tok)); // a 2×2's Rw is the whole cube
      if (!rotation) assert.ok(!P.solved(P.simulate([m])), `${id}: ${m.tok} changes the puzzle`);
    }
    const all = P.parse(MOVES[id]);
    assert.ok(P.solved(P.simulate(all.concat(P.invert(all)))), `${id}: the whole sequence undoes`);
  }
});

test('move orders: N×N face 4, Pyraminx/Skewb/FTO 3, Megaminx 5, Square-1 slash 2', () => {
  const order = (id, tok, n) => {
    const P = make(id);
    for (let k = 1; k <= n; k++) assert.equal(solvedAfter(P, Array(k).fill(tok).join(' ')), k === n, `${id} ${tok} ×${k}`);
  };
  for (const id of ['222', '333', '444', '555', '666', '777']) for (const t of ['R', 'U', 'F', 'D', 'L', 'B']) order(id, t, 4);
  for (const t of ['Rw', '3Rw', '2R', 'Uw']) order('777', t, 4);
  for (const t of ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b']) order('pyram', t, 3);
  for (const t of ['R', 'U', 'L', 'B']) order('skewb', t, 3);
  for (const t of ['U', 'F', 'R', 'L', 'BR', 'BL', 'D', 'B', 'DR', 'DL', 'DBR', 'DBL', 'R++', 'D--']) order('minx', t, 5);
  for (const t of ['U', 'F', 'R', 'L', 'D', 'B', 'BR', 'BL', 'Uw']) order('fto', t, 3);
  order('sq1', '/', 2);
  order('sq1', '(1,0)', 12);
  order('sq1', '(0,1)', 12);
  order('sq1', '(1,1)', 12);
  const C = make('clock');
  for (const t of ['UR1+', 'ALL1-', 'U1+']) for (let k = 1; k <= 12; k++) assert.equal(C.solved(C.simulate(C.parse(Array(k).fill(t).join(' ')))), k === 12, `clock ${t} ×${k}`);
});

test('a whole-puzzle rotation is still solved; a turn after it acts on the face now in that place', () => {
  const P = make('444');
  assert.ok(solvedAfter(P, 'x y2 z\''));
  const st = (s) => P.facelets(P.simulate(P.parse(s)));
  assert.deepEqual(st('y R'), st('B y'), 'after y, R turns the old back face');
  assert.deepEqual(st('x Uw'), st('Fw x'));
  const S = make('skewb');
  assert.ok(solvedAfter(S, 'x y'));
});

test('simulate at a fractional k is part-way through the move', () => {
  const P = make('444'), m = P.parse('R');
  const half = P.simulate(m, 0.5), corner = P.pieces.findIndex((p) => p.c.join() === '1.5,1.5,1.5');
  const c = Puzzles.math.mv(half.R[corner], P.pieces[corner].c);
  assert.ok(Math.abs(c[1] - Math.hypot(1.5, 1.5)) < 1e-9 && Math.abs(c[2]) < 1e-9 && c[0] === 1.5, 'R half-done: the UFR corner is 45° round, straight up');
});

test('Square-1: a slash the shape cannot make is refused, a legal one is not', () => {
  const P = make('sq1');
  assert.doesNotThrow(() => P.simulate(P.parse('/')));
  assert.doesNotThrow(() => P.simulate(P.parse('(3,0) /')), 'quarter turn of the top keeps the cracks lined up');
  assert.doesNotThrow(() => P.simulate(P.parse('(0,3) / (3,-3) /')));
  // from cube shape one 30° turn lines the cracks up and the other does not (edges 30°, corners 60°)
  assert.doesNotThrow(() => P.simulate(P.parse('(1,0) /')));
  assert.doesNotThrow(() => P.simulate(P.parse('(0,-1) /')));
  assert.throws(() => P.simulate(P.parse('(-1,0) /')), /straddles the slice/);
  assert.throws(() => P.simulate(P.parse('(0,1) /')), /straddles the slice/);
  assert.throws(() => P.simulate(P.parse('(2,0) /')), /straddles the slice/);
  assert.throws(() => P.simulate(P.parse('(-1,0) /'), 1.5), /straddles/, 'refused part-way too (a film cannot animate it)');
  // after one slash the shape has changed: the same turn that was legal is now blocked
  assert.doesNotThrow(() => P.simulate(P.parse('/ (2,0)')));
  assert.throws(() => P.simulate(P.parse('/ (-1,0) /')), /straddles/);
  assert.doesNotThrow(() => P.simulate(P.parse('/ (3,0) /')), 'a quarter turn keeps every crack on the slice line');
  assert.doesNotThrow(() => P.simulate(P.parse('/ (3,3) / (-3,0) /')));
});

test('Clock: a front turn moves the 2×2 block by each up pin and the back corners behind them the other way', () => {
  const C = make('clock');
  const s = plain(C.simulate(C.parse('UR1+')));
  assert.deepEqual(s.front, [0, 1, 1, 0, 1, 1, 0, 0, 0]);
  assert.deepEqual(s.back, [11, 0, 0, 0, 0, 0, 0, 0, 0], 'the back UL (behind the front UR) turns back an hour');
  assert.deepEqual(s.pins, [0, 1, 0, 0]);
  const y = plain(C.simulate(C.parse('y2 UR1+')));
  assert.deepEqual(y.back, [0, 1, 1, 0, 1, 1, 0, 0, 0], 'after y2 the moves act on the old back');
  assert.equal(C.simulate(C.parse('y2'), 0.5).flipped, 0.5);
});

// ---------- the independent reference: csTimer ----------
const cst = loadCstimer();
const ref = { skip: cst ? false : 'csTimer not found (npm ci in cubenation-arena-scramble-svc, or set CSTIMER_MODULE)' };
const scrambles = (type, len, n = 8) => { cst.setSeed(`motividio-${type}`); return Array.from({ length: n }, () => cst.getScramble(type, len)); };

test('cross-check vs csTimer: real WCA scrambles give csTimer’s net on every fixed-shape puzzle', ref, () => {
  const runs = [['222', '222so', 0, F.nnn], ['333', '333', 0, F.nnn], ['444', '444wca', 0, F.nnn], ['555', '555wca', 60, F.nnn], ['666', '666wca', 80, F.nnn],
    ['777', '777wca', 100, F.nnn], ['pyram', 'pyrso', 10, F.pyram], ['skewb', 'skbso', 0, F.skewb], ['minx', 'mgmp', 70, F.minx], ['fto', 'ftoso', 0, F.fto]];
  for (const [id, type, len, faces] of runs) {
    const r = crossCheck(make(id), cst, type, scrambles(type, len), faces);
    assert.equal(r.mismatched, 0, `${id}: ${r.mismatched}/${r.total} stickers differ from csTimer`);
  }
});

test('cross-check vs csTimer: the check itself catches a wrong move', ref, () => {
  const prime = (s, f) => s.split(/(\s+)/).map((t) => (t === f ? f + "'" : t === f + "'" ? f : t)).join('');
  assert.ok(crossCheck(make('333'), cst, '333', scrambles('333', 0), F.nnn, (s) => prime(s, 'R')).mismatched > 10);
  assert.ok(crossCheck(make('skewb'), cst, 'skbso', scrambles('skbso', 0), F.skewb, (s) => prime(s, 'U')).mismatched > 10);
  assert.ok(crossCheck(make('minx'), cst, 'mgmp', scrambles('mgmp', 70), F.minx, (s) => s.replace(/U'/g, 'Q').replace(/U\b/g, "U'").replace(/Q/g, 'U')).mismatched > 10);
});

test('cross-check vs csTimer: Square-1 — the same pieces in the same order round both layers, the same middle', ref, () => {
  const P = make('sq1'), M = Puzzles.math;
  // our frame → csTimer's slots, fixed once from the solved puzzle: the top counted from the crack at 75° one way,
  // the bottom from the same crack the other way (csTimer draws the bottom as seen from below)
  const solvedOurs = sq1Ours(P, M, P.simulate([])), solvedTheirs = sq1Theirs(cst, '');
  assert.deepEqual(sq1Slots(solvedOurs.top, 75, 1), solvedTheirs.top);
  assert.deepEqual(sq1Slots(solvedOurs.bottom, 75, -1), solvedTheirs.bottom);
  let compared = 0;
  for (const s of scrambles('sqrs', 0, 20)) {
    const o = sq1Ours(P, M, P.simulate(P.parse(s))), t = sq1Theirs(cst, s);
    const ot = sq1Slots(o.top, 75, 1), ob = sq1Slots(o.bottom, 75, -1);
    assert.ok(sq1Same(ot, t.top), `top after ${s}
 ours ${ot}
 cst  ${t.top}`);
    assert.ok(sq1Same(ob, t.bottom), `bottom after ${s}
 ours ${ob}
 cst  ${t.bottom}`);
    assert.equal(o.midFlipped, t.midFlipped, `middle after ${s}`);
    compared += [...t.top, ...t.bottom].filter((x) => x && x !== '?').length;
  }
  assert.ok(compared > 20 * 15, `compared ${compared} piece places`);
});

test('cross-check vs csTimer: Clock — all 18 dials read the same hour', ref, () => {
  const C = make('clock');
  const read = (dials, flipped) => {
    // csTimer draws the face now toward the viewer on the left, the other (as seen from its own side) on the right
    const byPos = (g) => g.sort((a, b) => a.cy - b.cy || a.cx - b.cx).map((d) => d.hour);
    const near = byPos(dials.filter((d) => d.cx < 187)), far = byPos(dials.filter((d) => d.cx > 187));
    return flipped ? { front: far, back: near } : { front: near, back: far };
  };
  for (const s of scrambles('clkwca', 0, 20)) {
    const ours = plain(C.simulate(C.parse(s))), theirs = read(clockTheirs(cst, s), ours.flipped === 1);
    assert.deepEqual(ours.front.map(Math.round), theirs.front, `front after ${s}`);
    assert.deepEqual(ours.back.map(Math.round), theirs.back, `back after ${s}`);
  }
});
