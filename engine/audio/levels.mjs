#!/usr/bin/env node
/**
 * Voice-over vs bed, per phrase: re-mixes the project and prints every VO phrase's level over everything
 * else (music + SFX + vocal effects, after ducking). Target: ≥ 6 dB. Also writes audio/levels.json.
 *
 *   node engine/audio/levels.mjs projects/<name> [mix options, e.g. --music 0.3]
 *
 * Gains default to audio/score.json → gain (the same ones `npm run score` mixes with), so the table and the
 * rewritten mix.wav match the film's real mix. Flags override them for a what-if.
 */
import { args, projectDir } from '../lib/common.mjs';
import { mix, scoreGains } from './mix.mjs';

const a = args();
const dir = projectDir(a._[0]);
const g = scoreGains(dir);
await mix(dir, { lufs: a.lufs && +a.lufs, music: a.music ?? g.music, sfx: a.sfx ?? g.sfx, vo: a.vo, voxfx: a.voxfx ?? g.voxfx, sfxDuck: !a['no-sfx-duck'], report: true });
