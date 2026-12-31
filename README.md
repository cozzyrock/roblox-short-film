<div align="center">

# Roblox Short Film Skill

Turn any story prompt into a vertical **1080×1920 (9:16) Roblox-style 3D short film**. This zero-schema Agent Skill (`$roblox-short-film`) directs the shots, sculpts 100% fresh 3D worlds in **Blender 5.1+ MCP**, animates in **Three.js + Remotion**, and renders a finished MP4 locally with brisk neural voiceover, procedural SFX/BGM, and word-synced captions. **Local rendering is free — $0 in video API costs.**

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-0f172a?style=flat-square)](.agents/skills/roblox-short-film/SKILL.md)
[![Best with Opus 5.5](https://img.shields.io/badge/Best_with-Opus_5.5-7c3aed?style=flat-square)](#good-to-know)
[![Blender 5.1+ MCP](https://img.shields.io/badge/Blender-5.1%2B_MCP-ea7600?style=flat-square)](#install-as-an-agent-skill)
[![Three.js + Remotion](https://img.shields.io/badge/Renderer-Three.js_%2B_Remotion-2563eb?style=flat-square)](#under-the-hood)
[![Node.js 18+ & Python 3.10+](https://img.shields.io/badge/Runtime-Node_18%2B_%7C_Python_3.10%2B-268354?style=flat-square)](#install-as-an-agent-skill)

**[See the examples](#video-examples)** · [Try a prompt](#try-a-prompt) · [Install as an Agent Skill](#install-as-an-agent-skill) · [Under the hood](#under-the-hood)

<p align="center">
  <a href="examples/midnight-moonwalk/assets/midnight_moonwalk.mp4"><img src="examples/midnight-moonwalk/assets/midnight_moonwalk.gif" width="24%" alt="Midnight Moonwalk 9:16 animated preview" /></a>
  <a href="examples/silent-bellmaker/assets/silent_bellmaker.mp4"><img src="examples/silent-bellmaker/assets/silent_bellmaker.gif" width="24%" alt="The Silent Bellmaker 9:16 animated preview" /></a>
  <a href="examples/last-lantern-flame/assets/last_lantern_flame.mp4"><img src="examples/last-lantern-flame/assets/last_lantern_flame.gif" width="24%" alt="The Last Lantern Flame 9:16 animated preview" /></a>
  <a href="examples/nobody-closes-their-eyes/assets/nobody_closes_their_eyes.mp4"><img src="examples/nobody-closes-their-eyes/assets/nobody_closes_their_eyes.gif" width="24%" alt="Nobody Closes Their Eyes 9:16 animated preview" /></a>
</p>
<p align="center"><sub>Four bespoke 9:16 shorts, modeled and rendered locally from scratch. Click any preview to play its MP4 clip.</sub></p>

</div>

## Install as an Agent Skill

### Recommended: One-command install + `$roblox-short-film setup`

One command installs the self-contained skill directly into **Claude Code, Codex, Cursor, Antigravity, GitHub Copilot, Gemini CLI**, and other Agent Skills–compatible ADEs (no `git clone` required):

```bash
npx skills add https://github.com/cozzyrock/roblox-short-film --skill roblox-short-film
```

Then open any workspace folder in your coding agent and run:

```text
$roblox-short-film setup
```

Your agent runs [`scripts/setup.py`](.agents/skills/roblox-short-film/scripts/setup.py) to automatically:
- Scaffold `renderer/` (Three.js + Remotion) into your workspace from the bundled skill assets if it isn't already there
- Install Python audio/TTS packages (`numpy`, `edge-tts`, `imageio-ffmpeg`, `python-dotenv`) and `renderer/` Node dependencies
- Install `blender-mcp` (via `uv` or `pip`) and write [`.mcp.json`](.mcp.json)
- Verify Python 3.10+, Node.js 18+, FFmpeg, Blender 5.1+, TypeScript (`tsc --noEmit`), and live Blender MCP connectivity

Finally, open **Blender 5.1+**, go to **Edit → Preferences → Add-ons → MCP**, enable the add-on, and click **Start MCP Server** (listens on `127.0.0.1:9876`). If your ADE manages MCP servers globally instead of reading `.mcp.json`, register `blender` with command `blender-mcp`.

### Optional: Manual installation (fallback)

If `npx skills add` or `$roblox-short-film setup` doesn't work on your machine, you can set everything up manually in a few commands:

**Prerequisites:** Python 3.10+, Node.js 18+ (`npm`), FFmpeg (or bundled `imageio-ffmpeg`), and Blender 5.1+ with the MCP add-on enabled.

```bash
# 1. Clone the repository
git clone https://github.com/cozzyrock/roblox-short-film.git
cd roblox-short-film

# 2. Install Python audio/TTS dependencies
python -m pip install -r requirements.txt

# 3. Install Three.js + Remotion renderer dependencies
cd renderer && npm install && cd ..

# 4. Install the blender-mcp CLI
uv tool install blender-mcp
# (or: python -m pip install blender-mcp)
```

If you want the skill available globally in your ADE (outside this folder), copy [`.agents/skills/roblox-short-film`](.agents/skills/roblox-short-film/) into your agent's skills directory — e.g. `~/.claude/skills/`, `~/.codex/skills/`, `~/.gemini/antigravity/skills/`, or `.agents/skills/` — keeping `SKILL.md`, `references/`, `scripts/`, and `assets/` together. You can verify your setup anytime with:

```bash
python .agents/skills/roblox-short-film/scripts/setup.py --check
```

<a name="try-a-prompt"></a>

### Try a prompt

With Blender 5.1+ MCP running, invoke `$roblox-short-film` in chat with any story idea:

```text
$roblox-short-film generate a 60 sec "In this town, everyone has a floating counter of words left — and nobody knows why the bellmaker has only 1 word remaining."
```

## From prompt to finished short

1. **Plan & voice.** The agent writes story beats (`beats.json`) and runs [`make_audio.py`](.agents/skills/roblox-short-film/scripts/make_audio.py) to synthesize brisk high-pitched neural narration (`edge-tts` + FFmpeg `1.15` pitch / `1.12` speed), procedural SFX, mood BGM, and frame-exact `timings.json`.
2. **Sculpt fresh 3D assets in Blender 5.1+ MCP.** Zero reuse: every story gets newly sculpted R6 characters, distinct unified matte UGC hairstyles, outfits, props, and an interactive story-matched environment exported as `.glb`.
3. **Direct & animate in Three.js + Remotion.** The agent authors a bespoke scene (`renderer/src/scenes/<Slug>Scene.tsx`) using the shared building blocks in [`renderer/src/lib/`](renderer/src/lib/) — `1024×1024` PBR textures, custom 2D face decals, ACES Filmic lighting, quintic/spring choreography, dynamic camera angles + `fov` zoom ramps, and single-word `<Captions />`.
4. **Visual QA & final render.** Bundle once, inspect 5–6 multi-angle keyframe stills to verify zero overlap and crisp storytelling micro-details, then export the final `1080×1920` 30 fps H.264 MP4 (`--crf=18`).

<a name="video-examples"></a>

## Video examples

Every short builds a **100% original world, cast, and lighting palette** from scratch — from 1980s neon dance plazas and snowy alpine clocktowers to floating cloudline sky-railways and coastal lighthouse piers. Click any animated GIF below (or in the hero strip above) to play its MP4 highlight clip.

<p align="center">
  <a href="examples/lantern-harbor/assets/lantern_harbor.mp4"><img src="examples/lantern-harbor/assets/lantern_harbor.gif" width="24%" alt="Lantern Harbor 9:16 animated preview" /></a>
  <a href="examples/last-memory-jar/assets/last_memory_jar.mp4"><img src="examples/last-memory-jar/assets/last_memory_jar.gif" width="24%" alt="The Last Memory Jar 9:16 animated preview" /></a>
  <a href="examples/merlion-town/assets/merlion_town.mp4"><img src="examples/merlion-town/assets/merlion_town.gif" width="24%" alt="Merlion Town 2026 9:16 animated preview" /></a>
  <a href="examples/orchard-ranked-lobby/assets/orchard_ranked_lobby.mp4"><img src="examples/orchard-ranked-lobby/assets/orchard_ranked_lobby.gif" width="24%" alt="Orchard Ranked Lobby 9:16 animated preview" /></a>
</p>

| Short | World & Visual Highlights | Preview |
| --- | --- | --- |
| **Midnight Moonwalk** | 1980s neon dance plaza, live `11:55 → 12:00` countdown LED billboard, disco ball, pumping equalizers, low-angle moonwalk footwork | [MP4](examples/midnight-moonwalk/assets/midnight_moonwalk.mp4) |
| **The Silent Bellmaker** | Snowy alpine square, floating holographic `WORDS LEFT` counters, cable car, rescue ledger close-up, ringing belltower finale | [MP4](examples/silent-bellmaker/assets/silent_bellmaker.mp4) |
| **The Last Lantern Flame** | Cloudline sky railway station, brass-trimmed steam locomotive, glowing chest lanterns, live departures board | [MP4](examples/last-lantern-flame/assets/last_lantern_flame.mp4) |
| **Nobody Closes Their Eyes** | Nocturnal cobblestone town, knitted & plaid `1024×1024` PBR clothing, bloodshot fatigued eyes, ominous archway watcher | [MP4](examples/nobody-closes-their-eyes/assets/nobody_closes_their_eyes.mp4) |
| **Lantern Harbor** | Coastal wooden boardwalk, red-and-white lighthouse with sweeping searchlight beam, floating sky lanterns & gulls | [MP4](examples/lantern-harbor/assets/lantern_harbor.mp4) |
| **The Last Memory Jar** | Twilight harbor promenade, drifting golden memory jars, moored boat, warm dockside lamps | [MP4](examples/last-memory-jar/assets/last_memory_jar.mp4) |
| **Merlion Town 2026** | Neon waterfront dance floor, animated Merlion fountain spout, glowing skyline towers, crowded rhythmic dance-off | [MP4](examples/merlion-town/assets/merlion_town.mp4) |
| **Orchard Ranked Lobby** | City-street ranked server plaza, live player-count LED marquee, storefront awning, reactive light-up dance tiles | [MP4](examples/orchard-ranked-lobby/assets/orchard_ranked_lobby.mp4) |

## How a short comes together

### Dynamic beats & varied camera grammar

Rather than repeating static frontal eye-level shots, every scene choreographs sweeping crane dives, low-angle hero shots, orbital arcs, over-the-shoulder reactions, and smooth `fov` zoom ramps (`40°–56°`) with generous headroom.

| Shot 01 · Hook | Shot 02 · Escalation | Shot 03 · Climax | Shot 04 · Payoff |
| :---: | :---: | :---: | :---: |
| <a href="examples/midnight-moonwalk/assets/shot_01_hook.png"><img src="examples/midnight-moonwalk/assets/shot_01_hook.png" width="175" alt="Shot 01: 11:55 neon countdown billboard above the dance plaza" /></a> | <a href="examples/midnight-moonwalk/assets/shot_02_action.png"><img src="examples/midnight-moonwalk/assets/shot_02_action.png" width="175" alt="Shot 02: midnight hits 12:00 as the disco ball and crowd erupt" /></a> | <a href="examples/midnight-moonwalk/assets/shot_03_moonwalk.png"><img src="examples/midnight-moonwalk/assets/shot_03_moonwalk.png" width="175" alt="Shot 03: low-angle lateral tracking shot of the moonwalk glide" /></a> | <a href="examples/midnight-moonwalk/assets/shot_04_finale.png"><img src="examples/midnight-moonwalk/assets/shot_04_finale.png" width="175" alt="Shot 04: 10/10 scoreboard celebration with arms raised" /></a> |

<details>
<summary>Browse another 4-shot progression: The Silent Bellmaker (emotional storytelling & micro-details)</summary>

| Shot 01 · World Setup | Shot 02 · Rising Tension | Shot 03 · The Reveal | Shot 04 · Emotional Payoff |
| :---: | :---: | :---: | :---: |
| <a href="examples/silent-bellmaker/assets/shot_01_hook.png"><img src="examples/silent-bellmaker/assets/shot_01_hook.png" width="175" alt="Shot 01: snowy square with floating WORDS LEFT counters" /></a> | <a href="examples/silent-bellmaker/assets/shot_02_counters.png"><img src="examples/silent-bellmaker/assets/shot_02_counters.png" width="175" alt="Shot 02: 999,984 vs 48,190 word counter confrontation" /></a> | <a href="examples/silent-bellmaker/assets/shot_03_ledger.png"><img src="examples/silent-bellmaker/assets/shot_03_ledger.png" width="175" alt="Shot 03: alpine rescue ledger close-up showing 40,000 -> 1 words burned" /></a> | <a href="examples/silent-bellmaker/assets/shot_04_payoff.png"><img src="examples/silent-bellmaker/assets/shot_04_payoff.png" width="175" alt="Shot 04: counter hits 0 SILENT FOREVER with watery tear-filled smiles" /></a> |

</details>

### Keeping the Roblox 3D look consistent

Every run enforces the saved production standard in [`references/visual-style.md`](.agents/skills/roblox-short-film/references/visual-style.md):

- **Glass-smooth R6 heads:** 64-segment beveled cylinders with bevels applied **only** to horizontal top/bottom rims (`offset=0.14`, `segments=8`) — zero vertical fluting.
- **Unified matte UGC hair:** Sculpted fresh per character as one cohesive smooth-shaded shell with outward `Solidify` (`roughness 0.74–0.80`, `metalness 0.0`).
- **Tailored 2D face decals (`1024×1024`):** Curved outward-facing `FaceDecal` meshes driven by [`faces.ts`](renderer/src/lib/faces.ts) — supporting fatigue eyebags, bloodshot veins, temple sweat, tears, shades, and beat-exact expressions.
- **Zero overlap & clear sightlines:** Characters maintain `≥ 4.0m–4.4m` spacing (or `ΔZ ≥ 2.5m` depth stagger) and every beat is visually audited via rendered QA stills before full MP4 export.
- **ACES Filmic lighting & PBR:** `ACESFilmicToneMapping` (`exposure 1.06`), `2048×2048` `PCFSoftShadowMap`, and procedural `1024×1024` knit, tweed, wood, fabric, and cobblestone PBR packs via [`pbr.ts`](renderer/src/lib/pbr.ts).

## Good to know

> **Model recommendation:** Currently works best with **Opus 5.5** (best spatial reasoning for live Blender 5.1+ sculpting, dynamic Three.js camera choreography, and multi-angle visual QA).

Everything runs locally with **zero paid video model APIs and no Roblox Studio required**. Voiceover uses free neural TTS (`edge-tts`, with automatic Windows SAPI fallback) shaped through FFmpeg (`pitch=1.15`, `speed=1.12`) and mixed with synthesized SFX (`boom`, `whoosh`, `pop`, `ding`, `shock`, `door`) and mood-matched BGM (`mysterious`, `tense`, `upbeat`, `dramatic`, `chill`).

Per-story generated scenes (`renderer/src/scenes/`), `.glb` models (`renderer/public/models/`), staged audio (`renderer/public/audio/`), and finished renders (`output/`) are kept out of git via [`.gitignore`](.gitignore) so your workspace stays clean across unlimited productions.

<a name="under-the-hood"></a>

<details>
<summary>Under the hood: commands, architecture, and reusable modules</summary>

### Core pipeline commands

```powershell
# 1. Synthesize voiceover, procedural SFX/BGM, and exact frame timings
python .agents/skills/roblox-short-film/scripts/make_audio.py output/<run>/beats.json `
  --out-dir output/<run> `
  --stage-to renderer/public/audio/<slug>.wav `
  --mood mysterious

# 2. Type-check, bundle once, and render QA keyframes
cd renderer
npx tsc --noEmit
npx remotion bundle src/index.ts --out-dir "$env:TEMP\remotion_bundle"
npx remotion still "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\qa_1.png" --frame=30

# 3. Render final 1080x1920 30 fps H.264 MP4
npx remotion render "$env:TEMP\remotion_bundle" <Slug>Scene "..\output\<run>\film.mp4" --codec=h264 --crf=18 --overwrite
```

### Repository components

| Component | Role |
| --- | --- |
| [`.agents/skills/roblox-short-film/SKILL.md`](.agents/skills/roblox-short-film/SKILL.md) | Master `$roblox-short-film` Agent Skill workflow: beat planning, Blender 5.1+ MCP sculpting, Three.js + Remotion authoring, visual QA, and MP4 rendering. |
| [`.agents/skills/roblox-short-film/references/visual-style.md`](.agents/skills/roblox-short-film/references/visual-style.md) | Saved visual quality standard: zero-reuse mandate, R6 bevel geometry, unified UGC hair, dynamic camera grammar, `fov` zoom rules, zero-overlap clearance, and PBR/lighting defaults. |
| [`.agents/skills/roblox-short-film/scripts/setup.py`](.agents/skills/roblox-short-film/scripts/setup.py) | Self-contained `$roblox-short-film setup` installer & readiness checker (scaffolds `renderer/` from `assets/renderer/`, installs Python + npm deps & `blender-mcp`, writes `.mcp.json`, checks Blender 5.1+ MCP & `tsc --noEmit`). |
| [`.agents/skills/roblox-short-film/assets/renderer/`](.agents/skills/roblox-short-film/assets/renderer/) | Bundled Three.js + Remotion renderer scaffold so the skill works standalone when installed via `npx skills add` without cloning the repo. |
| [`.agents/skills/roblox-short-film/scripts/make_audio.py`](.agents/skills/roblox-short-film/scripts/make_audio.py) | Schema-free CLI that turns any `beats.json` array into brisk high-pitched voiceover (`edge-tts` + FFmpeg), procedural SFX, mood BGM, and word-level `timings.json`. |
| [`renderer/src/lib/motion.ts`](renderer/src/lib/motion.ts) | Reusable animation & rendering helpers: quintic `smootherstep`, `dampedSpring`, `FilmicToneSetup` (ACES Filmic + `PCFSoftShadowMap`), and `useGlbMap` deterministic GLTF loader. |
| [`renderer/src/lib/faces.ts`](renderer/src/lib/faces.ts) | `1024×1024` 2D Roblox expression generator (`createCustomFaceTexture` + ready-made presets) for crisp beat-specific facial acting. |
| [`renderer/src/lib/pbr.ts`](renderer/src/lib/pbr.ts) | Procedural `1024×1024` PBR texture packs: warm sunlit skin, woven fabric, chunky ribbed wool knit, herringbone plaid tweed, wood planks, and cobblestone bricks. |
| [`renderer/src/lib/Captions.tsx`](renderer/src/lib/Captions.tsx) | Remotion single-word bold rounded caption overlay with spring pop and thick stroke, frame-synced to `timings.json`. |
| [`renderer/src/Root.tsx`](renderer/src/Root.tsx) | Clean Remotion composition registry where each dynamic run registers its `<Composition />`. |
| [`.mcp.json`](.mcp.json) | Preconfigured Blender 5.1+ MCP server entry (`blender-mcp`). |

</details>

## FAQ

**What is `$roblox-short-film`?**
An open-source Agent Skill that turns any plain-text story prompt into a vertical `1080×1920` (9:16) Roblox-style 3D short film. Instead of relying on fixed templates or paid video models, your coding agent dynamically sculpts fresh 3D assets in Blender 5.1+ MCP, builds a Three.js + Remotion scene, runs visual QA on rendered keyframes, and exports a complete MP4 with sound and captions.

**Can I render videos without Roblox Studio or a video API key?**
Yes. Everything renders locally via Blender 5.1+ MCP, Three.js, Remotion, `edge-tts`, and FFmpeg for $0 in video generation fees.

**Why does it use Blender 5.1+ MCP instead of fixed templates?**
Fixed templates quickly start looking repetitive. Modeling live in Blender 5.1+ MCP lets the agent invent completely fresh architectures, hairstyles, props, lighting moods, and animated background elements tailored specifically to each story.

**How long can the shorts be?**
Anything from a punchy 15-second hook to a full 60–90 second narrative (~240–260 words at `1.12x` speed). `make_audio.py` automatically computes exact frame durations and per-word caption timings from your `beats.json`.

**Can I customize the voiceover pitch, speed, or music mood?**
Yes — pass `--voice`, `--pitch`, `--speed`, or `--mood` (`mysterious`, `tense`, `upbeat`, `dramatic`, `chill`, `none`) to `make_audio.py`, or set `TTS_VOICE`, `VOICE_PITCH`, and `VOICE_SPEED` in `.env`.

**Is this affiliated with Roblox?**
No. This is an independent open-source project and is not affiliated with or endorsed by Roblox Corporation.

## Star history

<a href="https://www.star-history.com/#cozzyrock/roblox-short-film&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=cozzyrock/roblox-short-film&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=cozzyrock/roblox-short-film&type=Date&theme=light" />
    <img alt="Star history chart for roblox-short-film" src="https://api.star-history.com/svg?repos=cozzyrock/roblox-short-film&type=Date" />
  </picture>
</a>
