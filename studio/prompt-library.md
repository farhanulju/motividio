# Prompt library

Copy, fill the `<placeholders>`, paste. Every prompt runs inside this project, so the studio rules,
skills and brand memory apply automatically. Add the phrase **"go all out"** as an effort multiplier.

---

### 1. One-liner showreel (tests the harness)
> Make a dynamic 15-second motion graphics video that shows what an incredible motion designer you are. Like it's your showreel for a résumé. Go all out.

### 2. Brand launch film from a URL (researches assets itself)
> Make a 15-second motion graphics launch video for **<Brand>** (<url>). <One or two sentences on what's new>. Gather the brand assets yourself: use actual product screenshots, the real logo, real colors and fonts. 16x9 and 9x16. Go all out.

### 3. Steal the grammar of a reference
> Here is a reference: <x.com / youtube url>. Download it, extract a frame every 0.5s, and write a style guide covering palette, type, shot lengths, transition types, camera moves, texture/grain, and how text enters and exits. Then write a shot list for a 15-second launch video about **<Brand>** in that style, using real screenshots. Take the grammar of the reference, never its content, logos or characters.

### 4. One-container product UI film (show me the beat grid first)
> Product: <what it is>. Assets: brands/<slug>/. Direction: product film, UI motion — one container never cuts; every state is the same element changing size, radius and fill while its content swaps behind a short blur. Structure: <state 1 → state 2 → … → logo>. Gotchas: <anything to avoid>. Show me the state list on the beat grid before writing code.

### 5. Score it to the beat
> Score the <project> film to the beat. Synthesize an original 120 BPM track in code on the same timeline as the picture. Output beats.json with BPM, beats, downbeats and hits. Synthesize UI sounds: a click on every cursor press, a whoosh on every container morph, a thump on the logo. Then retime the animation to beats.json.

### 6. Voice-over with Fish Audio
> Use Fish Audio to write and generate a voice-over for <project>: <tone>, <language>, voice <name / "find a warm confident English voice" / my cloned voice>. Add delivery tags where they help ([excited], [calm]). Time the picture to the measured line durations and duck the music under it.

### 7. The director's brief (long-form, highest quality)
> You are the director, animator, sound designer and render engineer for **<film name>**, made in code. Film in one line: <…>. References: <…>. Tools & keys: <Fish Audio voice / music style / assets>. Characters: <…>. Beat sheet: <…>. Text on screen: <verbatim>. Gates: show me the brief, then the beat grid, then style frames before the full render. Critique loop until every axis ≥ 8. Deliverables: <formats, duration>.

### 8. Critique loop on an existing render
> Critique round on <project>: grab stills every 0.5s, score it on the 9 axes in templates/critique.md, fix the lowest scores, re-render, and repeat until everything is 8+. Show me the scores each round.

### 9. Ad set
> Make a 6s, 15s and 30s ad for **<Brand>**'s <product/feature> for <platform>. One message: <message>. CTA: <cta>. Formats 9x16, 1x1, 4x5. Hook must work in the first frame with sound off.

### 10. Product walkthrough
> Make a 45-second walkthrough of how to <task> in **<Product>** (<url>). Recreate the real UI, use a cursor for every action, zoom the camera to each step, number the steps, and add a Fish Audio voice-over that explains each step in plain language.

### 11. Package a repeatable format
> Package what we just did as a skill called <name>: it should ask me for the URL, duration and formats, then run this exact pipeline with these hard rules: <rules>.

### 12. Premium product launch film (the strong-brief format)
> Why it works and what each block is for: `studio/storytelling.md` § 12. Fill every block; keep the Banned list.
>
> **Inputs:** <brand name, logo file, real product screens or recordings, voice take (or script), a recorded ~120 BPM track with a drop and a breakdown, SFX from the library>. Defaults if I skip one: <…>.
>
> **Direction:** an Apple-keynote product film, one continuous take: every scene is made out of the previous one through a shared element (<the recurring hero object>). Motif: <a counter / clock / status that changes and pays off>. <Palette hexes>, <fonts + weights>. A cursor (or a finger) drives every change with real taps and drags; the camera zooms about the action so each moment fills the frame; shots enter already moving; blur only from motion. Arc: <e.g. chaos → control → clarity → brand>. Real product UI and demo-safe data only. **Banned:** crossfades, particles, glows, lens flares, shake except one earned impact, random tilts, bouncy easing, holds over ~1 s, explainer paragraphs, anything that looks like a template.
>
> **Structure:** <length> at <BPM>; one row per beat or per voice line: time · what's on screen · how it becomes the next thing · copy (≤ 4 words) · sound · reason.
>
> **Build:** one HTML comp on the Motividio runtime; every style a pure function of t; closed-form springs; `engine/type.js` for letters; recorded SFX placed by measured peaks; `npm run motion` PASS and `npm run overlap` ✔ before review; −14 LUFS.
>
> **Start:** show me the beat map and 4 stills (<which moments>) before the full film; never render the final until I've watched the preview.

### 13. Capture a reference's vibe
> Here's a reference: <url or file>. Run `npm run ref`, then write an effect brief in our words (template in `studio/effects.md` › Writing an effect brief): the vibe, the motion language with rough values, 3–6 signature moves, the look, the arc, and a ≤ 20 s test timeline. Then build the test from the brief alone and show it to me beside the original.
