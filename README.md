# Short Films Generator — Dynamic `$roblox-short-film` Skill

Zero-schema Agent Skill (`$roblox-short-film`) for directing and rendering vertical `1080×1920` (9:16) viral Roblox-style 3D story shorts locally — $0 in video API costs, no fixed enums, and no hardcoded character/scene templates:

- **Dynamic 3D Modeling:** Your agent sculpts bespoke `.glb` characters, unified UGC hair, creatures, props, and environments directly in **Blender 5.1+ MCP** from scratch per story.
- **Dynamic Animation, PBR Textures & Captions:** Your agent authors a bespoke **Three.js + Remotion** scene (`renderer/src/scenes/`) with custom `1024×1024` PBR textures, custom 2D expressions, ACES Filmic lighting, quintic/spring choreography, and word-synced single-word Remotion captions (`renderer/src/lib/`).
- **Brisk High-Pitched Voiceover & Sound:** Free `edge-tts` neural TTS + FFmpeg pitch/speed transform (`1.15` pitch / `1.12` speed) + procedural SFX & mood BGM via `.agents/skills/roblox-short-film/scripts/make_audio.py`.

## Prerequisites

Make sure the following are installed and available on your `PATH`:

- **Python 3.10+**
- **Node.js 18+** (with `npm`)
- **FFmpeg** (used for voiceover pitch/speed shaping and SFX/BGM mixing)
- **Blender 5.1+** with the official **Blender MCP** add-on enabled
- **`blender-mcp`** CLI (e.g. via `uv tool install blender-mcp` or `pip install blender-mcp`, matching `.mcp.json`)

## Setup

1. **Install Python dependencies:**
   ```powershell
   python -m pip install -r requirements.txt
   ```
2. **Install Remotion / Three.js renderer dependencies:**
   ```powershell
   cd renderer
   npm install
   cd ..
   ```
3. **Start the Blender 5.1+ MCP Server:**
   - Open Blender 5.1+.
   - Go to **Edit → Preferences → Add-ons → MCP** and enable the add-on.
   - Click **Start MCP Server** (listens locally on `127.0.0.1:9876`).
4. **Verify MCP client configuration:**
   - `.mcp.json` is preconfigured to launch `blender-mcp` for MCP-compatible agents/editors.
   - If your agent harness manages MCP servers separately, register `blender` with command `blender-mcp`.

## Usage

In chat (with Blender 5.1+ MCP running), simply invoke the skill with any story prompt:

```text
$roblox-short-film generate a 60 sec "In this town, gravity flips every hour"
```

## Layout

```text
.agents/skills/roblox-short-film/
  SKILL.md                     # Dynamic director workflow ($roblox-short-film)
  references/visual-style.md   # Saved visual quality, lighting, hair & voice standard
  scripts/make_audio.py        # Schema-free voiceover, SFX/BGM & word-timing CLI
renderer/
  src/lib/                     # Reusable Three.js/Remotion helpers (motion, faces, pbr, Captions)
  src/Root.tsx                 # Dynamic composition registry
.mcp.json                      # Official Blender 5.1+ Lab MCP config
```
