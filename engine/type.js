/*
 * Letter-level kinetic type (studio/effects.md › Type: letters and words move on their own; text never appears or
 * fades as a block). Load after /engine/runtime.js. Every function is a pure function of t: call it every frame
 * (frames render out of order).
 *
 *   TYPE.split(el)                         wrap each word and letter in spans → { words, chars }
 *   TYPE.measure(text, cls)                where each letter sits when `text` is set in CSS class `cls`
 *   TYPE.line(parent, cls, states, map)    one set of letter spans that glides between several strings (letter swap,
 *                                          word cycle); you drive the spans with pos(id, key)
 *   TYPE.board(el, n, opts)                split-flap board of n tiles; board.update(t, [{t, text}, ...])
 *   TYPE.scramble(el, t, t0, text, opts)   letters cycle random glyphs and lock in, left to right (mono fonts only)
 *   TYPE.wordsIn(words, t, t0, opts)       words fly in from alternating sides, stretched along their path
 *   TYPE.jiggle(chars, t, t0, opts)        per-letter overshoot-and-wobble settle (end card, one payoff: ≤ 2 per film)
 *   TYPE.fall(chars, t, t0, opts)          letters peel off and fall with gravity and spin
 *   TYPE.rise(el, t, t0, opts)             masked line rise: el contains .m > span lines
 *   TYPE.hash(a, b, c)                     deterministic random in [0, 1)
 *
 * Look: tiles read --flap-bg / --flap-fg / --flap-font from the page (defaults: near-black tile, paper letters,
 * the page font). Size with --tw --th --tr --fs --gap.
 */
(function () {
  const css = `
  .flap { display:flex; gap:var(--gap,10px); }
  .flap .tile { position:relative; flex:none; width:var(--tw,96px); height:var(--th,136px); border-radius:var(--tr,10px); background:var(--flap-bg,#1b1714);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.07), inset 0 -2px 0 rgba(0,0,0,.35), 0 14px 30px -14px rgba(0,0,0,.7); perspective:420px; overflow:hidden; }
  .flap .leaf { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-family:var(--flap-font,inherit); font-weight:800;
    font-size:var(--fs,100px); line-height:1; letter-spacing:-.02em; color:var(--flap-fg,#FAF7F2); backface-visibility:hidden; transform-origin:50% 50%; }
  .flap .seam { position:absolute; left:0; right:0; top:50%; height:2px; margin-top:-1px; background:rgba(0,0,0,.6); box-shadow:0 1px 0 rgba(255,255,255,.05); }
  .flap .sh { position:absolute; inset:0; background:#000; opacity:0; pointer-events:none; }
  .tl-line { position:absolute; left:0; top:0; }
  .tl-line > span { position:absolute; left:0; top:0; display:block; white-space:pre; transform-origin:50% 85%; }  /* no will-change: these letters rescale (stale raster in renders) */
  .ty-w { display:inline-block; white-space:pre; } .ty-c { display:inline-block; }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const T = (window.TYPE = {});
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  T.hash = (a, b = 0, c = 0) => {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  T.glyph = (a, b, c, set = GLYPHS) => set[Math.floor(T.hash(a, b, c) * set.length)];

  // A letter at rest gets transform 'none', not an identity transform: after frames where it was stretched, rotated or
  // far away, Chrome keeps the letter's raster from that other frame and its edges land ~1 px off, so the frame depends
  // on render order (verify fails). Dropping the transform drops the layer.
  const rest = (el, o = 1) => { el.style.transform = 'none'; el.style.opacity = o; el.style.filter = 'none'; };

  /** Wrap each word (and its letters) of el in spans; returns { words, chars }. Call once, at build time. */
  T.split = (el) => {
    el = M.$(el);
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="ty-w">${[...w].map((c) => `<span class="ty-c">${c}</span>`).join('')}</span>`).join(' ');
    return { words: [...el.querySelectorAll('.ty-w')], chars: [...el.querySelectorAll('.ty-c')] };
  };

  /** Where each letter of `text` sits when set in class `cls` (letters as separate spans, like the render). */
  T.measure = (text, cls) => {
    const d = document.createElement('div');
    d.className = cls;
    d.style.cssText += ';position:absolute;left:-99999px;top:0;white-space:pre;visibility:hidden;display:block;width:auto';
    [...text].forEach((c) => { const s = document.createElement('span'); s.textContent = c; s.style.display = 'inline-block'; s.style.whiteSpace = 'pre'; d.appendChild(s); });
    document.body.appendChild(d);
    const sp = [...d.children];
    const out = { text, w: d.offsetWidth, h: d.offsetHeight, x: sp.map((s) => s.offsetLeft), cw: sp.map((s) => s.offsetWidth) };
    d.remove();
    return out;
  };

  /**
   * One set of letter spans for several strings (`states`: {key: text}). `map` decides which span each letter of
   * each state uses: map[key] = array of span ids per letter (same length as the text; null = a letter of its own).
   * Spans not used by a state are absent from it (let them fall out / drop in). Returns
   * { el, spans, L (layouts by key), pos(id, key) -> {x centred on 0, w, ch} | null }.
   * Letter swap recipe: shared ids glide (0.3 s snap), absent ids fall, new ids drop in on a spring, staggered
   * 0.05–0.07 s; a changed letter (h → H) flips on X and swaps at the half-turn.
   */
  T.line = (parent, cls, states, map) => {
    const el = document.createElement('div'); el.className = 'tl-line ' + cls; M.$(parent).appendChild(el);
    const ids = new Set(); Object.values(map).forEach((a) => a.forEach((id) => id != null && ids.add(id)));
    const spans = {};
    [...ids].forEach((id) => { const s = document.createElement('span'); s.className = 'ch'; el.appendChild(s); spans[id] = s; });
    const L = {};
    const ready = document.fonts.ready.then(() => { Object.entries(states).forEach(([k, txt]) => { L[k] = T.measure(txt, cls); }); });
    M.wait(ready);
    const pos = (id, key) => { const i = map[key].indexOf(id); if (i < 0) return null; const l = L[key]; return { x: l.x[i] - l.w / 2, w: l.cw[i], ch: states[key][i] }; };
    return { el, spans, L, pos, ready };
  };

  /** Split-flap board: n tiles; update(t, states) with states [{t, text}] in time order (the first is the start). */
  T.board = (el, n, { flips = 3, each = 0.045, step = 0.07, seed = 1 } = {}) => {
    el = M.$(el); el.classList.add('flap');
    const tiles = Array.from({ length: n }, () => {
      const d = document.createElement('div'); d.className = 'tile';
      d.innerHTML = '<div class="leaf"></div><i class="seam"></i><i class="sh"></i>';
      el.appendChild(d); return d;
    });
    const pad = (s) => { s = s.toUpperCase(); const l = Math.max(0, Math.floor((n - s.length) / 2)); return (' '.repeat(l) + s).padEnd(n, ' ').slice(0, n); };
    return {
      el, tiles,
      update(t, states) {
        let k = 0; states.forEach((s, i) => { if (t >= s.t) k = i; });
        const cur = pad(states[k].text), prev = k ? pad(states[k - 1].text) : cur, t0 = states[k].t;
        tiles.forEach((tile, i) => {
          const leaf = tile.firstChild, sh = tile.lastChild, a = prev[i], b = cur[i];
          let ch = b, rx = 0, dark = 0;
          if (k > 0 && a !== b) {
            const u = (t - t0 - i * each) / step;
            if (u < 0) ch = a;
            else if (u < flips) {
              const f = Math.floor(u), ph = u - f;
              const seq = (j) => (j <= 0 ? a : j >= flips ? b : T.glyph(seed + k, i, j));
              ch = ph < 0.5 ? seq(f) : seq(f + 1);
              rx = ph < 0.5 ? -ph * 180 : (1 - ph) * 180;
              dark = Math.sin(ph * Math.PI) * 0.55;
            }
          }
          if (leaf.textContent !== ch) leaf.textContent = ch;
          leaf.style.transform = `rotateX(${rx}deg)`;
          sh.style.opacity = dark;
        });
      },
    };
  };

  /** Scramble-in: each letter cycles random glyphs, then locks; left to right. `from` scrambles out of a previous text. */
  T.scramble = (el, t, t0, text, { each = 0.025, dur = 0.22, rate = 0.045, from = '', set = GLYPHS, seed = 5 } = {}) => {
    el = M.$(el);
    const n = Math.max(text.length, from.length);
    let out = '';
    for (let i = 0; i < n; i++) {
      const a = t0 + i * each, b = a + dur, c = text[i] ?? '';
      if (t < a) out += from[i] ?? '';
      else if (t >= b) out += c;
      else out += c === ' ' ? ' ' : T.glyph(seed, i, Math.floor(t / rate), set);
    }
    if (el.textContent !== out) el.textContent = out;
  };

  /** Words fly in from different sides, stretched 2–3× along their path, blurred only while moving; word i lands at t0 + i*each + dur. */
  T.wordsIn = (words, t, t0, { each = 0.32, dur = 0.42, dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]], dist = 900 } = {}) => {
    words.forEach((w, i) => {
      const p = M.tw(t, t0 + i * each, t0 + i * each + dur, 'outExpo');
      const [dx, dy] = dirs[i % dirs.length], k = 1 - p;
      const stretch = 1 + 2.2 * k * k;
      M.set(w, { x: dx * dist * k, y: dy * dist * 0.7 * k, sx: dx ? stretch : 1 / Math.sqrt(stretch), sy: dy ? stretch : 1 / Math.sqrt(stretch),
        o: M.clamp(p * 4), blur: 18 * k * k });
      if (k === 0) rest(w);
    });
  };

  /** Per-letter jiggle settle: each letter overshoots and wobbles on its own spring (≤ 2 per film; the end card counts). */
  T.jiggle = (chars, t, t0, { each = 0.045, dur = 0.75, drop = 90, rot = 14, seed = 3 } = {}) => {
    const rnd = M.rand(seed), sp = M.ease.spring(0.6);
    chars.forEach((c, i) => {
      const sgn = rnd() > 0.5 ? 1 : -1, amp = 0.7 + rnd() * 0.6;
      const u = M.clamp((t - t0 - i * each) / dur);
      const s = sp(u);
      if (u >= 1) { rest(c); return; }
      M.set(c, { y: (1 - s) * drop * amp, r: (1 - s) * rot * sgn * amp, sy: 1 + (1 - s) * 0.25, sx: 1 - (1 - s) * 0.12, o: M.clamp(u * 6) });
    });
  };

  /** Letters peel off and fall (gravity: y grows with time squared; spin up to ±260°). Before t0 they rest in place. */
  T.fall = (chars, t, t0, { each = 0.03, seed = 9 } = {}) => {
    const rnd = M.rand(seed);
    chars.forEach((c, i) => {
      const u = Math.max(0, t - t0 - i * each), r = (rnd() - 0.5) * 2;
      if (u <= 0) { rest(c); return; }
      M.set(c, { x: r * 120 * u, y: 1800 * u * u - 160 * u, r: r * 260 * u, o: 1 - M.clamp((u - 0.45) / 0.3) });
    });
  };

  /** Masked line rise: lines rise out of their own baseline (0.1 s apart); `out` = when they leave upward, faster. */
  T.rise = (el, t, t0, { each = 0.1, dur = 0.5, out = null } = {}) => {
    [...M.$(el).querySelectorAll('.m > span')].forEach((s, i) => {
      const p = M.tw(t, t0 + i * each, t0 + i * each + dur, 'outExpo');
      const q = out == null ? 0 : M.tw(t, out + i * 0.05, out + i * 0.05 + 0.3, 'inCubic');
      if (p === 1 && q === 0) rest(s); else M.set(s, { y: (1 - p) * 110 - q * 110, o: 1 });
    });
  };
})();
