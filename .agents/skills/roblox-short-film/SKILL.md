---
name: roblox-short-film
description: >-
  Direct and render vertical 9:16 Roblox-style 3D story shorts ("In This Town"
  format) locally with Blender 5.1+ MCP, Three.js, Remotion, and brisk
  high-pitched neural voiceover + procedural SFX/music. Zero schemas or fixed
  templates — every character, expression, prop, environment, and animation is
  authored dynamically for the story.
---

# Roblox Short Film Skill (100% Dynamic)

Turn any story prompt into a vertical `1080×1920` (9:16, 30 fps) Roblox-style 3D MP4 locally for $0 in video API costs. There are **no fixed JSON schemas, no closed enums, and no hardcoded scene templates** — you freely direct, sculpt, texture, animate, and render every beat specifically for the prompt.

Read before authoring:
- **Approved visual standard:** [references/visual-style.md](./references/visual-style.md)
- **Reusable Three.js / Remotion building blocks:** `renderer/src/lib/` (`motion.ts`, `faces.ts`, `pbr.ts`, `Captions.tsx`)

## Workflow

### 1. Plan the Story & Generate Audio + Exact Word Timings
- Create a run folder `output/<YYYYMMDD-HHMMSS>_<slug>/` and write `beats.json` — a plain JSON array of spoken beats tailored to the requested length (~2.8 words/sec at `1.12x` speed + `0.28s` gaps; ~240–260 words ≈ 90s):
  ```json
  [
    { "text": "In this town, nobody is allowed to blink after midnight.", "sfx": "boom" },
    { "text": "Wait until you see what happens at 3 AM.", "sfx": "whoosh", "gap": 0.35 }
  ]
  ```
- Generate the brisk high-pitched Roblox voiceover (`pitch=1.15`, `speed=1.12`), procedural SFX, mood BGM, and exact frame-synced `timings.json`:
  ```powershell
  python .agents/skills/roblox-short-film/scripts/make_audio.py output/<run>/beats.json `
    --out-dir output/<run> `
    --stage-to renderer/public/audio/<slug>.wav `
    --mood mysterious
  ```
- Read `output/<run>/timings.json` to get `totalFrames`, per-beat `startFrame`/`endFrame`, and `words[]` for Remotion `<Captions />`.

### 2. Sculpt Dynamic 3D Assets in Live Blender 5.1+ MCP
Sculpt every character, outfit, hair style, special creature (animal snouts, giant titans, hooded rogues, horses, etc.), custom prop, and environment set fresh for the story inside live Blender 5.1+ (`127.0.0.1:9876` via `blender` MCP tools) using raw `bpy`/`bmesh` Python:
- Follow [references/visual-style.md](./references/visual-style.md):
  - **Heads:** 64-segment beveled cylinder — bevel **ONLY** horizontal top/bottom rims (`abs(v0.z - v1.z) < 0.01`, `offset=0.14`, `segments=8`) for a glass-smooth face with zero flutes.
  - **Hair:** Sculpt bespoke unified smooth-shaded Roblox UGC shells per character with carved asymmetric hairline fringe and outward `Solidify` (`offset=1.0`, matte roughness `0.74–0.80`, `metalness=0.0`) — never floating cones or curved sausage tubes.
  - **Faces:** Curved outward-facing `FaceDecal` parented at `Head` local `(0,0,0)` with standard glTF UVs (`v=0` bottom, `v=1` top → Three.js `flipY = false`).
  - **Rig pivots:** Keep clean articulated pivots (`Head`, `Torso`, `LeftArm`, `RightArm`, `LeftLeg`, `RightLeg`, plus any custom prop/cape/scarf/weapon/vehicle pivots needed for choreography).
  - **Export:** Clear scene objects/data-blocks (avoid `read_factory_settings` in Blender 5.x sandbox), ground bottom at `Z=0`, face `-Y` (`+Z` in glTF), and export `.glb` (`export_apply=True`, `export_yup=True`, `export_texcoords=True`, `export_normals=True`) to `renderer/public/models/<slug>/*.glb`.

### 3. Author the Bespoke Three.js + Remotion Scene
- Create `renderer/src/scenes/<Slug>Scene.tsx` (and register `<Composition id="<Slug>Scene" durationInFrames={...} fps={30} width={1080} height={1920} />` in `renderer/src/Root.tsx`):
  - Load dynamic `.glb`s with `useGlbMap` from `../lib/motion`.
  - Apply `FilmicToneSetup` (`ACESFilmicToneMapping`, exposure `1.05`, `PCFSoftShadowMap`, `2048×2048` soft shadows with `shadow-normalBias={0.022}`) + warm hemisphere bounce + studio front-left fill + mood accent lights.
  - Apply `1024×1024` PBR textures (`../lib/pbr` or custom canvas textures for that specific story — chalkboards, maps, starry robes, floral kites, glowing runes, etc.).
  - Drive any expressions via `makeFaceTexture(...)` or `createCustomFaceTexture(ctx => ...)` from `../lib/faces` — swap freely on any frame!
  - Choreograph custom character movement, gestures, props, vehicles, particles, and camera moves synced to `timings.beats` using `smootherstep` and `dampedSpring`.
  - Overlay `<Captions words={WORDS} />` from `../lib/Captions`, subtle warm edge vignette, and `<Audio src={staticFile("audio/<slug>.wav")} />`.

### 4. Visual QA Keyframes, Then Render Final 9:16 MP4
- Type-check, bundle once, and inspect 2–3 representative keyframe stills via `read_file`:
  ```powershell
  cd renderer
  npx tsc --noEmit
  npx remotion bundle src/index.ts --out-dir "$env:TEMP\remotion_bundle"
  npx remotion still "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\qa_1.png" --frame=30
  npx remotion still "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\qa_2.png" --frame=500
  ```
- Fix any clipping, hair issues, camera tightness, or lighting flaws before rendering.
- Render the final `1080×1920` 30 fps H.264 MP4:
  ```powershell
  npx remotion render "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\film.mp4" --codec=h264 --crf=18 --overwrite
  ```
- Clean up the temporary staged audio copy (`renderer/public/audio/<slug>.wav`) after rendering if desired, and present `output/<run>/film.mp4` + QA stills to the user.
