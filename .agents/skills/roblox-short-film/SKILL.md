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

## Setup Mode (`$roblox-short-film setup`)

When invoked with `setup` (e.g., `$roblox-short-film setup`, "set up roblox-short-film", or when `renderer/` or dependencies are missing in the current workspace), install and verify the full local stack automatically instead of generating a video:

1. Run the bundled setup script relative to this skill's directory (`<skill-dir>`):
   ```powershell
   python "<skill-dir>/scripts/setup.py"
   ```
   This works anywhere the skill is installed (via `npx skills add` in Claude Code, Codex, Cursor, Antigravity, Gemini CLI, etc., or inside a cloned repo): it scaffolds `renderer/` from `<skill-dir>/assets/renderer/` if missing, installs Python audio/TTS packages (`numpy`, `edge-tts`, `imageio-ffmpeg`, `python-dotenv`), installs `renderer/` Node.js packages (`Three.js` + `Remotion`), installs `blender-mcp` if missing, creates `.mcp.json` if missing, checks Blender 5.1+ and `127.0.0.1:9876`, and runs `npx tsc --noEmit`.
2. If the script reports missing system runtimes (e.g., Node.js 18+ or Blender 5.1+), help the user install them via their OS package manager (`winget`/`brew`/`apt`) or direct download link.
3. If `Blender MCP` is not yet listening on `127.0.0.1:9876`, guide the user through opening Blender 5.1+ → **Edit → Preferences → Add-ons → MCP** → **Start MCP Server** (and register `blender-mcp` in their ADE's MCP config if it doesn't auto-read `.mcp.json`), then verify connectivity via the Blender MCP tool before reporting ready.

## Workflow

### 1. Plan the Story & Generate Audio + Exact Word Timings
- Create a run folder `output/<YYYYMMDD-HHMMSS>_<slug>/` and write `beats.json` — a plain JSON array of spoken beats tailored to the requested length (~2.8 words/sec at `1.12x` speed + `0.28s` gaps; ~240–260 words ≈ 90s):
  ```json
  [
    { "text": "In this town, nobody is allowed to blink after midnight.", "sfx": "boom" },
    { "text": "Wait until you see what happens at 3 AM.", "sfx": "whoosh", "gap": 0.35 }
  ]
  ```
- Generate the brisk high-pitched Roblox voiceover (`pitch=1.15`, `speed=1.12`), procedural SFX, mood BGM, and exact frame-synced `timings.json` (run `scripts/make_audio.py` from this skill's directory):
  ```powershell
  python "<skill-dir>/scripts/make_audio.py" output/<run>/beats.json `
    --out-dir output/<run> `
    --stage-to renderer/public/audio/<slug>.wav `
    --mood mysterious
  ```
- Read `output/<run>/timings.json` to get `totalFrames`, per-beat `startFrame`/`endFrame`, and `words[]` for Remotion `<Captions />`.

### 2. Sculpt 100% Fresh 3D Assets in Live Blender 5.1+
Sculpt **brand-new** characters, distinct hairstyles, outfits, props, interactive set pieces, and a story-matched environment fresh for each prompt — **never reuse environment layouts or character models from previous generations**:
- Follow [references/visual-style.md](./references/visual-style.md):
  - **Heads:** 64-segment beveled cylinder — bevel **ONLY** horizontal top/bottom rims (`abs(v0.z - v1.z) < 0.01`, `offset=0.14`, `segments=8`) for a glass-smooth face with zero flutes.
  - **Hair:** Sculpt bespoke unified smooth-shaded Roblox UGC shells per character with varied silhouettes (curly puffs, twin buns, pompadours, ponytails, crew cuts) and outward `Solidify` (`offset=1.0`, matte roughness `0.74–0.80`, `metalness=0.0`).
  - **Faces:** Curved outward-facing `FaceDecal` parented at `Head` local `(0,0,0)` with standard glTF UVs (`v=0` bottom, `v=1` top → Three.js `flipY = false`).
  - **Interactive Background Assets:** Include dynamic, animatable world pivots (e.g., cruising vehicles, pumping equalizer bars, spinning rooftop signs, animated countdown billboards/clocks, sweeping searchlights, background crowd dancers, interactive light-up tiles).
  - **Export:** Clear scene objects/data-blocks (avoid `read_factory_settings` in Blender 5.x sandbox), ground bottom at `Z=0`, face `-Y` (`+Z` in glTF), and export `.glb` (`export_apply=True`, `export_yup=True`, `export_texcoords=True`, `export_normals=True`) to a fresh folder `renderer/public/models/<slug>/*.glb`.

### 3. Author the Bespoke Three.js + Remotion Scene
- Create `renderer/src/scenes/<Slug>Scene.tsx` (and register `<Composition id="<Slug>Scene" durationInFrames={...} fps={30} width={1080} height={1920} />` in `renderer/src/Root.tsx`):
  - Load dynamic `.glb`s with `useGlbMap` from `../lib/motion` (look up animated mesh/pivot handles via `useMemo`, not `useEffect`, so they animate deterministically on the first render pass).
  - **Dynamic Moving Camera & Purposeful Zoom:** Never repeat flat frontal eye-level shots back-to-back. Choreograph sweeping crane dives, low-angle hero shots, 90°–150° orbital arcs, over-the-shoulder reverse angles, lateral tracking dollies, and subtle Dutch-angle tension tilts, paired with smooth dynamic `PerspectiveCamera.fov` animation (`40°–56°` + `camera.updateProjectionMatrix()`) for purposeful zoom contrast with generous headroom and zero cropped heads.
  - **Zero Overlap & Clear Sightlines:** Keep `≥ 4.0m–4.4m` spacing between side-by-side characters (or `ΔZ ≥ 2.5m` depth stagger) and guarantee no foreground character, limb, or prop blocks any camera sightline.
  - **Interactive Background & Micro-Details:** Animate background crowds, vehicles, billboards, equalizers, searchlights, and reactive lighting in sync with every story beat; drive detailed beat-specific faces (tired eyebags, bloodshot veins, temple sweat, tears, shades, expressions) via `createCustomFaceTexture`.
  - Apply `FilmicToneSetup` (`ACESFilmicToneMapping`, exposure `1.06`, `PCFSoftShadowMap`, `2048×2048` soft shadows) + `1024×1024` PBR textures + `<Captions words={WORDS} />` + `<Audio src={staticFile("audio/<slug>.wav")} />`.

### 4. Visual QA Keyframes, Then Render Final 9:16 MP4
- Type-check, bundle once, and inspect 5–6 representative keyframe stills across varied camera angles via `read_file`:
  ```powershell
  cd renderer
  npx tsc --noEmit
  npx remotion bundle src/index.ts --out-dir "$env:TEMP\remotion_bundle"
  npx remotion still "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\qa_1.png" --frame=30
  npx remotion still "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\qa_2.png" --frame=500
  ```
- Explicitly verify in every QA still: **fresh original world/models**, **varied dynamic camera angles & crisp zoom balance**, **interactive background life**, **zero character/prop overlap or blocked camera sightlines**, and **readable storytelling micro-details**. Fix any flaws before rendering.
- Render the final `1080×1920` 30 fps H.264 MP4:
  ```powershell
  npx remotion render "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\film.mp4" --codec=h264 --crf=18 --overwrite
  ```
- Clean up the temporary staged audio copy (`renderer/public/audio/<slug>.wav`) after rendering if desired, and present `output/<run>/film.mp4` + QA stills to the user.
