# Short Films Generator — Dynamic `$roblox-short-film` Skill

Zero-schema Agent Skill (`$roblox-short-film`) for directing and rendering vertical `1080×1920` (9:16) viral Roblox-style 3D story shorts locally — $0 in video API costs, no fixed enums, and no hardcoded character/scene templates:

- **Dynamic 3D Modeling:** Your agent sculpts bespoke `.glb` characters, unified UGC hair, creatures, props, and environments directly in **Blender 5.1+ MCP** from scratch per story.
- **Dynamic Animation, PBR Textures & Captions:** Your agent authors a bespoke **Three.js + Remotion** scene (`renderer/src/scenes/`) with custom `1024×1024` PBR textures, custom 2D expressions, ACES Filmic lighting, quintic/spring choreography, and word-synced single-word Remotion captions (`renderer/src/lib/`).
- **Brisk High-Pitched Voiceover & Sound:** Free `edge-tts` neural TTS + FFmpeg pitch/speed transform (`1.15` pitch / `1.12` speed) + procedural SFX & mood BGM via `.agents/skills/roblox-short-film/scripts/make_audio.py`.

## Setup

1. Install Python & Remotion dependencies:
   ```powershell
   python -m pip install -r requirements.txt
   cd renderer
   npm install
   cd ..
   ```
2. Start the official **Blender 5.1+ Lab MCP Server** (`.mcp.json`):
   - **Edit → Preferences → Add-ons → MCP** → click **Start MCP Server** (listens on `127.0.0.1:9876`).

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
