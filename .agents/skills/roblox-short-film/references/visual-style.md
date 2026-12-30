# Approved Roblox 3D Visual Style & Render Settings

Saved quality standard established across the Classroom, Golden Wheat Field, and Torchlit Castle Gate showcases. Apply these defaults to every dynamic `$roblox-short-film` production unless the prompt asks for a different look.

## 1. Blender 5.1+ MCP Modeling Rules
- **Glass-Smooth R6 Head:** 64-segment cylinder (`radius=0.50`, `depth=0.96`, scaled `(1.02, 0.94, 1.0)`). Bevel **ONLY** horizontal top/bottom rim edges (`abs(v0.z - v1.z) < 0.01`, `offset=0.14`, `segments=8`) — never vertical side edges.
- **Reference-Accurate Unified UGC Hair:** Sculpt each character's hair fresh as **one cohesive smooth-shaded shell** wrapping the crown, back, and temples with a carved asymmetric fringe and outward `Solidify` (`offset=1.0`, `thickness=0.052–0.062`). Never scatter floating cones or curved tubes. Use matte roughness `0.74–0.80`, `metalness=0.0`.
- **Outward-Facing `FaceDecal`:** Curved cylindrical patch parented at `Head` local `(0,0,0)` with standard Blender UVs (`v=0` bottom, `v=1` top → Three.js `flipY = false`).
- **Dynamic Custom Assets:** Freely sculpt non-human heads (animal snouts, glowing void hoods, horned titans), layered outfits, weapons, vehicles, and full environments with cubic box UVs so fabrics never stretch. Parent tassels, buttons, badges, and held items to their parent limb/tail pivots.
- **Clean Scene Reset & Export:** Clear scene by removing `bpy.data.objects` + orphan data-blocks (do not call `read_factory_settings` in Blender 5.x MCP sandbox). Export GLB with `export_apply=True`, `export_yup=True`, `export_texcoords=True`, `export_normals=True`.
- **Clean Uncluttered Framing:** Keep foregrounds open and readable; avoid bulky foreground clutter blocking faces or unmasked square particle quads.

## 2. Skin Tones, PBR Textures & Dynamic Expressions
- **Warm Skin Palette:** Creamy golden-peach (`#f2c9a0` / `#eec49b` / `#f6d2ae`) on `MeshPhysicalMaterial` (`roughness: 0.48`, `sheen: 0.14`, `sheenColor: "#ffe0c2"`).
- **Sharp `1024×1024` PBR Textures (`renderer/src/lib/pbr.ts`):** `anisotropy = 16`, `flipY = false`, `SRGBColorSpace` for color maps (`NoColorSpace` for bump/roughness). Ribbed knitwear uses pure horizontal ribs (no vertical grid).
- **Unrestricted 2D Illustrated Expressions (`renderer/src/lib/faces.ts`):** Built-in presets (`neutral`, `blissful`, `worried`, `shocked`, `determined`, `fierce_glare`, `smug_wink`, `happy_arcs`, `sad_frown`, `glowing_void`) plus `createCustomFaceTexture(ctx => ...)` for any custom face needed by a story.

## 3. Three.js Lighting, Animation, Captions & Voiceover
- **Renderer Setup (`FilmicToneSetup`):** `THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.05`, `PCFSoftShadowMap`, `2048×2048` soft shadows (`shadow-bias={-0.00025}`, `shadow-normalBias={0.022}`).
- **Lighting:** Warm `hemisphereLight` bounce + key `directionalLight` + warm front-left studio fill (`intensity: 0.78–0.95`) + mood rim/accent lights (balanced so glowing props never bleach skin).
- **Silky-Smooth Motion (`renderer/src/lib/motion.ts`):** Quintic `smootherstep` camera/pose curves, `dampedSpring` beats, asymmetric arm phase offsets, gentle breathing, and secondary follow-through on capes, scarves, wings, torches, and floating crystals.
- **Remotion Captions (`renderer/src/lib/Captions.tsx`):** Bold single-word white rounded text with thick black stroke (`paintOrder: "stroke fill"`), word-synced to voiceover over a subtle warm vignette.
- **Voiceover (`scripts/make_audio.py`):** Brisk, high-pitched viral Roblox storytime voice (`DEFAULT_PITCH = 1.15`, `DEFAULT_SPEED = 1.12`, `DEFAULT_GAP_SEC = 0.28`, overridable via `.env` or CLI flags).
