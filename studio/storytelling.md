# Storytelling, hooks and retention

How a film earns the next second, and the one after that. `motion-rules.md` is the render contract and the look;
this file is the **story and energy** layer on top of it. The toolbox of moves lives in `effects.md`.

Where this comes from: a long run of client-reviewed product films (ads, launch films, feature films, a TV loop) and
a scored study of ~50 widely shared code-made motion videos, rebuilt from written briefs and compared side by side
with the originals. The rules below are the ones that held up across rounds of feedback. Numbers are measured, not
guessed.

---

## 1. The three findings that changed everything

1. **"Boring" is measurable.** Films the client called boring, lazy and "PowerPoint" changed 3–10% of the screen per
   0.1 s and stood still 36–81% of the time, with 3–5 s holds. The references the client loved change **11–21%**,
   stand still **0–23%** of the time and never hold still longer than **~1.4 s**. Measure every film:
   `npm run motion -- projects/<p>` (section 4).
2. **Restrain the decoration, never the motion.** When liked effects (screen shake, tilts, gradients, per-letter
   jiggles) were used in every film every few seconds, a liked effect became a hated one within a round. The note was
   always "if you use this effect, do it like this", never "use this effect". So: a lot of motion, very little
   decoration (section 7).
3. **Each beat grows out of the last.** In every favourite reference, a new idea arrives every 1–1.5 s and each one is
   made *from* the previous one (word → pill → button → photo → grid → phone). Cutting to an unrelated layout is what
   makes a film feel like slides.

---

## 2. Plan the story before any pixel

- **One sentence, then a chain of causes.** Write the film in one sentence, then as beats where each happens
  *because of* the one before ("she asks → he has to call the supplier → he loses the morning"). A beat that doesn't
  move the chain is cut, however good it looks. Test: someone who watched once can retell it in one sentence.
- **Beginning, turn, end.** The problem; the turn (the product, the trick, the insight); the life after.
- **A motif that returns and changes.** A clock that ticks forward, a date, a counter, a status, a hero object. It ties
  the beats together and pays off at the end ("Calls today: 4 → 0"; a solve timer that finally stops under 10 s).
- **Every scene has a stated job.** A film was rejected outright because it "doesn't have a purpose". For every beat,
  write in the shot list: what the viewer should understand, what carries over from the last beat, and the reason for
  every move. A move without a reason is cut. Ask of each animation: *why am I doing this, what does it communicate?*
- **Follow one concrete sample case** through every step: the same order number, product and amounts; the same scramble
  and solve. Numbers must add up for someone who pauses (a missing tax row was caught because the total didn't match).
- **Show the map, then walk it.** For multi-step stories: one overview beat of all steps, then numbered chapter kickers
  that match it ("1 · Configure" … "6 · Service"). The kicker swaps before the headline.
- **Depth, then breadth, then effort, then ask.** After walking one case in depth: a fast breadth montage ("and that's
  just the start…"), an effort reducer ("live in a day" checklist), then the CTA.
- **Proof after the journey.** A problem cloud placed *after* the walkthrough gives the payoff line its proof: problem
  notes fill the frame at three depths, the hero cuts one clean path through, the notes blow out on the hit.
- **Check every claim against a source.** Keep a claims table; a claim you can't confirm ships with a ready alternate.
  Copy must never contradict the screen ("covered for years" over a screen that says "1 year" was cut).
- Without a voice-over, the pictures and on-screen words carry the whole story alone.

### Story shapes that worked
| The story is… | Do this |
|---|---|
| **"Many"** (many customers, orders, products, cases) | A wall or grid where every cell holds something real, one consistent style, running off every edge. A third to half of the cells change in any second, as a wave from the focal cell. The wall tilts as one plane and drifts. |
| **"One"** (one order, one status, one solve) | One carried element goes through the whole film and changes shape. The camera follows it; other things move only in reaction to it. |
| **Problem → answer** | Problem beats are crowded, repetitive, pushing outward (echo rows, piles, a wall of questions). Answer beats collapse into one ordered thing (one line, one status, one screen). Keep the pace in both halves: calm comes from order, not from stopping. |
| **A day / a process over time** | A clock, calendar or counter as motif, ticking in every scene; its last value is the payoff. Before/after: play the old way at its real pace, rewind (the clock spins back), replay it with the product. The same moments return, changed. |
| **Before / after with a stand-in** | A physical stand-in for stress: the coffee gone cold vs still warm; buried in paper to the chin vs a desk that clears on the click. |
| **Skit / social** | Real-life lessons first, the product as the last item; or part 1 chaos, part 2 the same task with the product in 20 s. A casual pivot ("anyway — run a store? try X") lands better than a sales line. |
| **Explaining a fast skill** | Once at true speed, then replayed slowly with a real clock and a stage bar; grey out everything the expert isn't thinking about. |
| **Several features (showreel)** | A fixed overlay names each chapter (corner brackets, a "02 — STATUS" tag that decodes, a timecode) and stays put while the world moves. Each chapter hands one object to the next. |

---

## 3. Hooks: the first second

- **The hero acts in frame 1.** A calm opening (a panel opens, a note drops) scored lower than one where the hero
  motif does something surprising immediately. Never fade up from nothing; shots enter already moving.
- **Give the first seconds a clock.** E.g. a sheet folding into the logo in three folds with a "01/03 → 03/03" counter:
  the viewer stays to see it finish.
- **Openings that hold attention** (pick one per film):
  - the viewer's own question, answered by the picture in the first 2 s;
  - an extreme close-up that pulls back 3–4× as the scene builds around it;
  - one number or one chart, then pull back to the whole world;
  - entering mid-sentence on an insider insight;
  - an ambiguous image whose question stays open until the CTA;
  - something absurd crossing the background while the speaker carries on unbothered (the content after it must
    then be good).
- **No "Meet X" kicker.** The intro is the mark, or the hook itself.
- **Frame 0 is a clean picture with no words.** Players show it before playback and while loading. Always design it,
  and design the thumbnail separately (a frame grab once caught a tap ripple).

---

## 4. Pace and energy

- **Choose the pace for this film, write it in the shot list, keep it.** Each beat shows one thing (a word, a number,
  a picture, a UI change) and is transformed or gone before it gets old.
  - 0.5–1 s: punchy ads, kinetic-type openers, montages of "many";
  - 1–1.5 s: most product films (a 20 s film then has 12–16 beats);
  - 2–4 s: explainers, tutorials, moments the viewer must read or follow.
  A film may change pace on purpose: speed up toward the payoff, slow down for the turn.
- **Long beats are not still beats.** No finished frame holds longer than 1 s (the end card up to 1.5 s, or the length
  of an end line spoken over it). If the viewer needs time to read, keep the camera drifting and something small alive.
- **Moves are snappy:** 0.15–0.35 s, fast start, slow settle, 3–10% overshoot. Overlap moves and vary their timing;
  nothing moves in mechanical lockstep.
- **Beat grid:** 120–128 BPM (one beat ≈ 0.47–0.5 s). Without music, keep the same grid.
- **Accelerate into the payoff.** Repeat with escalation: the same action three times, faster each time (1.5 s, 1 s,
  0.6 s) so the third reads as "and so on, every time". A montage that speeds up until a new card lands every frame,
  then slams.
- **The motion meter is a gate** (`npm run motion -- projects/<p>`):

  | Pace | avg change / 0.1 s | still steps | longest still | use for |
  |---|---|---|---|---|
  | `fast` (default) | ≥ 12% | ≤ 20% | ≤ 1.0 s | ads, launch films, showreels, music-led |
  | `story` | ≥ 8% | ≤ 20% | ≤ 1.0 s | voice-led explainers and tutorials with reading time |

  Loved references: 11–21% / 0–23% / 0.3–1.4 s. The meter prints the still stretches; give each one a move. Run it on
  a reference MP4 too, to learn the energy you're aiming at.
- **Retention killers:** loading screens, in-between steps, "and then we click Save" filler. Cut straight from the
  action to its result. In real screen recordings keep taps at real speed and speed up the waits, scaled so each clip
  ends exactly on its scene length.
- **Size the film from actions, not seconds.** A long generated take stretched too little action; the faster half-length
  version was approved.

---

## 5. Continuity: one continuous thought

- **Something carries across every transition.** The word squashes into a pill; the pill opens into a menu; the menu
  item becomes a photo; the photo shrinks into a grid cell; the grid collapses into a phone. Never cut to an unrelated
  layout. A hard cut may swap the background while the carried object stays put.
- **A transformation must really transform.** The viewer watches A's content turn into B's: letters squash and
  re-form into the button's word; the photo keeps showing the same picture while its frame becomes a phone screen.
  Hiding A and showing B in its place reads as fake.
- **Nothing collides.** Text never lands on text or UI. Outgoing text leaves at least 0.3 s before new text lands in
  the same area; in a morph, the old label is gone before the new one arrives. Gate: `npm run overlap -- projects/<p>`.
- **One world per shot.** When the camera pans, it shows neighbouring parts of one design that stitch into a whole.
  (A rebuild that showed two unrelated phones on opposite sides of the frame failed for exactly this.) Carried objects
  keep their position, size and colour between frames.
- **Build more than the camera shows.** Design the whole page, wall or desk even if the camera crosses a corner of it.
  Finish you don't consciously notice reads as quality.
- **Loops:** the last frame equals the first, cursor position and speed included.

---

## 6. Craft that reads as expensive

- **Move the lens, not only the props.** Build every scene inside a world container and move it with `K.camera`: at
  least a 2–5% drift or push per shot; transitions move the whole world (push, pull, dive, slide, tilt). Never move
  twenty elements by hand to fake a pan. Our early rebuilds almost never moved the viewport; that was the first note.
- **Things live in 3D space.** They tilt, recede, approach, move at angles (`M.set` `rx`/`ry`/`tz`, `K.camera` `rx`/`ry`).
  But anything the viewer must read sits flat, and a group shares one angle.
- **Text never appears or fades as a block.** Letters and words arrive, settle, swap and leave on their own
  (`engine/type.js`, `effects.md › Type`).
- **Things leave by moving:** fly out, fall, flip, morph into the next thing, break apart. A film made only of block
  fades and slides is a slideshow, however exact the screens are.
- **Big.** Headline words 120–260 px (at 1080p), heavy, 2–4 words per beat, filling a large part of the width; contrast
  them with small, crisp detail. UI is either huge and cropped on purpose, or small inside a big world, never mid-size
  on an empty background.
- **Patterns run off every edge.** Grids, walls, rows of photos, calendars, lists fill the frame and keep going past it,
  so the viewer is inside the pattern. If text needs room, the pattern still runs off at least three edges. Prefer more,
  smaller tiles (6–10 across), many of them moving. **Vary repeated things:** each column of a wall tilted its own way,
  each row a little different. Uniform rows read lifeless.
- **Screens are full.** Crop UI to the part that matters so text is ~26–30 px on a 1080p frame: no empty panels, grey
  placeholder space or half-empty tables. Mark the control in use with one ring. Live, moving UI beats static screenshots;
  the real product really being used beats a stylised copy.
- **Every scene has a designed backdrop:** a full-bleed palette colour switching with the beats, full-bleed photography
  of where the story happens, or a wall of real things. Never a card floating on a plain background.
- **Opacity in gradients.** A surface that is partly transparent, with the transparency varying across it (`mask`),
  reads richer than one flat opacity value. Used to guide the eye, not as a wash.
- **Pictures:** real product photos, real UI, matching photography; one treatment for all (light, grade, crop). Never
  hand-draw what should be a photograph; draw only UI, icons, diagrams, line art and type. **No AI-generated stills of
  people** (faces, figures, hands): they read frozen and make the whole film look generated. Tell a person's story
  through their things, places, screens and words (the empty spot on the rug, the ringing phone, the message they almost
  send). Real footage, or a rigged 3D character that actually moves, are the exceptions.
- **Emphasis** is one smooth hand-drawn loop or underline with a tapered nib, drawn around the element's real layout box
  on the spoken word; or it happens inside the UI (a row warms, a value turns green, a count lands). Never a jittery
  squiggle.
- **Notifications stack:** a new one pushes the others down; none silently drop off.
- **Keep it smooth in preview:** blur only on a few small elements briefly; transforms and opacity only; ≤ ~150 moving
  elements; a pre-blurred copy or a gradient instead of a live filter.

---

## 7. Restraint (decoration only)

Limits for a 20–40 s film. They limit decoration, never the motion.

| Device | Limit | Rule |
|---|---|---|
| Screen shake (`K.shake`) | ≤ 2 | Only for the most impactful landing, with a visible physical cause (lands, slams, stamps). Never on a click or an appearance. Shaking on every selection was called ridiculous. |
| Angles and tilts | 2–3 moments | Each with a reason (revealing depth, turning a hero object, carrying a transition). A group shares one angle. Never scatter things at random angles (50 notifications at random tilts "looks disgusting"). |
| Per-letter jiggle | ≤ 2 | The end card counts. |
| Gradients and soft masks | where they guide the eye | One focus band, one vignette, one glass surface. Never a wash over every scene. |
| Motion blur | fast moves only | Resting frames are sharp. Real blur from subframes beats faked CSS blur. |
| Hero object / mascot | rationed | A logo-as-hero allowed in the intro, one mid scene and the end card only. |
| Decorative motifs | none without meaning | Decorative creases on every slide were "meaningless". |

**One place for the eye.** Many things may move, but as one group or one wave. Each beat has one focal point.

---

## 8. Words on screen

- Headlines ≤ 8 words; 2–4 words per beat for kinetic type; captions of 2–4 words landing on their spoken word.
- Plain words beat jargon ("purchase order", not "PO"); the specific benefit on screen beats a broad promise.
- No label or pill that says nothing new. A placeholder never ships.
- Size type for the real display: on a TV seen at ~0.27× scale, 120 px headlines and ≥ 52 px for any UI text the viewer
  must read.
- UI copy uses the product's own wording and one consistent sample record; no real customer data.

## 9. Voice-over

- **Write it like a person telling the story**, not a list of captions: full sentences joined by connective words
  (so, then, but, because, when, instead, meanwhile, once, after, finally, that means). Each sentence picks up where the
  last left off. Never a run of fragments ("Then the next one. And another. And another.").
- Each line says **why the step matters** (to the owner, and to their customers) and **leads into the next** ("Want to
  see how? …", "Once it's signed…"). First lines that were abrupt and context-free were rewritten by the client.
- Talk to the viewer ("you", "your team", "your customers"), not about a named persona. Named sample data may still show
  on screen.
- ~2.3–2.5 words/s; 27 s of speech is the most a 30 s film holds; in 60 s with 13 cuts, ~120 words left room for breaths,
  the opening beat and a silent end. Warmer and slightly longer lines (up to ~28 words) beat clipped ones.
- Record the whole script as one take, cut it at its own pauses, place each line on its beat. The picture follows the
  voice: each scene arrives 0.1–0.5 s before its line; a line that names three things gets three visual beats on those
  words; one sentence may run across a cut on purpose so its second clause lands with the new card.
- When a line needs more time than its beat, keep the move at full speed and slow only the settle; make camera drifts in
  long beats bigger, driven by real time (a merely slowed drift reads frozen).
- Calm narrator, no "sales lift" on the last line. Match the spoken CTA to the end-card words.
- Listen-check by transcribing the raw lines *and* the final mix; keep every phrase ≥ 6 dB over the bed; keep big hits
  off a phrase's first syllable.

## 10. Music and sound

- Cuts and hits on beats, payoffs on downbeats. For films ≥ 45 s, map the track first: the drop on the first feature,
  the break under the longest reading moment, the final hit on the logo.
- One success sound for the single key moment. The music resolves ~0.5 s before the end, then silence on the held frame.
- Missing the exact recording (split-flap, cash register) costs more than it seems: substitutes read as substitutes.
- No famous songs or sound-alikes in promotion.

## 11. Endings

- The hero lands as the mark on the music's final hit. Per-letter jiggle settle on the wordmark; the full stop last.
- End card: two elements (mark + CTA). A third line made the held frame busy. On a surface that can't be clicked, the CTA
  is plain words, not a button shape.
- **Callback:** the opening image returns, changed (the empty spot on the rug now holds the sofa).
- **Counter that pays off:** the motif lands on its satisfying value.
- For screens that loop or pause: the end card is a resting frame; hold the film's own last frame (a swapped-in still
  blips); resume rather than restart.

---

## 12. What to learn from references, and what not

- Learn pacing and moves only from **transferable** references: letters and words moving and shuffling, one element
  becoming another, things leaving the frame, rotation, grids filled with real assets. A reference that is really a
  mini video game (a scrolling world behind words) is lovely but its rules don't transfer to product films.
- Capture the **vibe and the motion language**, not a frame-exact copy: energy, pace, what makes it feel expensive;
  then rules with rough values (durations, eases, overshoot %, scale ranges, stagger, blur, zoom factors). Brief format:
  `effects.md › Writing an effect brief`.
- Prove a brief by building a ≤ 20 s test **from the brief alone**, covering the original's whole arc compressed, and
  judging it side by side. A test that stops after one moment can't be judged.
- Strong briefs are long and structured, not one-liners: Inputs · Direction (genre, palette hex, fonts, who drives the
  action, camera language, a **Banned** list) · Structure (second-by-second beats on a grid) · Build · Gotchas · Start
  gate (beat map + 4 stills before the full film) · Quality bar. Template: `prompt-library.md` #9.

## 13. Reviews that worked

- Pitch 2–3 concepts as style frames (2–3 stills each, shown in the real playback context); build only the pick.
- For a chosen look, show several executions on the same handful of slide types (title, timeline, content, end card) so
  the client can mix them.
- The client reviews in a live preview with voice and music; render only when asked. Change one thing per revision.
- The script doc carries frame IDs, times, moves, on-screen words with sources, a claims table and numbered open
  questions, each with a recommendation. The client owns every word.
- A second copy pass with hard limits (±2 words a line, headlines ≤ 8 words, claims only from the source) finds precise
  fixes without rewriting the voice.

## 14. Before you show anyone

- [ ] `npm run motion -- projects/<p>` PASS (`--pace story` for voice-led films with reading time)
- [ ] `npm run overlap -- projects/<p>` ✔ (intended overlays carry `data-overlay`)
- [ ] Story retold in one sentence; every beat caused by the one before; every move has a reason in the shot list
- [ ] Hero acts in frame 1; frame 0 is a clean, wordless picture
- [ ] Pace kept; no finished frame held > 1 s; the camera moves in every shot
- [ ] Something carries across every transition; hand-over frames match (frame-by-frame stills)
- [ ] Grids and walls run off ≥ 3 edges; screens cropped and full (UI text ~26–30 px); designed backdrop in every scene
- [ ] Limits: shake ≤ 2 with a physical cause, 2–3 deliberate angles, jiggle ≤ 2, gradients only to guide the eye
- [ ] Overlays (rings, cursors, highlights) start and land on the element's real, live position in every frame
- [ ] Script reads as one story told aloud; claims checked; copy matches the screens
