// engine/cube.js: move notation, whole-cube rotations (x y z), solved-relative-to-centres, the front-view guard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cube3D, M, parse, invert, simulate, orientation, solvedPiece, isFront, count, inLayer, heldPos } from '../engine/lib/cube-sim.mjs';

const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const allSolved = (st) => { const G = orientation(st); return st.every((s) => solvedPiece(s, G)); };
const same = (a, b) => a.every((s, i) => s.p.every((v, j) => v === b[i].p[j]) && s.R.every((v, j) => v === b[i].R[j]));

test('parse reads primes, doubles and rotations; rejects unknown moves', () => {
  assert.deepEqual(parse("R U' F2 y x' z2 U’").map((m) => [m.face, m.turns]), [['R', 1], ['U', -1], ['F', 2], ['y', 1], ['x', -1], ['z', 2], ['U', -1]]);
  assert.throws(() => parse('Q'), /unknown move "Q"/);
  assert.throws(() => parse('R3'), /unknown move "R3"/);
});

test('a rotation alone leaves the cube solved (relative to its centres) but moves every cubie', () => {
  for (const r of ['x', 'y', 'z', "x'", 'y2', "z'"]) {
    const st = simulate(parse(r));
    assert.ok(allSolved(st), `${r} keeps it solved`);
    assert.notDeepEqual(orientation(st), ID, `${r} turns the whole cube`);
  }
  assert.deepEqual(orientation(simulate(parse('y y y y'))), ID);
  assert.deepEqual(orientation(simulate(parse("x x'"))), ID);
});

test('rotation directions follow R (x), U (y), F (z)', () => {
  // y follows U: the face that was on the right comes to the front
  const G = orientation(simulate(parse('y')));
  const st = simulate(parse('y'));
  const rCentre = st.find((s) => s.home.join() === '1,0,0');
  assert.deepEqual(rCentre.p, [0, 0, 1], 'after y the old R centre is in front');
  const fx = simulate(parse('x')).find((s) => s.home.join() === '0,0,1');
  assert.deepEqual(fx.p, [0, 1, 0], 'after x the old F centre is on top');
  const uz = simulate(parse('z')).find((s) => s.home.join() === '0,1,0');
  assert.deepEqual(uz.p, [1, 0, 0], 'after z the old U centre is on the right');
  assert.ok(G);
});

test('moves after a rotation act on the face now in that position (the cuber’s view)', () => {
  // y then R turns the old back face, which now sits on the right: same as B then y
  assert.ok(same(simulate(parse('y R')), simulate(parse('B y'))));
  assert.ok(same(simulate(parse('y R U R\' U\'')), simulate(parse("B U B' U' y"))));
  assert.ok(same(simulate(parse('x U')), simulate(parse('F x'))));
  assert.ok(same(simulate(parse('z U')), simulate(parse('L z'))));
  assert.ok(same(simulate(parse("y' F")), simulate(parse("L y'"))));
});

test('R U R’ U’ six times returns the cube to solved; fewer does not', () => {
  const sexy = "R U R' U' ";
  for (let n = 1; n <= 6; n++) assert.equal(allSolved(simulate(parse(sexy.repeat(n)))), n === 6, `${n} reps`);
});

test('invert undoes any sequence, rotations included', () => {
  const seq = parse("R U y F' x2 L D2 z' B");
  assert.ok(allSolved(simulate(seq.concat(invert(seq)))));
  assert.deepEqual(orientation(simulate(seq.concat(invert(seq)))), ID);
});

test('solvedPiece ignores how the cube is held but sees a twisted corner', () => {
  const st = simulate(parse("y2 R U R' U'"));
  assert.equal(count(st, inLayer(-1)).solved < 8, true, 'the trick disturbs a bottom corner');
  const rot = simulate(parse('y2 x'));
  assert.equal(count(rot, inLayer(1)).solved, 8);
  const G = orientation(rot);
  assert.deepEqual(heldPos(rot.find((s) => s.home.join() === '1,1,1'), G), [1, 1, 1]);
});

test('simulate at a fractional k is part-way through the next move', () => {
  const st = simulate(parse('R'), 0.5);
  const c = st.find((s) => s.home.join() === '1,1,1');
  assert.ok(Math.abs(Math.hypot(c.p[1], c.p[2]) - Math.SQRT2) < 1e-9 && Math.max(Math.abs(c.p[1]), Math.abs(c.p[2])) > 1.4, 'corner is mid-arc (45 deg)');
});

test('isFront: the default 3/4 view and its mirror are front; the side and back are not', () => {
  assert.ok(isFront({ rx: -28, ry: -42 }));
  assert.ok(isFront({ rx: -20, ry: 30 }));
  assert.ok(isFront({ rx: 38, ry: -42 }), 'tilted to show the bottom is still front');
  assert.ok(!isFront({ rx: -28, ry: -222 }), 'v3’s last layer: filmed from the back');
  assert.ok(!isFront({ rx: -28, ry: -942 }), '-942 is -222 again');
  assert.ok(!isFront({ rx: -28, ry: -90 }), 'side view');
  assert.ok(!isFront({ rx: -28, ry: -42, rz: 180 }), 'upside down');
  assert.ok(isFront({ rx: -28, ry: 318 }), '318 is -42');
});

test('play({ notation: true }) throws when the camera is not in front, in either call order', () => {
  const cube = Cube3D.create({ parent: { appendChild() {} }, style: 'academy' });
  const frame = (t) => { M.frame++; M.t = t; };
  frame(1); cube.pose({ rx: -28, ry: -42 });
  assert.doesNotThrow(() => cube.play(parse('R U'), 1, { notation: true }));
  frame(2); cube.pose({ rx: -28, ry: -222 });
  assert.throws(() => cube.play(parse('R U'), 1, { notation: true }), /at 2\.00s.*not in front.*= 138.*turn the cube with y/s);
  frame(3); cube.pose({ rx: -28, ry: -222 });
  assert.doesNotThrow(() => cube.play(parse('R U'), 1), 'no notation on screen: any angle is fine');
  frame(4); cube.pose({ rx: -28, ry: -42 }); cube.play(parse('R U'), 1, { notation: true });
  assert.throws(() => cube.pose({ rx: -28, ry: -222 }), /not in front/, 'pose after play in the same frame is checked too');
  frame(5); assert.doesNotThrow(() => cube.pose({ rx: -28, ry: -222 }), 'a new frame without notation is free');
});

test('project: the centre lands on the pose point; the R face is on the right and nearer in the 3/4 view', () => {
  const cube = Cube3D.create({ parent: { appendChild() {} }, size: 300, perspective: 3000 });
  M.frame++;
  cube.pose({ x: 500, y: 400, rx: -28, ry: -40 });
  const c = cube.project([0, 0, 0]);
  assert.ok(Math.abs(c.x - 500) < 1e-9 && Math.abs(c.y - 400) < 1e-9);
  const r = cube.project([1.5, 0, 0]), l = cube.project([-1.5, 0, 0]), u = cube.project([0, 1.5, 0]);
  assert.ok(r.x > 500 && l.x < 500, 'R right, L left');
  assert.ok(r.z > 0 && l.z < 0, 'R toward the viewer, L away');
  assert.ok(u.y < 400 && u.z > 0, 'U above and tilted toward the viewer');
  cube.pose({ x: 0, y: 0, rx: 0, ry: 0, s: 2 });
  const f = cube.project([0, 0, 1.5]);
  assert.ok(Math.abs(f.x) < 1e-9 && f.z === 300 && f.f > 1, 'front centre straight ahead, scaled by s');
});
