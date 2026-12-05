#!/usr/bin/env node
/**
 * Motion meter: how much of the screen changes, and for how long it stands still.
 *
 *   node engine/motion.mjs projects/<name> [--format 9x16] [--pace fast|story] [--end-card 1.5]
 *       renders a small draft (10 fps, quarter size, no audio) to out/draft/<name>-motion.mp4, then measures it
 *   node engine/motion.mjs <file.mp4> [...]
 *       measures finished videos (references, renders): use it on a reference to learn its energy
 *
 * Per 0.1 s step (160×90 grey): the share of pixels that changed. Reports
 *   avg      average share of the screen changing per 0.1 s
 *   still    share of steps where under 1% changes (the end card is left out)
 *   longest  longest run of still steps, in seconds (the end card is left out)
 *   per-sec  average change for each second, to find the dead stretches
 *
 * Why: product films that felt "boring" and "lazy" to a client changed 3–10% of the screen per 0.1 s and stood still
 * 36–81% of the time with 3–5 s holds. The references the client loved change 11–21%, stand still 0–23% of the time
 * and never hold longer than ~1.4 s. Targets and the reasoning: studio/storytelling.md › Pace and energy.
 *   --pace fast  (default: music-led films, showreels, ads)            avg ≥ 12%, still ≤ 20%, longest ≤ 1.0 s
 *   --pace story (voice-led films and tutorials with reading time)    avg ≥ 8%,  still ≤ 20%, longest ≤ 1.0 s
 *   --end-card <s>  the end card may hold this long (default 1.5 s; longer when the end line is spoken over it)
 * Exit code 2 when a film is under target.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, args as parseArgs, projectDir } from './lib/common.mjs';

const a = parseArgs();
const W = 160, H = 90, N = W * H;
const PACE = a.pace || 'fast';
const ENDCARD = a['end-card'] != null ? +a['end-card'] : 1.5;
const TARGET = PACE === 'story' ? { avg: 8, still: 20, longest: 1.0 } : { avg: 12, still: 20, longest: 1.0 };

function measure(file) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=10,scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
  const n = Math.floor(raw.length / N), ch = [];
  for (let i = 1; i < n; i++) {
    let c = 0;
    for (let p = 0; p < N; p++) if (Math.abs(raw[i * N + p] - raw[(i - 1) * N + p]) > 12) c++;
    ch.push(c / N);
  }
  // the end card may hold, so the last ENDCARD seconds are left out of the still checks
  let run = 0, best = 0;
  const body = ch.slice(0, Math.max(1, ch.length - Math.round(ENDCARD * 10)));
  for (const x of body) { run = x < 0.01 ? run + 1 : 0; best = Math.max(best, run); }
  // where the still stretches are (≥ 0.6 s), to know which beats need a move
  const runs = []; let r0 = -1;
  ch.forEach((x, i) => { if (x < 0.01) { if (r0 < 0) r0 = i; } else { if (r0 >= 0 && i - r0 >= 6) runs.push([r0 / 10, i / 10]); r0 = -1; } });
  if (r0 >= 0 && ch.length - r0 >= 6) runs.push([r0 / 10, ch.length / 10]);
  const secs = [];
  for (let s = 0; s < ch.length; s += 10) secs.push(Math.round(100 * ch.slice(s, s + 10).reduce((x, y) => x + y, 0) / Math.min(10, ch.length - s)));
  const avg = 100 * ch.reduce((x, y) => x + y, 0) / ch.length;
  const still = 100 * body.filter((x) => x < 0.01).length / body.length;
  return { file: path.basename(file), seconds: +(n / 10).toFixed(1), avg: +avg.toFixed(1), still: Math.round(still), longest: best / 10, perSecond: secs.join(' '), runs };
}

if (!a._.length) { console.error('usage: node engine/motion.mjs projects/<name> [--format f] [--pace fast|story] [--end-card s] | <file.mp4> ...'); process.exit(1); }
let fail = false;
for (const arg of a._) {
  let file = arg;
  if (!arg.endsWith('.mp4')) {
    const dir = projectDir(arg), name = path.basename(dir);
    file = path.join(dir, 'out', 'draft', `${name}${a.format ? '-' + a.format : ''}-motion.mp4`);
    const argv = [path.join(ROOT, 'engine/render.mjs'), dir, '--fast', '--fps', '10', '--scale', '0.25', '--no-audio', '--workers', '4', '--out', file, '--overwrite'];
    if (a.format) argv.push('--format', a.format);
    // the draft render refreshes audio/cues.json with its own fps; keep the project's real cue sheet
    const cues = path.join(dir, 'audio', 'cues.json'), before = fs.existsSync(cues) ? fs.readFileSync(cues) : null;
    try { execFileSync('node', argv, { stdio: ['ignore', 'ignore', 'inherit'], cwd: ROOT }); }
    finally { if (before) fs.writeFileSync(cues, before); else fs.rmSync(cues, { force: true }); }
  }
  const r = measure(file);
  const ok = r.avg >= TARGET.avg && r.still <= TARGET.still && r.longest <= TARGET.longest;
  if (!ok) fail = true;
  console.log(`${ok ? 'PASS' : 'LOW '} ${r.file}  ${r.seconds}s  avg ${r.avg}%  still ${r.still}%  longest ${r.longest}s`);
  console.log(`     per second: ${r.perSecond}`);
  if (r.runs.length) console.log(`     still: ${r.runs.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)}s`).join(', ')}`);
}
console.log(`targets (${PACE}): avg ≥ ${TARGET.avg}%, still ≤ ${TARGET.still}%, longest still ≤ ${TARGET.longest}s (end card ${ENDCARD}s excluded)`);
process.exit(fail ? 2 : 0);
