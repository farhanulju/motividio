# Effects — the motion toolbox

Each effect lists what it is, **Use** (when it fits), **How** (values that make it look right) and **Check** (what to
verify in stills). Pick effects because the story needs them (`storytelling.md`), never to use them. A liked effect used
every few seconds becomes a hated one; the decoration limits in `storytelling.md › Restraint` always apply.

Engine support: `M.set` (incl. 3D `rx ry tz persp origin mask`), `M.tw` / `M.keys` / `M.ease.spring`, `K.camera`
(incl. `rx ry` world tilt), `K.shake`, `K.cursor`, `K.type`, `K.count`, `K.morph`, `K.draw`, `K.textIn/textOut`, and the
letter-level kit `engine/type.js` (`TYPE.split/line/board/scramble/wordsIn/jiggle/fall/rise`).

Learned from a scored study of ~50 code-made motion videos (ranked by a client, rebuilt from briefs, compared with the
originals) and from client-reviewed product films. Values are the ones that read right in review.

---

## Camera

**Living drift**: the view slowly pushes or slides during a shot.
- Use: every shot, including holds and reading time.
- How: 2–5% scale or 20–60 px per shot, linear or gently eased, never resetting between beats of one shot.
- Check: no shot sits perfectly still for more than 1 s (`npm run motion`).

**Punch-in / pull-back**: a fast zoom onto the thing that matters, or out to reveal its world.
- Use: landing a click or a key number; revealing that one thing is part of many.
- How: 1.2–3× in 0.3–0.6 s, fast start, slow settle. Blur only during the move. For big zooms interpolate the *log* of
  the scale so the speed feels even.
- Check: the target stays put through the zoom (the zoom origin is the target).

**Dive into a dot**: the camera accelerates into a small round thing (a full stop, a button, a status dot, a sticker)
until it fills the frame; the next scene is already inside it.
- Use: changing chapter; going from a word to the world it names; into the logo.
- How: ×4–40 with an exponential ease-in over 0.4–0.7 s (as fast as ×30 in 0.2 s for a punchline), centred on the dot.
  Once the dot is ~40 px wide, reveal the next scene as a circle growing from the dot past the corners.
- Check: the dot's centre doesn't drift; no jump when the next scene takes over.

**Whip pan / whip zoom**: a fast move a full screen wide, hiding a cut.
- Use: between two ideas that sit side by side.
- How: one screen width in 0.12–0.3 s, heavy blur along the move at the middle, cut at the blur peak.
- Check: the frames either side of the cut are sharp.

**Push transition**: the next scene pushes the current one out.
- Use: moving from one place to another (store → customer, list → phone).
- How: both scenes move together by one screen width in 0.35–0.45 s, ease in-out, 4–8 px blur at the middle.
- Check: no gap between the scenes at any frame.

**Extreme-close open**: open on a soft-edged close-up, pull back 3–4× as the scene builds around it.
- Use: cold opens; starting on one detail of something bigger.
- How: start at 3–4×, edges blurred, pull back over 1–1.5 s while elements assemble.
- Check: the detail is still recognisable in the wide shot.

**Screen crop camera**: a camera in the screen's own coordinates that frames one part of it.
- Use: every time UI is shown.
- How: a region 700–1040 px wide of a 1440 px screen; ease between regions in 0.4–0.6 s; ring the named control; map
  the cursor through the same camera. Keep all four window corners in frame when the window is the subject; get
  readability from crops and scrolling inside the window, not by pushing until the camera cuts a window edge.
- Check: UI text 26–30 px at 1080p; no empty areas inside the crop.

**Tilt into 3D**: the flat world tilts back into depth and keeps drifting.
- Use: once per film, to reveal that a flat grid/page is a place (dots rise into columns; a page becomes a plane).
- How: `K.camera` key with `rx` 15–55° over ~0.6 s, glide ease, then a slow drift; flat again before anything must be read.
- Check: a *held* tilt is stateless; the frames while the tilt changes vary slightly with render order in Chrome. Keep
  tilt-ins short; if `verify` flags only those windows, render the final with `--workers 1`.

**Rewind**: time runs backwards to replay a moment differently.
- Use: before/after stories ("what if she already knew?"), teaching the second pass of a method.
- How: the clock or date spins back fast (0.6–0.8 s) while the last few beats play in reverse at 3–4× with light motion
  blur; land on the first beat, then replay it changed.

**Infinite zoom**: the camera pushes into a detail that turns out to be the next scene.
- Use: big picture → the part that matters (a list row → the order → the item photo).
- How: 0.6–1 s continuous push; the next scene is already composed inside the detail, so there's no cut.

**Impact shake**: the whole frame jolts and settles.
- Use: the most impactful landing, when something visibly hits. At most 2 per film.
- How: `M.set('#shake', K.shake(t, [tHit]))` on a wrapper around the world: 2–6 frames, 6–20 px, ~1° roll, fast decay.
- Check: it lands on the frame the thing lands.

## Transitions

**Relay (hand-off)**: the object that ends one scene starts the next.
- Use: between every pair of scenes when possible (dot → photo, card → phone, pill → toast, tile → card).
- How: match the carried object's position, size and colour exactly at the hand-over frame, then change its role.
- Check: frame-by-frame stills across the hand-over show no jump.

**Circle iris**: a disc grows from a button or dot with the next scene already playing inside it.
- Use: clicking into something; arriving somewhere.
- How: 0.4–0.6 s, ease in, from the source's exact centre to past the far corner.
- Check: the circle starts at the source's real on-screen position (convert iframe/camera coordinates).

**Flood and contract**: a shape grows past every corner, holds a beat, then contracts into the next scene's object.
- Use: a colour or chapter change that keeps one shape alive.
- How: grow ~0.3 s (overscale past the corners), hold one beat, contract ~0.3 s. Faster than that changes half the
  screen in one frame.

**Colour-column wipe**: 6–8 full-height bars cover the frame and uncover the next scene.
- Use: a hard change of topic. How: bars staggered ~0.03 s, ~0.3 s each, palette colours.

**Strip flip (venetian)**: the full-bleed picture is cut into 10–14 vertical strips that turn one after another.
- Use: the same place changing over time (a status, a season, a step); pairs well with a split-flap board.
- How: each strip turns 180° on its vertical axis in 0.3–0.35 s, 0.03–0.04 s stagger left to right; swap the picture at
  the half-turn.
- Check: strips line up into one picture when flat (no seams).

**Match cut**: two different things with the same shape or position cut into each other.
- Use: linking two worlds (a status pill → a van's door; a full stop → a round window; a sticker → a planet).
- How: align size, position and colour exactly on the cut frame; cut on a beat.

**Grid wipe**: the frame turns into tiles that flip one after another to reveal the next scene.
- Use: changing scene inside a "many" story. How: tiles 120–200 px, each flips in 0.25–0.3 s, a wave from a corner or
  the focal point.

**Split screen**: two places at once, divided by a moving line.
- Use: cause and effect between two people (the store does something, the customer sees it).
- How: the divider slides to give the side that acts more room; a pulse crosses the divider to show the cause.

**Zoom-through**: the next screen grows out of a small card inside the current one.
- Use: going deeper (list → order → detail). How: 0.4–0.6 s, radial blur at the peak, the card's corners become the frame.

**Material transitions**: every cut is a different physical move in one material the film is made of.
- Use: a film with a physical material idea (paper, card, fabric, metal). The client asked for these by name.
- How (paper example): tear along a dashed line; fold in half in 3D (the flap is a copy of the right half); a fan closing
  wedge over wedge; a corner peel; a document printing out of a slot top to bottom; a page turn; a sheet lifted away.
- Check: the material is the idea, not decoration on top of slides (decorative creases on every slide were rejected).

**Blur dissolve**: out from sharp to 16 px blur, in from 16 px to sharp, with a small rise.
- Use: soft changes *inside* one scene (a caption, a label), never between scenes. How: 0.15–0.4 s each way.

**Slices and shear**: content cut into 6–8 horizontal bands that slide in blurred, lock, then shear apart.
- Use: a hard, energetic title entrance. How: bands staggered 0.03 s, slide 200–600 px.

## Type

All of these keep letters moving on their own: text never appears or fades as a block.

**Spring typing**: letters type in one by one, each springing up from small and below; a caret leads.
- Use: a question, a search, a message. How: 14–18 letters/s; each letter 45% → 100% scale, 50–70 px below → in place,
  ±10–15° → 0°, light-bounce spring. A coloured caret after the last letter blinks when typing stops.
- Check: letter spacing equals plain text.

**Letter swap**: one sentence becomes another by moving its own letters (`TYPE.line`).
- Use: a question becoming its answer ("Where's my sofa?" → "Here's your sofa."), a before/after, a rename.
- How: lay out both sentences per letter and map which letter becomes which. Shared letters glide 0.3 s (snap); leaving
  letters tip and fall with gravity; new letters drop in on a spring, staggered 0.05–0.07 s; a changed letter (h → H,
  ? → .) flips on X and swaps at the half-turn. Colour the new words.
- Check: letters never overlap during the glide; the final line is centred.

**Word cycle with a picture slot**: one word in the line keeps changing, and a picture beside or above it flips with it.
- Use: "your ___" lists; showing range (sofa, bed, table, chair).
- How: a new word every 0.35–0.45 s; old letters flip up and out (0.02 s stagger), new letters flip down and in (0.03 s,
  slight overshoot); the rest of the line glides to stay centred; the picture card flips in the same 0.28 s.
- Check: the line never jumps sideways; each picture matches its word.

**Split-flap board** (`TYPE.board`): dark tiles each flipping through a few random letters before landing, cascading.
- Use: statuses, departures, dates, anything that "updates".
- How: tiles ~100 × 150 px, letters 110 px heavy, a seam across the middle; 3 flips per tile at 0.07 s each, 0.045 s
  after the tile to its left; darken at mid-flip. Tiles enter rising on a spring (0.025 s stagger), leave falling with
  a random spin.
- Check: centred; the landed word readable ≥ 0.5 s.

**Scramble decode** (`TYPE.scramble`): each letter cycles random glyphs, then locks, left to right.
- Use: small labels, chapter tags, names changing. How: 0.2–0.25 s per letter, 0.025 s stagger, a new glyph every
  0.045 s. Monospace only. Never on a headline that must be read fast.

**Words from every side** (`TYPE.wordsIn`): words fly in from different edges and stretch along their path.
- Use: short punchy lines ("No calls." "No chasing."). How: 0.4 s exponential ease-out; stretch 2–3× along the path
  while moving, blur only while moving; 0.3 s between words, alternating sides.

**Word volley**: one word per beat, each on a new background colour and in a new size/width, each moving the way it
reads ("drop" drops, "stretch" stretches, "slow" lands fast then creeps, "fast" accelerates and stops dead).
- Use: rapid lists of benefits or problems. How: a new word every 0.25–0.5 s (8th notes at 128 BPM ≈ 0.23 s) on hard
  background cuts.

**Breathing wordmark**: letters rise from a mask and their widths swell between wide and condensed in a wave on the beat.
- Use: a wordmark or title that should feel alive. Needs a variable font with a width axis (`font-variation-settings`);
  animate the axis smoothly per letter. Our first rebuild was far less fluid than the original: drive it every frame
  with a sine wave offset per letter, never in steps.

**Echo rows**: the line repeats in rows above and below, scrolling in alternating directions.
- Use: something happening over and over (the same question from every customer).
- How: 6 rows spread out from behind the main line in 0.4 s; rows scroll 600–900 px/s, alternating; outer rows fainter
  (90%, 55%, 28%) with ~1 px blur; they collapse back into the main line to end.

**Variable-type marquee**: rows of one repeated word scroll in alternating directions, each copy a different width,
weight or slant, on coloured bands with one hero band. Rows arrive staggered with heavy sideways blur and leave as smears.

**Per-letter jiggle settle** (`TYPE.jiggle`): letters arrive ~0.04 s apart, each overshooting and wobbling.
- Use: the end-card wordmark, one payoff (≤ 2 per film). How: overshoot 10–20%, rotate ±8–15°, 2–3 wobbles, settled in
  0.5–0.7 s; the full stop lands last.

**Masked rise** (`TYPE.rise`): lines rise out of their own baseline.
- Use: supporting lines, captions under a headline. How: 0.25–0.35 s, exponential ease-out, 0.1 s between lines; exits
  go up and out faster. Wrap each line: `<span class="m" style="overflow:hidden;display:block"><span>…</span></span>`.

**Dim, don't remove**: each new line lands at full contrast while older lines step back to grey. The payoff line slams
in at 2.5× size. Use: building an argument line by line.

**Odometer**: digits or words roll vertically in clipped slots, with vertical blur while rolling; leading digits not yet
reached sit dim; the last digit lands a hair low and settles. Use: counts, prices, dates, solve times.

**Backspace**: a line types, then deletes itself letter by letter, sometimes retyped differently.
- Use: a change of mind; a question that no longer needs asking. How: type 14–18 letters/s, pause 0.3 s, delete
  25–30 letters/s with the caret leading.

**Split-flap clock**: a time or date on split-flap tiles that flips forward between beats; digits flip only where they
change; shown in every scene, small or big, so it keeps the story's time.

**Text as a window**: huge letters cut out of a colour field, showing a photo through them.
- Use: a one-word title that names a place or thing. How: letters 300–500 px heavy; the photo moves slightly slower than
  the letters (parallax); widen the letters until the photo takes the whole frame.

**Justified block**: a short phrase set as a block, each line scaled to the same width, edge to edge; lines arrive one
by one from alternating sides. Use: a statement that should fill the frame like a poster.

**Ticker band**: 40–80 px facts scrolling at 150–300 px/s; two bands in opposite directions at most.

**Word peel and fall** (`TYPE.fall`): letters peel off one by one and drop out of frame with a spin.
- Use: discarding the old way; clearing the screen. How: 0.03 s stagger, gravity (y grows with t²), spin up to ±260°.

**Squash into a shape**: a word squeezes and blurs into a pill or button.
- Use: a sentence turning into the UI that answers it. How: letters converge to the centre while the word scales to 20%
  wide over 0.3 s and blurs; the pill grows from the same centre.

**Typing with a living backdrop**: a caption types (13–16 letters/s) while full-bleed pictures hard-swap behind it every
0.13 s. Use: "any style", "anything you sell". Read as modern and confident in review.

**Karaoke grey → ink**: words still to come sit grey and fill to full colour as they're read. Use: a longer line read
with a voice-over.

**Glitch punctuation**: 3–5 px RGB split, sideways slices, ~30 fps symbol scramble, in 0.2–0.5 s bursts. Punctuation
only, never a texture.

## UI and shapes

**One container, many states**: one shape changes size, corner radius and fill to become each next piece of UI. Never cut.
- Use: several features or steps as one flow ("one tap does the whole job").
- How: springs overshoot 4–8% and settle by ~0.5 s with no second wobble; shrinks dip ~2%; the other axis bulges 5–15%
  mid-morph; old content blurs out in ~0.1 s, new content arrives from ~16 px blur rising ~10 px over ~0.2 s, staggered
  ~0.05 s top to bottom; fills crossfade dark ↔ light in ~0.25 s. Compact states fill 35–50% of the width, wide ones
  70–85%.
- Check: the container's centre and edges move continuously; text inside swaps with its own mask so it never overlaps.

**Persistent element**: one element survives while everything around it changes (a progress bar becomes a volume bar,
then a toggle knob, then a tab marker; a chosen row becomes a toast). Use: tying features together.

**Status pill journey**: one pill steps through its states and the world changes with it.
- Use: lifecycles (Ordered → In production → Shipped → Delivered). How: the pill flips on X (0.2 s), swaps text and
  colour at the half-turn, a 1.05× pop and one ring pulse per change.

**Swell and settle**: a pill grows into a card, overshoots slightly, settles; content staggers in through blur.

**Pill to menu**: a pill expands into a dropdown (0.3 s, 5% overshoot); items stagger in at 0.03 s; a highlight glides
down (0.2 s); it collapses back into the pill, which now shows the choice.

**Press → loader → check**: the pill squeezes into a circle (~0.3 s) as its label blurs away; an arc spins, then becomes
a drawn check while the circle pulses ~10%.

**Liquid two-edge slide**: a knob or tab indicator whose leading edge lands ~0.07 s before its trailing edge, stretching
~30% mid-flight (two springs, one per edge).

**Rubber-band overdrag**: past the end, a slider stretches after the cursor (5–8% longer, a touch thinner) and springs
back in ~0.2 s on release. While a drag is held the value follows the cursor; on release it springs back from wherever
it was.

**Button becomes pictures**: a button or tile unfolds into a photo, or a grid of photos slides out from behind it and
reflows into a bento layout. Use: going from an action to its results.

**Iris click**: six blades close over a button and snap open onto a photo.

**Notification drop**: a banner slides down from the top, 0.35 s with 6% overshoot; the phone does a 1–2° buzz wiggle;
the banner shows the app icon, a title and one line of real copy. New banners push older ones down.

**Highlight ring**: one accent ring draws around the named control in 0.25 s, pulses once, leaves when the beat ends.

**Focus dimming**: everything except the subject dims to ~35% and blurs slightly. Use: one item out of many.

**Exploded layers**: a screen or product separates into its layers in depth (60–90 px apart, slight tilt), each labelled
flat and readable. Assembling it one layer per beat also works as a build-up.

**Cursor that causes things**: the cursor glides in decelerating, turns toward where it's going, grows ~1.5× on hover,
presses (target dips 3–5%, cursor shrinks ~15%) and drags; it scales with the camera. Every click causes the next beat.
- Check: the tip is exactly on the target when it clicks.

**Glass surface**: a panel showing a blurred, lighter copy of what's behind it: backdrop blur 20–40 px, a bright 1 px
rim, a soft shadow, transparency varying across it (stronger at the top).
- Check: it doesn't read as flat grey; if it does, it needs more rim, more variation and a busier background.
- Gotcha: `backdrop-filter` inside a scaled stage can mirror the frame's right side in Chromium: put blur layers in an
  unscaled container.

## Grids and walls

**Flipping wall**: a hero tile pops, the grid ripples out from it, the wall tilts back and drifts while many tiles flip
to new content all the time.
- Use: "many" stories. How: tiles flip in ~0.4 s; a third to half change in any second; waves start from the hero tile.
- Check: every tile holds real, meaningful content in one style; nothing repeats side by side. (A rebuild where only a
  few tiles moved was called basic.)

**Wall of cards (pull back)**: start on one card's photo full-bleed, pull back to show it's one of many cards in a
tilted wall.
- Use: "this is one of many" (one order → every order). How: the card's photo has the frame's aspect ratio so the first
  frame matches the full-bleed photo; pull back over 1–1.2 s interpolating log scale; end with the wall tilted 15–20° as
  one plane, drifting, details updating in waves.
- Check: the hand-over frame matches; card text legible at the end.

**Tilted wall of screens**: 5–20 windows or pages on a plane tilted 15–35°, drifting; one swings forward to become the
hero while the rest blur. **Sites in unison**: many pages on one tilted plane moving together, then a push-in on one.
Vary each column's tilt a little: uniform rows read lifeless.

**Media grid pop**: photos and clips pop into a 3D grid, staggered, each landing flat. Use real images and clips; never
illustrate them.

**Scan and pick**: a light line sweeps a wall while a counter rolls; the chosen items lift to 1.1× with tags and the rest
dim to ~35%.

**Arc carousel**: cards on a curved floor light up from the centre outward; one fast spin lands on the hero.

**Grid → orbit → chip**: nine cards fly into a 3×3, squeeze to the centre, spring out into a ring around a result,
which shrinks into a chip beside the next caption.

**Rippling dot grid**: a circle opens on a dot grid; rings of colour turn dots into crosses, diamonds and tiles; the
camera tilts and the tiles rise as columns. Use: abstract openers and section breaks. Layered and detailed, never a plain
dot field.

**Burst and return**: one card explodes into dozens filling the frame and later spirals back into one thing (the logo,
the answer).

**Accelerating montage**: every card a different kind of UI (header-plus-rows look-alikes were called slop), placed on a
jittered grid by their centres so the frame fills evenly, speeding up until one lands every frame, then a slam.

## Pictures

**Flash run**: full-bleed photos hard-swap every 0.13 s under a fixed caption.

**Anchor over cuts**: an accent dot, ring or line holds still while images cut underneath every 4–8 frames; each image is
placed so a feature lands under the anchor.

**Zoom out to variants**: one picture zooms out to reveal ~24 variants; a stroke circles one; push back in.

**Montage behind words**: a short line holds while dimmed pictures or screens flash behind it.

**Cards fly in**: photo cards fly in blurred at ~10°, staggered 0.06 s, straightening as they land.

**Photo deck**: photos stacked like cards; the top one flies off (0.3 s, small spin) and the next rises 95% → 100%.
Use: moments in time (made, packed, delivered).

**Conveyor rows**: 3–5 rows of 200–320 px photos moving 120–250 px/s in alternating directions, off both edges; a line on
top sits on a solid band. Use: range, a busy backdrop behind a short line.

**Ken Burns**: a full-bleed photo scales 1.0 → 1.1 over its time on screen; never starts from a static frame.

**Engraving / single-grade treatment**: found or generated photos in one grade (e.g. grayscale engraving) with motion
effects on top. Hand-drawn imitations of photos failed in review.

## Data

**Start on one chart, pull out**: open on one number, then pull back to the full, fully built dashboard. (Showing the
whole dashboard first was the note on a rebuild.)

**Self-drawing data card**: a number counts up while its line draws left to right over a soft fill, a tooltip riding the
line under the cursor; a new range re-counts and morphs the line.

**Dashboard tour**: tabs light up in turn; each counts up and draws its chart; toasts stack.

**Odometer to a milestone**: a big number rolls past a goal; the digits turn accent with one ring pulse.

**Click burst**: a click throws 3 thin rings ~0.08 s apart.

**Text with live widgets**: headlines rise and step back while a small widget beside them performs (a dot crosses a
track, a status row appears). Text transitions that intermingle with graphs and tables read well.

## Product pages and sites

**Landing page in 3D**: the page fills 60–75% of the frame width with clear space around it (especially the top
corners), has rounded corners and soft fuzzed edges, enters on a diagonal and straightens, tilts back ~55° and glides
steadily up the frame; sections sharpen in a focus band across the middle and blur toward the edges. End by pulling out
to the whole page or diving back to the hero with icons around it.
- Check: not too zoomed in (no room to breathe) and not too zoomed out (a weak design shows). Both failed in review.

**Lift and stand**: phones, cards and chips rise off the page toward the lens as they reach the focus band, each with a
shadow that grows (blur ~half the lift, offset ~a third).

**Brand tiles**: small logo tiles peel off the page, trail the camera at different depths and frame the end card.

**Rise to the strip**: the camera cranes up and back until the whole page is one tall thin strip.

**Dive to the hero card**: dive into the top; the hero detaches as a rounded card and the rest falls away.

## Devices

- Bezels even on all four sides (a thick right/bottom border slipped through three films); the status bar doesn't cover
  the app; the screen runs real UI readable at its size; tilt only on entry or exit.
- One device can morph through form factors (tablet → phone → laptop) as a relay.

## Impact

**Slam + jolt**: an object lands from 2.4× to 1×, accelerating, then a 2-frame camera jolt (counts as a shake).

**Squash and stretch**: ~1.3× stretch in flight; 1.4–1.6× wide and 0.6× tall for 2–3 frames on contact. Volume stays
constant: taller means thinner.

**Glow pulse**: on a state change the element pops to 1.05× with one ring pulse.

**Punch out of a hold**: a settled mark scales 1× → 1.8× in 2–3 frames, with the cut on the peak.

**Shockwave ring**: a thin ring expands from a landing.

**Stamp**: a label slams down from 1.6× with a short squash and a ring of dust or ink. Use: a final decision or date
(DELIVERED, a new PB ✓). May carry one of the two shakes.

**Hero number lift**: the one number the viewer must remember lifts toward the camera with a growing shadow.

## Story devices

**Counter that pays off**: a number counts during the problem and lands somewhere satisfying (Calls today: 1, 2, 3, 4 …
then 0).

**Repeat with escalation**: the same action three times, faster each time (1.5 s, 1 s, 0.6 s).

**Callback**: the opening image returns at the end, changed.

**Rewind and replay**: see Camera; the before half and the after half share the same beats.

**Hero object**: one object (the logo, a paper plane, a cube) carries transitions, draws the journey path and lands as
the mark at the end. Rationed: intro, one mid moment, end card.

## Characters and mascots

Only when the film has one.
- Always present in changing roles (hero, a peek from a corner, a small icon, a ghost outline), but one on screen at a time.
- **Never just appears**: a physical entrance, one clear action with a readable reaction, then an exit or a rest.
- Moves in 3D: when it turns, the far side foreshortens (the far eye shows less than the near one).
- Reacts to what happens on screen. Small body, big effort reads cute; effortless reads generic.
- Grounded: a contact shadow, a dust puff on landing. A floating character is a bug.
- House timings: anticipation crouch 0.10–0.16 s · jump/stretch 0.32–0.34 s · fall 0.30 s · landing squash 0.10–0.14 s ·
  elastic settle 0.5–0.6 s. Squash scaleY 0.84–0.9 / scaleX 1.06–1.14; stretch scaleY 1.06–1.12 / scaleX 0.92–0.96.
- Idle is breathing only: 1.5–2% vertical scale, 1.4–1.5 s each way, pivoting at the feet. No looping bounces or waves.
- Expressions ride on a moving body (a closed-eye smile 0.15–0.3 s while it keeps moving); never freeze the body to hold
  a face. If it pushes something, there is a real object to push.
- 2D options: **boil** (redrawn ~10×/s with tiny jitter and a breathing squash); **dither birth** (a dashed outline, then
  the body fills from the bottom up under a dither band; leaving reverses it); **tethers** (items burst out along dotted
  lines and get pulled back in).

---

## Build techniques

- **Closed-form springs.** A spring is its analytic step response; a value that changes target many times is the sum of
  one spring per change, so it stays a pure function of t. Two edges of one element on different springs = liquid stretch.
- **Real motion blur.** Render at 4× fps and blend: `npm run render -- projects/<p> --fps 240 --no-audio --out x.mp4`,
  then `ffmpeg -i x.mp4 -vf "tmix=frames=4,select='not(mod(n\,4))',setpts=N/60/TB" -r 60 blur.mp4` and mux the audio.
  Averaged sub-frames *inside* the page show stepped ghost edges on fast moves; prefer this.
- **Liquid glass**: each glass element draws its own clone of the scene behind it, displaced by an SVG `feImage` map (a
  rounded-rect distance field) through three `feDisplacementMap`s at slightly different scales for chromatic edges, plus a
  rim light. Chromium's `backdrop-filter: url()` misreads displacement maps, hence the clone.
- **Goo (liquid shapes merging)**: blur + an alpha threshold (`feColorMatrix`), then draw the sharp source over it.
- **Iris**: 6 blades around a hexagonal aperture, each blade built from its two vertices, both edge extensions and the arc.
- **Footage in a seeked page**: re-encode all-intra (`ffmpeg -g 1`), register with `M.video`, wait for the presented frame.
- **Find frame pops**: on the decoded final MP4, flag any frame whose difference from its neighbour is 3× the local
  average. Check decoded frames, not only browser screenshots.
- `box-sizing: border-box` on everything in the stage, so padding never makes a box bigger than it looks.
- A child with `visibility: visible` shows through a hidden parent; use `inherit`.
- **Rest with `transform: none`.** An element that was stretched, rotated or flung far away in other frames must get
  `transform: none` (not an identity transform) when it is at rest, or Chrome reuses its raster from that other frame and
  its edges land ~1 px off: `verify` fails. `engine/type.js` does this for every letter function; do the same in custom code.

---

## Reference recipes

Arcs that the client ranked highest, described generically. Each is a whole-film structure you can dress in any brand.

**1. Relay showreel** (ranked #1, "use everything"; 15 s, 128 BPM). Seven one-bar chapters, each proving one skill
(mark, wordmark, easing, morphing, patterns, 3D, kinetic type), each handing one object (a dot, a ball, a square) to the
next. A fixed viewfinder HUD frames it all: corner brackets, a decoding "0N — NAME" chapter tag, running timecode, beat
squares. Entrances 0.15–0.35 s with 5–10% overshoot; morphs on a loose spring with ~2 visible wobbles; fast objects
stretch 2–3× with a faint RGB split; builds radiate (0.03–0.05 s stagger). Ends with a word volley on 8th notes and a
dive into the last word's full stop → shockwave → mark springs in → wordmark unrolls. Palette: near-black, one hot red,
cream, one electric blue, one lime; heavy grotesk in several widths + italic serif + small mono.
*Use for:* a capability reel or launch teaser, one chapter per feature (for a cube channel: one chapter per technique).

**2. One shape through UI states** (#2; 14 s loop, 1:1, 120 BPM, something on every beat). A black pill driven by a calm
cursor becomes: loader → check → island → player (scrub) → volume slider (rubber-band overdrag) → toggle (3 flips on the
beat) → tabs (liquid indicator) → chart card (counts and draws) → search → command palette (rows collapse as letters
land) → toast → back to the pill. Weighted springs, no second wobble; one colour accent only; real subframe motion blur.
*Use for:* "one tap does the whole job"; a product's whole flow as one continuous object.

**3. Bold kinetic type reel** (#3, "use a lot"; 15 s, 128 BPM). Annotated bounce (a ball bounces 3× along a ruler with
squash, ghosts and callouts, then swells to fill the frame with its colour) → four words with four personalities on four
grounds (rise, weight snap in a selection box, pop + dive into its dot, decode with glitch) → iris onto a rippling dot
grid → tilt into 3D columns → variable-type marquee → word dissolves to particles → galaxy → mosaic recap (1 → 2 → 4 → 9
tiles on beats) → glitch strobe → wordmark rises letter by letter with the ball as its full stop. Strict four-colour
palette, mono annotations everywhere. The detail of the grid is the point: build the complex version.

**4. Abstract motion reel** (#4). Strong grid work and movement; the end wordmark letters each jiggle before settling.
Skip any gimmick object that doesn't serve the idea (a candy-tube "snake" was vetoed).

**5. Product launch film with button → pictures** (#5). Buttons unfold into photos and grids of photos; glass surfaces
with real rim light and varying transparency (ours read flat grey).

**6. Landing page 3D scroll** (#6, "nail this one"). See Product pages and sites › Landing page in 3D.

**7. Flipping media grid** (#8). Every cell meaningful, one style, many animating at once.

**8. Impact shake** (#12). Something hits the screen and the frame shakes: for the one big impact.

**9. Word with a picture slot** (#17). Pictures take the place of a word in the title and flip inside that slot.

**10. Typing over swapping photos** (#44). A line types while full-bleed images hard-swap behind it: modern, confident.

**11. Scrolling world behind words** (#48, "really like", but don't take rules from it). A game-like world scrolls past
while words read on top: the moving world holds the eye during reading time.

**Also worth taking:** text falling off the screen as an exit; clicking effects with animated graphs; text transitions
mixed with graphs and tables; the whole viewport moving at the very start (not one page inside it); many landing pages
moving in unison; the transition into 3D; a 3D-turning mascot.

**Tested and rejected** (don't reach for these): a seasonal train-window montage (looks cheap at code quality); dense
"overthinking" collage (a mess); genre-recursion parodies; talking-head meme edits with childish stickers; generic
explainers with diagrams that look low-effort; logo reveals too tied to one product.

---

## Writing an effect brief (from a reference)

One brief per reference, in `references/<slug>/effect-brief.md`, under ~700 words, in your own words (never copy the
author's prompt). Inputs: `npm run ref` frames and contact sheets, plus 10 frames over 0.7 s around each key moment.
Read motion from neighbouring frames 0.07 s apart (speed, easing, overshoot, blur).

```
# <Title> — effect brief
Source: <where> · <seconds> s · <W>x<H>

## The vibe            2–4 sentences: energy, pace, mood, why it's striking (what rebuilds lose first)
## Motion language     5–10 reusable rules with rough values: entrances, exits, transitions, camera, text, rhythm
## Signature moves     3–6 named moves: what, why it works, rough values
## Look                palette (hex), type (family, weight, scale), backgrounds, materials, depth, grain
## Arc                 the whole video in 4–8 beats
## Test (≤ 20 s)       the whole arc compressed with placeholder content: canvas + second-by-second timeline
## For our films       which kind of message this vibe fits, and how to dress it in the brand
```

Then prove it: build the test **from the brief alone** (`projects/<slug>-test/`), watch it beside the original, and score
two things 1–5: does it capture the vibe, and how much do you like the effect. Fix the brief, not just the build.
